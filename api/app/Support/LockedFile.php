<?php

namespace App\Support;

/**
 * A file that anybody can lock and only the owner's password can open. The server keeps the lock (a public key),
 * never the password or anything that opens the file. Used without Laravel by tools/open-backup.php too.
 *
 * Layout: MAGIC, salt (16), sealed file key (80), stream header (24), then parts of 4 bytes length + locked data.
 */
final class LockedFile
{
    private const MAGIC = "ALLADIN-LOCKED-1\n";

    private const PART = 65536;

    /** @return array{lock: string, salt: string} both as hex, to keep on the server */
    public static function lockFor(#[\SensitiveParameter] string $password): array
    {
        $salt = random_bytes(SODIUM_CRYPTO_PWHASH_SALTBYTES);

        return ['lock' => bin2hex(sodium_crypto_box_publickey(self::keys($password, $salt))), 'salt' => bin2hex($salt)];
    }

    /** @param  iterable<string>  $data */
    public static function write(string $path, iterable $data, string $lock, string $salt): void
    {
        $out = fopen($path, 'xb') ?: throw new \RuntimeException('The file could not be made.');
        try {
            chmod($path, 0600);
            $key = sodium_crypto_secretstream_xchacha20poly1305_keygen();
            [$state, $header] = sodium_crypto_secretstream_xchacha20poly1305_init_push($key);
            self::put($out, self::MAGIC.hex2bin($salt).sodium_crypto_box_seal($key, hex2bin($lock)).$header);
            $zip = deflate_init(ZLIB_ENCODING_GZIP, ['level' => 6]);
            $waiting = '';
            foreach ($data as $piece) {
                $waiting .= deflate_add($zip, $piece, ZLIB_NO_FLUSH);
                while (strlen($waiting) >= self::PART) {
                    self::part($out, $state, substr($waiting, 0, self::PART), SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_TAG_MESSAGE);
                    $waiting = substr($waiting, self::PART);
                }
            }
            $waiting .= deflate_add($zip, '', ZLIB_FINISH);
            foreach ($parts = str_split($waiting, self::PART) as $n => $part) {
                self::part($out, $state, $part, $n === array_key_last($parts) ? SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_TAG_FINAL : SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_TAG_MESSAGE);
            }
            if (! fflush($out)) {
                throw new \RuntimeException('The disk is full.');
            }
        } finally {
            fclose($out);
        }
    }

    /** Writes the readable content to $to. Throws when the password is wrong or the file was changed or cut off. */
    public static function open(string $path, #[\SensitiveParameter] string $password, string $to): void
    {
        $in = fopen($path, 'rb') ?: throw new \RuntimeException('The file cannot be read.');
        $out = null;
        try {
            if (fread($in, strlen(self::MAGIC)) !== self::MAGIC) {
                throw new \RuntimeException('This is not an Alladin backup.');
            }
            $keys = self::keys($password, (string) fread($in, SODIUM_CRYPTO_PWHASH_SALTBYTES));
            $key = sodium_crypto_box_seal_open((string) fread($in, 80), $keys);
            if ($key === false) {
                throw new \RuntimeException('Wrong password.');
            }
            $state = sodium_crypto_secretstream_xchacha20poly1305_init_pull((string) fread($in, SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_HEADERBYTES), $key);
            $out = fopen($to, 'xb') ?: throw new \RuntimeException('The new file could not be made. Does it exist already?');
            chmod($to, 0600);
            $zip = inflate_init(ZLIB_ENCODING_GZIP);
            $tag = null;
            while ($tag !== SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_TAG_FINAL) {
                $length = fread($in, 4);
                $size = strlen((string) $length) === 4 ? unpack('N', $length)[1] : 0;
                $part = $size > 0 && $size <= self::PART + SODIUM_CRYPTO_SECRETSTREAM_XCHACHA20POLY1305_ABYTES ? stream_get_contents($in, $size) : '';
                $plain = $part === '' ? false : sodium_crypto_secretstream_xchacha20poly1305_pull($state, $part);
                if ($plain === false) {
                    throw new \RuntimeException('The backup is damaged or not complete.');
                }
                [$text, $tag] = $plain;
                self::put($out, (string) inflate_add($zip, $text));
            }
        } catch (\Throwable $e) {
            if ($out) {
                unlink($to);
            }
            throw $e;
        } finally {
            fclose($in);
            $out && fclose($out);
        }
    }

    private static function keys(#[\SensitiveParameter] string $password, string $salt): string
    {
        return sodium_crypto_box_seed_keypair(sodium_crypto_pwhash(SODIUM_CRYPTO_BOX_SEEDBYTES, $password, $salt, 4, SODIUM_CRYPTO_PWHASH_MEMLIMIT_INTERACTIVE, SODIUM_CRYPTO_PWHASH_ALG_ARGON2ID13));
    }

    private static function part($out, string &$state, string $text, int $tag): void
    {
        $part = sodium_crypto_secretstream_xchacha20poly1305_push($state, $text, '', $tag);
        self::put($out, pack('N', strlen($part)).$part);
    }

    private static function put($out, string $bytes): void
    {
        if (fwrite($out, $bytes) !== strlen($bytes)) {
            throw new \RuntimeException('The disk is full.');
        }
    }
}
