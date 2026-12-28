<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Support\MoneyConverter;
use App\Support\ProductImageUrls;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProductImportService
{
    public function __construct(
        private readonly ProductImageAttachmentService $imageAttachmentService,
    ) {}

    /** @var array<string, int|null> */
    private array $categoryCache = [];

    /** @var array<string, int|null> */
    private array $brandCache = [];

    private int $categoriesCreated = 0;

    private int $brandsCreated = 0;

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{
     *   created: int,
     *   updated: int,
     *   failed: int,
     *   categories_created: int,
     *   brands_created: int,
     *   images_imported: int,
     *   images_skipped: int,
     *   images_kept: int,
     *   image_warnings: array<int, array{row: int, name: ?string, url: string, message: string}>,
     *   errors: array<int, array{row: int, name: ?string, messages: array<int, string>}>
     * }
     */
    public function importRows(array $rows): array
    {
        $created = 0;
        $updated = 0;
        $failed = 0;
        $this->categoriesCreated = 0;
        $this->brandsCreated = 0;
        $imagesImported = 0;
        $imagesSkipped = 0;
        $imagesKept = 0;
        $imageWarnings = [];
        $errors = [];

        foreach ($rows as $index => $row) {
            if (! is_array($row)) {
                $failed++;
                $errors[] = [
                    'row' => $index + 1,
                    'name' => null,
                    'messages' => ['Invalid row format'],
                ];

                continue;
            }

            $rowNumber = (int) ($row['_row'] ?? ($index + 2));

            try {
                $payload = $this->buildPayload($row);
            } catch (ValidationException $e) {
                $failed++;
                $errors[] = [
                    'row' => $rowNumber,
                    'name' => $this->stringOrNull($row['name'] ?? null),
                    'messages' => $this->flattenValidationErrors($e),
                ];

                continue;
            }

            $imageUrls = $this->parseImageUrls($row);
            $existing = Product::query()
                ->where('name', $payload['name'])
                ->where('category_id', $payload['category_id'])
                ->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $product = $existing;
                $updated++;
            } else {
                $product = Product::create($payload);
                $created++;
            }

            if ($imageUrls === null || $imageUrls === []) {
                continue;
            }
            // A file never touches photos that are there: customers choose colours by them. They are changed on the product page.
            if (ProductImage::where('product_id', $product->id)->exists()) {
                $imagesKept++;

                continue;
            }

            $imageResult = $this->importProductImages($product, $imageUrls, $rowNumber, $payload['name']);
            $imagesImported += $imageResult['imported'];
            $imagesSkipped += $imageResult['skipped'];
            if ($imageResult['warnings'] !== []) {
                array_push($imageWarnings, ...$imageResult['warnings']);
            }
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'categories_created' => $this->categoriesCreated,
            'brands_created' => $this->brandsCreated,
            'images_imported' => $imagesImported,
            'images_skipped' => $imagesSkipped,
            'images_kept' => $imagesKept,
            'image_warnings' => $imageWarnings,
            'errors' => $errors,
        ];
    }

    /**
     * @param  array<int, string>  $urls
     * @return array{imported: int, skipped: int, warnings: array<int, array{row: int, name: ?string, url: string, message: string}>}
     */
    private function importProductImages(Product $product, array $urls, int $rowNumber, string $productName): array
    {
        $result = $this->imageAttachmentService->attachUrls($product->id, $urls);

        $warnings = array_map(fn (array $warning) => [
            'row' => $rowNumber,
            'name' => $productName,
            'url' => $warning['url'],
            'message' => $warning['message'],
        ], $result['warnings']);

        return [
            'imported' => $result['added'],
            'skipped' => $result['skipped'],
            'warnings' => $warnings,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<int, string>|null Null when the image column was not provided.
     */
    private function parseImageUrls(array $row): ?array
    {
        $normalized = $this->normalizeRow($row);
        $raw = null;
        $hasImageColumn = false;

        foreach (['image_urls', 'images', 'image_url', 'image'] as $key) {
            if (array_key_exists($key, $normalized)) {
                $hasImageColumn = true;
                $raw = $normalized[$key];
                break;
            }
        }

        if (! $hasImageColumn || $raw === null) {
            return null;
        }

        if (is_array($raw)) {
            return ProductImageUrls::parseList($raw);
        }

        return ProductImageUrls::parseList((string) $raw);
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function buildPayload(array $row): array
    {
        $normalized = $this->normalizeRow($row);

        $validator = Validator::make($normalized, [
            'name' => 'required|string|max:191',
            'category' => 'required|string|max:191',
            'brand' => 'nullable|string|max:191',
            'price' => 'required|numeric|min:0',
            'currency' => 'required|string|max:12',
            'original_price' => 'nullable|numeric|min:0',
            'original_price_currency' => 'nullable|string|max:12',
            'stock_quantity' => 'nullable|integer|min:0',
            'minimum_order_quantity' => 'nullable|integer|min:1|max:999999999',
            'status' => 'nullable|in:draft,active',
            'description' => 'nullable|string',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $currencyCode = strtoupper($data['currency']);
        if (! MoneyConverter::isKnownCurrency($currencyCode)) {
            throw ValidationException::withMessages([
                'currency' => ["Currency \"{$data['currency']}\" is not active"],
            ]);
        }

        $originalCurrency = null;
        if (! empty($data['original_price'])) {
            $originalCurrency = strtoupper($data['original_price_currency'] ?? $currencyCode);
            if (! MoneyConverter::isKnownCurrency($originalCurrency)) {
                throw ValidationException::withMessages([
                    'original_price_currency' => ["Currency \"{$data['original_price_currency']}\" is not active"],
                ]);
            }
        }

        $categoryId = $this->findOrCreateCategoryId($data['category']);

        $brandId = null;
        if (! empty($data['brand'])) {
            $brandId = $this->findOrCreateBrandId($data['brand']);
        }

        return [
            'category_id' => $categoryId,
            'brand_id' => $brandId,
            'name' => $data['name'],
            'slug' => Str::slug($data['name']),
            'description' => $data['description'] ?? null,
            'price' => $data['price'],
            'currency_code' => $currencyCode,
            'original_price' => $data['original_price'] ?? null,
            'original_price_currency' => $originalCurrency,
            'stock_quantity' => $data['stock_quantity'] ?? 0,
            ...array_intersect_key($data, ['minimum_order_quantity' => true]),
            'status' => $data['status'] ?? 'draft',
            'sort_order' => $data['sort_order'] ?? 0,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function normalizeRow(array $row): array
    {
        $mapped = [];
        foreach ($row as $key => $value) {
            if ($key === '_row') {
                continue;
            }
            $mapped[$this->canonicalKey((string) $key)] = $this->cleanCell($value);
        }

        return $mapped;
    }

    private function canonicalKey(string $key): string
    {
        $k = strtolower(trim(str_replace([' ', '-'], '_', $key)));
        $aliases = [
            'product_name' => 'name',
            'title' => 'name',
            'category_name' => 'category',
            'category' => 'category',
            'brand_name' => 'brand',
            'brand' => 'brand',
            'price' => 'price',
            'selling_price' => 'price',
            'price_tzs' => 'price',
            'price_usd' => 'price',
            'currency' => 'currency',
            'currency_code' => 'currency',
            'original_price' => 'original_price',
            'compare_price' => 'original_price',
            'compare_at_price' => 'original_price',
            'compare_at_price_tzs' => 'original_price',
            'original_price_currency' => 'original_price_currency',
            'compare_currency' => 'original_price_currency',
            'stock' => 'stock_quantity',
            'stock_quantity' => 'stock_quantity',
            'qty' => 'stock_quantity',
            'quantity' => 'stock_quantity',
            'minimum_order_quantity' => 'minimum_order_quantity',
            'moq' => 'minimum_order_quantity',
            'sort' => 'sort_order',
            'sort_order' => 'sort_order',
            'image' => 'image_urls',
            'images' => 'image_urls',
            'image_url' => 'image_urls',
            'image_urls' => 'image_urls',
        ];

        return $aliases[$k] ?? $k;
    }

    private function cleanCell(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }
        if (is_string($value)) {
            $trimmed = trim($value);

            return $trimmed === '' ? null : $trimmed;
        }
        if (is_numeric($value)) {
            return $value;
        }

        return $value;
    }

    private function findOrCreateCategoryId(string $value): int
    {
        $existingId = $this->resolveCategoryId($value);
        if ($existingId) {
            return $existingId;
        }

        if (ctype_digit(strtolower(trim($value)))) {
            throw ValidationException::withMessages([
                'category' => ["Category ID \"{$value}\" was not found"],
            ]);
        }

        $category = Category::create([
            'name' => trim($value),
            'slug' => $this->uniqueCategorySlug($value),
            'is_active' => true,
            'sort_order' => 0,
        ]);

        $this->categoriesCreated++;
        $cacheKey = strtolower(trim($value));
        $this->categoryCache[$cacheKey] = $category->id;

        return (int) $category->id;
    }

    private function findOrCreateBrandId(string $value): int
    {
        $existingId = $this->resolveBrandId($value);
        if ($existingId) {
            return $existingId;
        }

        if (ctype_digit(strtolower(trim($value)))) {
            throw ValidationException::withMessages([
                'brand' => ["Brand ID \"{$value}\" was not found"],
            ]);
        }

        $brand = Brand::create([
            'name' => trim($value),
            'slug' => $this->uniqueBrandSlug($value),
            'is_active' => true,
        ]);

        $this->brandsCreated++;
        $cacheKey = strtolower(trim($value));
        $this->brandCache[$cacheKey] = $brand->id;

        return (int) $brand->id;
    }

    private function uniqueCategorySlug(string $name): string
    {
        return $this->uniqueSlug('categories', Str::slug($name) ?: 'category');
    }

    private function uniqueBrandSlug(string $name): string
    {
        return $this->uniqueSlug('brands', Str::slug($name) ?: 'brand');
    }

    private function uniqueSlug(string $table, string $base): string
    {
        $slug = $base;
        $suffix = 2;

        while (DB::table($table)->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    private function resolveCategoryId(string $value): ?int
    {
        $cacheKey = strtolower(trim($value));
        if (array_key_exists($cacheKey, $this->categoryCache)) {
            return $this->categoryCache[$cacheKey];
        }

        if (ctype_digit($cacheKey)) {
            $id = (int) $cacheKey;
            $exists = DB::table('categories')->where('id', $id)->whereNull('deleted_at')->exists();
            $this->categoryCache[$cacheKey] = $exists ? $id : null;

            return $this->categoryCache[$cacheKey];
        }

        $id = DB::table('categories')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $cacheKey) {
                $q->whereRaw('LOWER(name) = ?', [$cacheKey])
                    ->orWhereRaw('LOWER(slug) = ?', [$cacheKey])
                    ->orWhere('name', $value);
            })
            ->value('id');

        $this->categoryCache[$cacheKey] = $id ? (int) $id : null;

        return $this->categoryCache[$cacheKey];
    }

    private function resolveBrandId(string $value): ?int
    {
        $cacheKey = strtolower(trim($value));
        if (array_key_exists($cacheKey, $this->brandCache)) {
            return $this->brandCache[$cacheKey];
        }

        if (ctype_digit($cacheKey)) {
            $id = (int) $cacheKey;
            $exists = DB::table('brands')->where('id', $id)->whereNull('deleted_at')->exists();
            $this->brandCache[$cacheKey] = $exists ? $id : null;

            return $this->brandCache[$cacheKey];
        }

        $id = DB::table('brands')
            ->whereNull('deleted_at')
            ->where(function ($q) use ($value, $cacheKey) {
                $q->whereRaw('LOWER(name) = ?', [$cacheKey])
                    ->orWhereRaw('LOWER(slug) = ?', [$cacheKey])
                    ->orWhere('name', $value);
            })
            ->value('id');

        $this->brandCache[$cacheKey] = $id ? (int) $id : null;

        return $this->brandCache[$cacheKey];
    }

    /**
     * @return array<int, string>
     */
    private function flattenValidationErrors(ValidationException $e): array
    {
        $messages = [];
        foreach ($e->errors() as $fieldErrors) {
            foreach ($fieldErrors as $message) {
                $messages[] = $message;
            }
        }

        return $messages;
    }

    private function stringOrNull(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $s = trim((string) $value);

        return $s === '' ? null : $s;
    }
}
