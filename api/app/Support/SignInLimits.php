<?php

namespace App\Support;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

/** Stops password guessing. Many customers can share one mobile network address, so that limit is wider. */
class SignInLimits
{
    public static function register(): void
    {
        $tooMany = fn () => response()->json(['error' => 'Too many attempts. Please wait a few minutes and try again.'], 429);

        RateLimiter::for('sign-in', function (Request $request) use ($tooMany) {
            $phone = PhoneNumber::pair((string) $request->input('country_code'), (string) $request->input('phone'));
            $account = strtolower(trim((string) $request->input('email'))).'|'.implode('', $phone);

            return [
                Limit::perMinutes(5, 10)->by('account:'.sha1($account.'|'.$request->ip()))->response($tooMany),
                Limit::perMinutes(60, 60)->by('everywhere:'.sha1($account))->response($tooMany),
                Limit::perMinute(60)->by('network:'.$request->ip())->response($tooMany),
            ];
        });
    }
}
