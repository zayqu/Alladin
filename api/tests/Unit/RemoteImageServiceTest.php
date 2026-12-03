<?php

namespace Tests\Unit;

use App\Services\RemoteImageService;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class RemoteImageServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_download_compress_and_store_saves_optimized_image(): void
    {
        $binary = $this->fakeJpegBinary(1400, 1000);
        Http::fake([
            'https://cdn.example.com/large.jpg' => Http::response($binary, 200, ['Content-Type' => 'image/jpeg']),
        ]);

        $service = new RemoteImageService(200);
        $result = $service->downloadCompressAndStore('https://cdn.example.com/large.jpg');

        $this->assertNotNull($result);
        $this->assertNotEmpty($result['path']);
        Storage::disk('public')->assertExists($result['path']);
        $this->assertLessThanOrEqual(200 * 1024, $result['bytes']);
    }

    public function test_download_compress_and_store_returns_null_for_invalid_url(): void
    {
        $service = new RemoteImageService();
        $this->assertNull($service->downloadCompressAndStore('not-a-url'));
    }

    private function fakeJpegBinary(int $width, int $height): string
    {
        $image = imagecreatetruecolor($width, $height);
        $color = imagecolorallocate($image, 30, 120, 220);
        imagefill($image, 0, 0, $color);

        ob_start();
        imagejpeg($image, null, 95);
        $binary = ob_get_clean();
        imagedestroy($image);

        return $binary;
    }
}
