<?php

namespace App\Http\Middleware;

use App\Support\Words;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** The shop and the app say in which language the customer reads. It is kept with the account, for emails and phone notifications. */
class RememberLanguage
{
    public function handle(Request $request, Closure $next): Response
    {
        $answer = $next($request);
        $language = $request->header('X-Language');
        if (in_array($language, Words::LANGUAGES, true) && ($user = $request->user()) && $user->language !== $language) {
            $user->newQuery()->whereKey($user->getKey())->update(['language' => $language]);
        }

        return $answer;
    }
}
