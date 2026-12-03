<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Fills category cover images and brand logos for storefront web/mobile.
 * Uses stable HTTPS URLs (picsum seeds + Google favicons). Safe to re-run.
 */
class CatalogueMediaSeeder extends Seeder
{
    public function run(): void
    {
        $categoryImages = [
            'smartphones' => 'https://picsum.photos/seed/alladin-cat-smartphones/480/480',
            'feature-phones' => 'https://picsum.photos/seed/alladin-cat-feature-phones/480/480',
            'cases-covers' => 'https://picsum.photos/seed/alladin-cat-cases-covers/480/480',
            'screen-protectors' => 'https://picsum.photos/seed/alladin-cat-screen-protectors/480/480',
            'chargers-cables' => 'https://picsum.photos/seed/alladin-cat-chargers-cables/480/480',
            'power-banks' => 'https://picsum.photos/seed/alladin-cat-power-banks/480/480',
            'audio' => 'https://picsum.photos/seed/alladin-cat-audio/480/480',
            'wearables' => 'https://picsum.photos/seed/alladin-cat-wearables/480/480',
            'memory-storage' => 'https://picsum.photos/seed/alladin-cat-memory-storage/480/480',
            'mounts-holders' => 'https://picsum.photos/seed/alladin-cat-mounts-holders/480/480',
        ];

        foreach ($categoryImages as $slug => $url) {
            DB::table('categories')->where('slug', $slug)->update([
                'image_path' => $url,
                'updated_at' => now(),
            ]);
        }

        $brandDomains = [
            'samsung' => 'samsung.com',
            'apple' => 'apple.com',
            'xiaomi' => 'mi.com',
            'tecno' => 'tecno-mobile.com',
            'infinix' => 'infinixmobility.com',
            'oppo' => 'oppo.com',
            'realme' => 'realme.com',
            'nokia' => 'nokia.com',
            'anker' => 'anker.com',
            'jbl' => 'jbl.com',
            'baseus' => 'baseus.com',
            'belkin' => 'belkin.com',
        ];

        $brandLogos = [];
        foreach ($brandDomains as $slug => $domain) {
            $brandLogos[$slug] = 'https://www.google.com/s2/favicons?domain='.urlencode($domain).'&sz=128';
        }

        foreach ($brandLogos as $slug => $url) {
            DB::table('brands')->where('slug', $slug)->update([
                'logo_path' => $url,
                'updated_at' => now(),
            ]);
        }

        $this->command?->info('CatalogueMediaSeeder: category images and brand logos updated.');
    }
}
