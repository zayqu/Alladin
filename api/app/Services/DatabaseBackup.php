<?php

namespace App\Services;

use App\Models\StoreSetting;
use App\Support\LockedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/** The whole database in one locked file per night. Only the owner's password opens it (see LockedFile). */
class DatabaseBackup
{
    /** What fills itself again and is worth nothing in a backup. Its table is kept, its rows are not. */
    private const EMPTY = ['cache', 'cache_locks', 'sessions', 'jobs', 'failed_jobs', 'job_batches', 'personal_access_tokens', 'password_reset_tokens'];

    public static function isSetUp(): bool
    {
        return filled(StoreSetting::current()->backup_lock);
    }

    /** @return list<array{name: string, size: int, made_at: string}> the newest first */
    public static function all(): array
    {
        $files = glob(config('backup.dir').'/alladin-*.backup') ?: [];
        rsort($files);

        return array_map(fn (string $file) => ['name' => basename($file), 'size' => filesize($file), 'made_at' => date(DATE_ATOM, filemtime($file))], $files);
    }

    public static function path(string $name): ?string
    {
        $path = config('backup.dir').'/'.$name;

        return preg_match('/^alladin-[0-9-]+\.backup$/', $name) && is_file($path) ? $path : null;
    }

    /** True when the owner has to do something: no password yet, or no new file for two days. */
    public static function needsAttention(): bool
    {
        $newest = self::all()[0]['made_at'] ?? null;

        return ! self::isSetUp() || ! $newest || strtotime($newest) < time() - 2 * 86400;
    }

    /** @return string the name of the new file */
    public function make(): string
    {
        $settings = StoreSetting::current();
        if (! $settings->backup_lock) {
            throw new \RuntimeException('Choose a backup password in Admin > General Settings first.');
        }
        $dir = config('backup.dir');
        if (! is_dir($dir) && ! mkdir($dir, 0700, true)) {
            throw new \RuntimeException('The backup folder could not be made.');
        }

        return Cache::lock('database-backup', 600)->get(function () use ($dir, $settings) {
            array_map(unlink(...), glob($dir.'/*.part') ?: []);
            $name = 'alladin-'.now()->format('Y-m-d-His').'.backup';
            // Only a finished file gets the real name, and only then an old one goes.
            LockedFile::write("$dir/$name.part", $this->sql(), $settings->backup_lock, $settings->backup_salt);
            rename("$dir/$name.part", "$dir/$name");
            foreach (array_slice(self::all(), config('backup.keep')) as $old) {
                unlink($dir.'/'.$old['name']);
            }

            return $name;
        }) ?: throw new \RuntimeException('A backup is being made right now. Try again in a minute.');
    }

    /** @return \Generator<string> everything needed to build the database again in an empty one */
    private function sql(): \Generator
    {
        $db = DB::connection();
        $mysql = in_array($db->getDriverName(), ['mysql', 'mariadb'], true);
        $quote = fn (string $name) => $mysql ? '`'.str_replace('`', '``', $name).'`' : '"'.str_replace('"', '""', $name).'"';
        $tables = $mysql ? array_map(fn ($row) => array_values((array) $row)[0], $db->select("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'"))
            : array_column($db->select("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"), 'name');

        yield '-- Alladin, '.now()->toIso8601String()."\n".($mysql ? "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\nSET UNIQUE_CHECKS = 0;\nSET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\nSET TIME_ZONE = '+00:00';\n" : "PRAGMA foreign_keys = OFF;\n");
        if ($mysql) {
            // One moment for all tables, while customers go on ordering.
            $zone = $db->scalar('SELECT @@SESSION.time_zone');
            $db->statement('SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ');
            $db->statement("SET SESSION TIME_ZONE = '+00:00'");
            $db->statement('START TRANSACTION WITH CONSISTENT SNAPSHOT');
        }
        $pdo = $db->getPdo();
        try {
            foreach ($tables as $table) {
                $create = $mysql ? array_values((array) $db->selectOne('SHOW CREATE TABLE '.$quote($table)))[1] : $db->scalar("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", [$table]);
                yield "\nDROP TABLE IF EXISTS ".$quote($table).";\n$create;\n";
                if (in_array($table, self::EMPTY, true)) {
                    continue;
                }
                $rows = $pdo->query('SELECT * FROM '.$quote($table));
                $start = null;
                $lines = [];
                $size = 0;
                while ($row = $rows->fetch(\PDO::FETCH_ASSOC)) {
                    $start ??= 'INSERT INTO '.$quote($table).' ('.implode(', ', array_map($quote, array_keys($row))).") VALUES\n";
                    $lines[] = $line = '('.implode(', ', array_map(fn ($value) => match (true) {
                        $value === null => 'NULL',
                        is_int($value) => (string) $value,
                        // Exact also for bytes that are no text.
                        is_string($value) && ! mb_check_encoding($value, 'UTF-8') => ($mysql ? '0x' : "X'").bin2hex($value).($mysql ? '' : "'"),
                        default => $pdo->quote((string) $value),
                    }, $row)).')';
                    if (($size += strlen($line)) > 500_000) {
                        yield $start.implode(",\n", $lines).";\n";
                        [$lines, $size] = [[], 0];
                    }
                }
                if ($lines) {
                    yield $start.implode(",\n", $lines).";\n";
                }
            }
        } finally {
            if ($mysql) {
                $db->statement('COMMIT');
                $db->statement('SET SESSION time_zone = ?', [$zone]);
            }
        }
        yield $mysql ? "\nSET FOREIGN_KEY_CHECKS = 1;\nSET UNIQUE_CHECKS = 1;\n-- End\n" : "\n-- End\n";
    }
}
