<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Support\MoneyConverter;
use App\Support\ProductImageUrls;
use App\Support\UniqueSlug;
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
     * What a file would do, without doing it: the same steps, taken back at the end. Photos are not looked at.
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    public function preview(array $rows): array
    {
        DB::beginTransaction();
        try {
            return $this->importRows(array_map(fn ($row) => is_array($row) ? array_diff_key($row, array_flip(['image_urls', 'images', 'image_url', 'image'])) : $row, $rows));
        } finally {
            DB::rollBack();
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return array{
     *   created: int,
     *   updated: int,
     *   unchanged: int,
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
        $unchanged = 0;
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
                [$existing, $payload] = $this->buildPayload($row);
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
            if ($existing) {
                $existing->fill($payload);
                $existing->isDirty() ? $updated++ : $unchanged++;
                $existing->save();
                $product = $existing;
            } else {
                $product = Product::create($payload + ['slug' => UniqueSlug::make('products', $payload['name']), 'stock_quantity' => 0, 'status' => 'draft', 'sort_order' => 0]);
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

            $imageResult = $this->importProductImages($product, $imageUrls, $rowNumber, $product->name);
            $imagesImported += $imageResult['imported'];
            $imagesSkipped += $imageResult['skipped'];
            if ($imageResult['warnings'] !== []) {
                array_push($imageWarnings, ...$imageResult['warnings']);
            }
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'unchanged' => $unchanged,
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
     * The product a row is about, and what the row says about it. A column that is missing or an empty cell changes
     * nothing; the word "clear" empties a brand, a description or an old price.
     *
     * @param  array<string, mixed>  $row
     * @return array{0: ?Product, 1: array<string, mixed>}
     */
    private function buildPayload(array $row): array
    {
        $normalized = array_filter($this->normalizeRow($row), fn ($value) => $value !== null);
        $existing = $this->existing($normalized);
        $clear = [];
        foreach (['brand' => 'brand_id', 'description' => 'description', 'original_price' => 'original_price'] as $key => $column) {
            if (is_string($normalized[$key] ?? null) && strtolower($normalized[$key]) === 'clear') {
                $clear[$column] = null;
                unset($normalized[$key]);
            }
        }
        $needed = $existing ? 'nullable' : 'required';

        $validator = Validator::make($normalized, [
            'sku' => 'nullable|max:64',
            'name' => "$needed|string|max:191",
            'category' => "$needed|max:191",
            'brand' => 'nullable|string|max:191',
            'price' => "$needed|numeric|min:0",
            'currency' => 'required_with:price|string|max:12',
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
        $payload = array_intersect_key($data, array_flip(['name', 'description', 'price', 'original_price', 'stock_quantity', 'minimum_order_quantity', 'status', 'sort_order'])) + $clear;
        if (isset($data['sku'])) {
            $payload['sku'] = (string) $data['sku'];
        }
        if (isset($data['price'])) {
            $payload['currency_code'] = $this->currency('currency', $data['currency']);
        }
        if (isset($data['original_price'])) {
            $payload['original_price_currency'] = $this->currency('original_price_currency', $data['original_price_currency'] ?? $data['currency'] ?? $existing->original_price_currency ?? $existing->currency_code);
        } elseif (array_key_exists('original_price', $clear)) {
            $payload['original_price_currency'] = null;
        }
        if (isset($data['category'])) {
            $payload['category_id'] = $this->findOrCreateCategoryId((string) $data['category']);
        }
        if (isset($data['brand'])) {
            $payload['brand_id'] = $this->findOrCreateBrandId($data['brand']);
        }

        return [$existing, $payload];
    }

    private function currency(string $field, string $code): string
    {
        $upper = strtoupper($code);
        if (! MoneyConverter::isKnownCurrency($upper)) {
            throw ValidationException::withMessages([$field => ["Currency \"{$code}\" is not active"]]);
        }

        return $upper;
    }

    /**
     * Finds the product by its SKU, or by name and category when no other product shares them. Two designs may have
     * the same name, so in doubt nothing is changed and the person is asked for the SKU.
     */
    private function existing(array $row): ?Product
    {
        $sku = isset($row['sku']) ? (string) $row['sku'] : null;
        if ($sku !== null) {
            $found = Product::query()->where('sku', $sku)->limit(2)->get();
            if ($found->count() > 1) {
                throw ValidationException::withMessages(['sku' => ["More than one product has the SKU \"{$sku}\". Correct that on the product pages first."]]);
            }
            if ($found->count() === 1) {
                return $found[0];
            }
        }
        $category = isset($row['name'], $row['category']) ? $this->resolveCategoryId((string) $row['category']) : null;
        if (! $category) {
            return null;
        }
        $same = Product::query()->where('name', $row['name'])->where('category_id', $category)->get();
        if ($sku !== null) {
            if ($same->contains(fn (Product $product) => blank($product->sku))) {
                throw ValidationException::withMessages(['sku' => ["A product with this name has no SKU yet. Write \"{$sku}\" on its page if it is the same one, or give this one another name."]]);
            }

            return null;
        }
        if ($same->count() > 1) {
            throw ValidationException::withMessages(['name' => ['More than one product has this name. Write the SKU, so the right one is changed.']]);
        }

        return $same->first();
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
            'product_code' => 'sku',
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
