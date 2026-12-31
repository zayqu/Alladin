<?php

namespace App\Services;

use App\Models\PushDevice;
use App\Models\User;
use App\Support\Words;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Phone notifications through Expo, which passes them on to Google and Apple. Sent after the answer to the visitor. */
class PushSender
{
    private const URL = 'https://exp.host/--/api/v2/push/send';

    public static function send(int $userId, string $title, string $body, array $target): void
    {
        $tokens = PushDevice::where('user_id', $userId)->pluck('token');
        if ($tokens->isEmpty()) {
            return;
        }
        $language = User::whereKey($userId)->value('language');
        $title = Words::known($title, $language);
        $body = Words::known($body, $language);
        // Only when what it tells really happened.
        DB::afterCommit(fn () => defer(fn () => self::deliver($tokens->values()->all(), $title, $body, $target), always: true));
    }

    private static function deliver(array $tokens, string $title, string $body, array $target): void
    {
        try {
            $answer = Http::timeout(10)->acceptJson()->post(self::URL, array_map(fn (string $token) => [
                'to' => $token, 'title' => $title, 'body' => $body, 'sound' => 'default', 'channelId' => 'default', 'priority' => 'high', 'data' => ['target' => $target],
            ], $tokens));
            if ($answer->failed()) {
                Log::warning('Phone notification refused: '.$answer->status().' '.mb_substr($answer->body(), 0, 300));

                return;
            }
            foreach ($answer->json('data') ?? [] as $n => $ticket) {
                if (($ticket['status'] ?? null) !== 'error') {
                    continue;
                }
                // The app was removed from this phone.
                if (($ticket['details']['error'] ?? null) === 'DeviceNotRegistered' && isset($tokens[$n])) {
                    PushDevice::where('token', $tokens[$n])->delete();
                } else {
                    Log::warning('Phone notification failed: '.mb_substr((string) ($ticket['message'] ?? ''), 0, 300));
                }
            }
        } catch (\Throwable $e) {
            Log::warning('Phone notification not sent: '.$e->getMessage());
        }
    }
}
