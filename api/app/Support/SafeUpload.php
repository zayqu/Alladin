<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Keeps a private file from a customer or the team. A photo is drawn again and only the new picture is kept, so
 * nothing hidden inside the file survives: no code, and no place where the photo was taken. A PDF is kept as it is.
 */
final class SafeUpload
{
    private const LONGEST = 2400;

    /** 50 megapixels: more would fill the server's memory. */
    private const MAX_PIXELS = 50_000_000;

    /** @return array{0: ?string, 1: ?string} path on the private disk, and what it is */
    public static function store(?UploadedFile $file, string $folder, string $field = 'file'): array
    {
        if (! $file) {
            return [null, null];
        }
        if ($file->getMimeType() === 'application/pdf') {
            return [$file->store($folder, 'local'), 'application/pdf'];
        }
        $path = $folder.'/'.Str::random(40).'.jpg';
        Storage::disk('local')->put($path, self::redraw($file, $field));

        return [$path, 'image/jpeg'];
    }

    private static function redraw(UploadedFile $file, string $field): string
    {
        $bytes = (string) $file->get();
        [$width, $height] = @getimagesizefromstring($bytes) ?: [0, 0];
        if ($width < 1 || $height < 1) {
            self::refuse($field, 'This photo cannot be opened. Send another one.');
        }
        if ($width * $height > self::MAX_PIXELS) {
            self::refuse($field, 'This photo is too large. Send a smaller one, or a screenshot of it.');
        }
        if ($width * $height > 12_000_000) {
            @ini_set('memory_limit', '512M');
        }
        $image = @imagecreatefromstring($bytes);
        if (! $image) {
            self::refuse($field, 'This photo cannot be opened. Send another one.');
        }
        if (max($width, $height) > self::LONGEST) {
            $scale = self::LONGEST / max($width, $height);
            $image = imagescale($image, max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)));
        }
        // See-through parts become white, as on paper.
        $page = imagecreatetruecolor(imagesx($image), imagesy($image));
        imagefill($page, 0, 0, imagecolorallocate($page, 255, 255, 255));
        imagecopy($page, $image, 0, 0, 0, 0, imagesx($image), imagesy($image));
        $turn = [3 => 180, 6 => -90, 8 => 90][self::orientation($bytes)] ?? 0;
        if ($turn) {
            $page = imagerotate($page, $turn, 0);
        }
        ob_start();
        imagejpeg($page, null, 85);

        return (string) ob_get_clean();
    }

    /** How the phone was held, as written in a JPEG. Read by hand, because not every server has the exif extension. */
    private static function orientation(string $bytes): int
    {
        $start = strpos(substr($bytes, 0, 65536), "Exif\0\0");
        if (! str_starts_with($bytes, "\xFF\xD8") || $start === false) {
            return 1;
        }
        $tiff = substr($bytes, $start + 6, 65536);
        [$short, $long] = str_starts_with($tiff, 'II') ? ['v', 'V'] : ['n', 'N'];
        $read = fn (string $as, int $at, int $size) => strlen($part = substr($tiff, $at, $size)) === $size ? unpack($as, $part)[1] : 0;
        $table = $read($long, 4, 4);
        for ($n = 0, $count = min(100, $read($short, $table, 2)); $n < $count; $n++) {
            $entry = $table + 2 + $n * 12;
            if ($read($short, $entry, 2) === 0x0112) {
                return $read($short, $entry + 8, 2);
            }
        }

        return 1;
    }

    private static function refuse(string $field, string $why): never
    {
        throw ValidationException::withMessages([$field => $why]);
    }
}
