<?php

namespace App\Support;

/**
 * A file that anybody can lock and only the owner's password can open. The server keeps the lock (a public key) and
 * the matching key, itself locked with the password. The password is kept nowhere. Used without Laravel by
 * tools/open-backup.php too, and needs only what every PHP has: openssl and zlib.
 *
 * Layout: MAGIC, then blocks of 4 bytes length + content: the locked key, the file's own key locked with the public
 * key, and parts of the zipped data, each locked with AES-256-GCM. Its number and "last" are part of every seal.
 */
final class LockedFile
{
    private const MAGIC = "ALLADIN-LOCKED-1\n";

    private const PART = 262144;

    private const ROUNDS = 600000;

    /** @return array{lock: string, key: string} to keep on the server: the public key, and the key that only the password opens */
    public static function lockFor(#[\SensitiveParameter] string $password): array
    {
        $pair = openssl_pkey_new(['private_key_bits' => 3072, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        if (! $pair || ! openssl_pkey_export($pair, $private)) {
            throw new \RuntimeException('The server could not make a key.');
        }
        $salt = random_bytes(16);

        return ['lock' => openssl_pkey_get_details($pair)['key'], 'key' => base64_encode($salt.self::seal($private, self::fromPassword($password, $salt), 'key'))];
    }

    /** @param  iterable<string>  $data */
    public static function write(string $path, iterable $data, string $lock, string $lockedKey): void
    {
        $out = fopen($path, 'xb') ?: throw new \RuntimeException('The file could not be made.');
        try {
            chmod($path, 0600);
            $key = random_bytes(32);
            if (! openssl_public_encrypt($key, $forOwner, $lock, OPENSSL_PKCS1_OAEP_PADDING)) {
                throw new \RuntimeException('The file could not be locked.');
            }
            self::put($out, self::MAGIC);
            self::block($out, base64_decode($lockedKey));
            self::block($out, $forOwner);
            $zip = deflate_init(ZLIB_ENCODING_GZIP, ['level' => 6]);
            $waiting = '';
            $n = 0;
            foreach ($data as $piece) {
                $waiting .= deflate_add($zip, $piece, ZLIB_NO_FLUSH);
                while (strlen($waiting) > self::PART) {
                    self::block($out, self::seal(substr($waiting, 0, self::PART), $key, $n++.' more'));
                    $waiting = substr($waiting, self::PART);
                }
            }
            $waiting .= deflate_add($zip, '', ZLIB_FINISH);
            $parts = str_split($waiting, self::PART);
            foreach ($parts as $i => $part) {
                self::block($out, self::seal($part, $key, $n++.($i === array_key_last($parts) ? ' last' : ' more')));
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
            $lockedKey = (string) self::next($in);
            $private = self::unseal(substr($lockedKey, 16), self::fromPassword($password, substr($lockedKey, 0, 16)), 'key');
            if ($private === null) {
                throw new \RuntimeException('Wrong password.');
            }
            if (! openssl_private_decrypt((string) self::next($in), $key, $private, OPENSSL_PKCS1_OAEP_PADDING)) {
                throw new \RuntimeException('The backup is damaged or not complete.');
            }
            $out = fopen($to, 'xb') ?: throw new \RuntimeException('The new file could not be made. Does it exist already?');
            chmod($to, 0600);
            $zip = inflate_init(ZLIB_ENCODING_GZIP);
            for ($n = 0, $last = false; ! $last; $n++) {
                $part = self::next($in);
                $text = $part === null ? null : self::unseal($part, $key, $n.' more');
                if ($part !== null && $text === null) {
                    $text = self::unseal($part, $key, $n.' last');
                    $last = true;
                }
                if ($text === null) {
                    throw new \RuntimeException('The backup is damaged or not complete.');
                }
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

    private static function fromPassword(#[\SensitiveParameter] string $password, string $salt): string
    {
        return hash_pbkdf2('sha256', $password, $salt, self::ROUNDS, 32, true);
    }

    private static function seal(string $text, string $key, string $about): string
    {
        $nonce = random_bytes(12);
        $locked = openssl_encrypt($text, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $nonce, $tag, $about, 16);

        return $locked === false ? throw new \RuntimeException('The file could not be locked.') : $nonce.$tag.$locked;
    }

    private static function unseal(string $sealed, string $key, string $about): ?string
    {
        if (strlen($sealed) < 28) {
            return null;
        }
        $text = openssl_decrypt(substr($sealed, 28), 'aes-256-gcm', $key, OPENSSL_RAW_DATA, substr($sealed, 0, 12), substr($sealed, 12, 16), $about);

        return $text === false ? null : $text;
    }

    private static function block($out, string $bytes): void
    {
        self::put($out, pack('N', strlen($bytes)).$bytes);
    }

    private static function next($in): ?string
    {
        $length = stream_get_contents($in, 4);
        $size = strlen((string) $length) === 4 ? unpack('N', $length)[1] : 0;
        if ($size < 1 || $size > self::PART + 28) {
            return null;
        }
        $bytes = stream_get_contents($in, $size);

        return strlen((string) $bytes) === $size ? $bytes : null;
    }

    private static function put($out, string $bytes): void
    {
        if (fwrite($out, $bytes) !== strlen($bytes)) {
            throw new \RuntimeException('The disk is full.');
        }
    }
}
