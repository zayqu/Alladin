<?php

namespace Tests\Feature;

use App\Support\SafeUpload;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/** Only the picture itself is kept from a photo that somebody sends. */
class SafeUploadTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function jpeg(int $width, int $height, string $exif = ''): string
    {
        ob_start();
        imagejpeg(imagecreatetruecolor($width, $height));
        $bytes = ob_get_clean();

        return $exif === '' ? $bytes : substr($bytes, 0, 2)."\xFF\xE1".pack('n', strlen($exif) + 2).$exif.substr($bytes, 2);
    }

    private function keep(string $name, string $bytes): string
    {
        [$path, $mime] = SafeUpload::store(UploadedFile::fake()->createWithContent($name, $bytes), 'messages/1');
        $this->assertSame('image/jpeg', $mime);
        $this->assertStringEndsWith('.jpg', $path);

        return Storage::disk('local')->get($path);
    }

    public function test_hidden_code_and_the_place_of_a_photo_are_gone(): void
    {
        $exif = "Exif\0\0GPS-SECRET-PLACE";
        $kept = $this->keep('photo.jpg', $this->jpeg(60, 40, $exif).'<?php system($_GET["x"]); ?><script>alert(1)</script>');
        $this->assertStringNotContainsString('<?php', $kept);
        $this->assertStringNotContainsString('<script', $kept);
        $this->assertStringNotContainsString('GPS-SECRET-PLACE', $kept);
        $this->assertSame([60, 40], array_slice(getimagesizefromstring($kept), 0, 2));
    }

    public function test_a_photo_taken_sideways_stands_up_and_a_large_one_gets_smaller(): void
    {
        $exif = "Exif\0\0II*\0".pack('V', 8).pack('v', 1).pack('vvVvv', 0x0112, 3, 1, 6, 0).pack('V', 0);
        $this->assertSame([40, 60], array_slice(getimagesizefromstring($this->keep('a.jpg', $this->jpeg(60, 40, $exif))), 0, 2));
        $this->assertSame([2400, 1200], array_slice(getimagesizefromstring($this->keep('b.jpg', $this->jpeg(3000, 1500))), 0, 2));
    }

    public function test_something_that_is_no_photo_is_refused(): void
    {
        $this->expectException(ValidationException::class);
        SafeUpload::store(UploadedFile::fake()->createWithContent('x.jpg', "\xFF\xD8\xFFnot a photo"), 'messages/1');
    }

    public function test_a_photo_that_would_fill_the_memory_is_refused_before_it_is_opened(): void
    {
        $header = "\x89PNG\r\n\x1a\n".pack('N', 13).'IHDR'.pack('NN', 60000, 60000)."\x08\x02\0\0\0";
        $this->expectExceptionMessage('too large');
        SafeUpload::store(UploadedFile::fake()->createWithContent('bomb.png', $header.pack('N', crc32(substr($header, 12)))), 'messages/1');
    }
}
