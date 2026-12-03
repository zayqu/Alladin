<?php

namespace App\Services;

use App\Models\Banner;
use App\Services\Concerns\ImportRowHelpers;
use App\Support\PublicMediaUrl;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class BannerImportService
{
    use ImportRowHelpers;

    private const PLACEMENTS = ['home_hero', 'category_banner', 'sidebar', 'popup', 'footer'];

    private const ALIASES = [
        'cta_url' => 'link_url',
        'link' => 'link_url',
        'button' => 'button_label',
        'cta_label' => 'button_label',
        'active' => 'is_active',
        'status' => 'is_active',
        'sort' => 'sort_order',
        'start' => 'starts_at',
        'start_date' => 'starts_at',
        'end' => 'ends_at',
        'end_date' => 'ends_at',
        'image' => 'image_url',
    ];

    public function __construct(
        private readonly RemoteImageService $remoteImageService,
    ) {}

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    public function importRows(array $rows): array
    {
        $created = 0;
        $updated = 0;
        $failed = 0;
        $imagesImported = 0;
        $imagesSkipped = 0;
        $errors = [];

        foreach ($rows as $index => $row) {
            if (! is_array($row)) {
                $failed++;
                $errors[] = ['row' => $index + 1, 'name' => null, 'messages' => ['Invalid row format']];

                continue;
            }

            $rowNumber = (int) ($row['_row'] ?? ($index + 2));
            $remoteImageUrl = $this->parseImageUrl($row, self::ALIASES);

            try {
                $payload = $this->buildPayload($row, $remoteImageUrl);
            } catch (ValidationException $e) {
                $failed++;
                $errors[] = [
                    'row' => $rowNumber,
                    'name' => $this->stringOrNull($row['title'] ?? null),
                    'messages' => $this->flattenValidationErrors($e),
                ];

                continue;
            }

            $existing = Banner::query()
                ->whereRaw('LOWER(title) = ?', [strtolower($payload['title'])])
                ->where('placement', $payload['placement'])
                ->first();

            if ($existing) {
                $existing->fill($payload);
                $existing->save();
                $banner = $existing;
                $updated++;
            } else {
                $banner = Banner::create($payload);
                $created++;
            }

            if (! $remoteImageUrl || ! str_starts_with($remoteImageUrl, 'http')) {
                continue;
            }

            $stored = $this->remoteImageService->downloadCompressAndStore($remoteImageUrl, 'banners', preserveWebp: true);
            if ($stored === null) {
                $imagesSkipped++;

                continue;
            }

            $banner->image_url = PublicMediaUrl::resolve($stored['path']) ?? $stored['url'];
            $banner->save();
            $imagesImported++;
        }

        return [
            'created' => $created,
            'updated' => $updated,
            'failed' => $failed,
            'images_imported' => $imagesImported,
            'images_skipped' => $imagesSkipped,
            'errors' => $errors,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function buildPayload(array $row, ?string $remoteImageUrl): array
    {
        $normalized = $this->normalizeRow($row, self::ALIASES);

        $validator = Validator::make($normalized, [
            'title' => 'required|string|max:191',
            'subtitle' => 'nullable|string|max:500',
            'image_url' => 'nullable|string|max:2048',
            'link_url' => 'nullable|string|max:2048',
            'button_label' => 'nullable|string|max:64',
            'placement' => 'nullable|string|max:64',
            'sort_order' => 'nullable|integer|min:0|max:65000',
            'is_active' => 'nullable',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $data = $validator->validated();
        $placement = strtolower($data['placement'] ?? 'home_hero');
        if (! in_array($placement, self::PLACEMENTS, true)) {
            throw ValidationException::withMessages([
                'placement' => ['placement must be one of: '.implode(', ', self::PLACEMENTS)],
            ]);
        }

        $imageUrl = $data['image_url'] ?? $remoteImageUrl;
        if (! $imageUrl) {
            throw ValidationException::withMessages([
                'image_url' => ['image_url is required'],
            ]);
        }

        return [
            'title' => $data['title'],
            'subtitle' => $data['subtitle'] ?? null,
            'image_url' => $imageUrl,
            'link_url' => $data['link_url'] ?? null,
            'button_label' => $data['button_label'] ?? null,
            'placement' => $placement,
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $this->parseBool($data['is_active'] ?? true),
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
        ];
    }
}
