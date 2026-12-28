<?php

namespace App\Support;

use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;

/**
 * Tells the administrators by email when errors jump, before customers do. It counts in a file and remembers the
 * addresses there, so it also works while the database is down. One email in three hours, however bad it gets.
 */
class ErrorAlert
{
    private const LIMIT = 5;

    private const MINUTES = 10;

    private const QUIET_HOURS = 3;

    private static bool $busy = false;

    public static function note(MessageLogged $log): void
    {
        if (self::$busy || ! in_array($log->level, ['error', 'critical', 'alert', 'emergency'], true)) {
            return;
        }
        self::$busy = true;
        try {
            $store = Cache::store(config('app.error_alert_store'));
            $key = 'error-alert:'.intdiv(now()->timestamp, self::MINUTES * 60);
            $seen = $store->get($key, []);
            $seen[] = self::safe($log->message);
            $store->put($key, array_slice($seen, -20), self::MINUTES * 60);
            if (count($seen) >= self::LIMIT && $store->add('error-alert:sent', true, self::QUIET_HOURS * 3600)) {
                $text = 'Alladin had '.count($seen).' errors in '.self::MINUTES." minutes. Customers may notice it.\n\nWhat went wrong, newest last:\n- "
                    .implode("\n- ", array_unique($seen))."\n\nOpen the shop and try it. Then send this email to the person who looks after the code. The next email like this comes in ".self::QUIET_HOURS.' hours at the earliest.';
                defer(fn () => self::send($text), always: true);
            }
        } catch (\Throwable $e) {
            error_log('Error alert failed: '.$e->getMessage());
        } finally {
            self::$busy = false;
        }
    }

    private static function send(string $text): void
    {
        self::$busy = true;
        try {
            $to = self::addresses();
            $to && Mail::raw($text, fn ($mail) => $mail->to($to)->subject('Alladin: something is going wrong'));
        } catch (\Throwable $e) {
            error_log('Error alert could not be sent: '.$e->getMessage());
        } finally {
            self::$busy = false;
        }
    }

    /** @return list<string> from the database, or as they were when it last answered */
    private static function addresses(): array
    {
        $store = Cache::store(config('app.error_alert_store'));
        try {
            $store->forever('error-alert:to', $to = PanelRoles::administratorEmails());

            return $to;
        } catch (\Throwable) {
            return $store->get('error-alert:to', []);
        }
    }

    /** Every day once, so the addresses are known when the database is not. */
    public static function rememberAddresses(): void
    {
        self::addresses();
    }

    /** Names of tables and problems, never what a customer typed. */
    private static function safe(string $message): string
    {
        $message = preg_replace(['/\(Connection:.*/s', '/[^\s"\'<>()]+@[^\s"\'<>()]+/', '/\+?\d[\d\s-]{6,}\d/'], ['', '(email)', '(number)'], $message);

        return mb_strimwidth(trim(strtok($message, "\n") ?: ''), 0, 180, '…');
    }
}
