<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LightImageTest extends TestCase
{
    public function test_heavy_photos_are_served_as_a_small_copy_and_light_ones_untouched(): void
    {
        if (! function_exists('imagewebp')) {
            $this->markTestSkipped('GD with WebP is not installed.');
        }
        Storage::fake('public');
        $image = imagecreatetruecolor(1400, 700);
        for ($i = 0; $i < 60000; $i++) {
            imagesetpixel($image, random_int(0, 1399), random_int(0, 699), random_int(0, 0xFFFFFF));
        }
        ob_start();
        imagepng($image);
        $png = ob_get_clean();
        Storage::disk('public')->put('products/big.png', $png);
        Storage::disk('public')->put('products/small.jpg', 'tiny');

        $response = $this->get('/api/v1/media/products/big.png')->assertOk()->assertHeader('Content-Type', 'image/webp');
        $body = $response->streamedContent();
        $this->assertLessThan(strlen($png), strlen($body));
        $this->assertSame(1000, imagesx(imagecreatefromstring($body)));
        $small = $this->get('/api/v1/media/products/big.png?w=360')->assertOk()->streamedContent();
        $this->assertSame(360, imagesx(imagecreatefromstring($small)));
        $this->assertLessThan(strlen($body), strlen($small));
        // Only sizes on the list are made.
        $this->assertSame(1000, imagesx(imagecreatefromstring($this->get('/api/v1/media/products/big.png?w=361')->streamedContent())));
        $this->assertCount(2, Storage::disk('public')->files('light'));
        $this->assertSame('tiny', $this->get('/api/v1/media/products/small.jpg')->streamedContent());
        $this->get('/api/v1/media/products/none.png')->assertNotFound();
    }
}
