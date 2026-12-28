<?php

use App\Support\LockedFile;

/*
 * Opens a backup on any computer with PHP. Nothing else is needed:
 *   php open-backup.php alladin-2026-12-28.backup
 * It asks for the backup password and writes a .sql file next to it. That file holds customer data: delete it after use.
 */

require __DIR__.'/../app/Support/LockedFile.php';

$from = $argv[1] ?? '';
if (! is_file($from)) {
    exit("Use: php open-backup.php FILE.backup\n");
}
fwrite(STDOUT, 'Backup password (you do not see it while typing): ');
$tty = stream_isatty(STDIN);
$tty && shell_exec('stty -echo');
$password = rtrim((string) fgets(STDIN), "\r\n");
$tty && shell_exec('stty echo');
$to = preg_replace('/\.backup$/', '', $from).'.sql';
try {
    LockedFile::open($from, $password, $to);
    echo "\nReady: $to\n";
} catch (Throwable $e) {
    echo "\n", $e->getMessage(), "\n";
    exit(1);
}
