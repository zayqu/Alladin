<?php

namespace App\Support;

/**
 * What the server itself writes to customers (emails and phone notifications), in their language.
 * The lists are `lang/<code>.json`: the English sentence, and {0}, {1} for the changing parts, like `shared/i18n` for the shop.
 * On screen the shop and the app translate, so answers of the API stay English.
 */
class Words
{
    public const LANGUAGES = ['en', 'sw', 'fr', 'pt', 'es'];

    /** The sentence in the language of this email. A sentence without a translation stays English. */
    public static function say(string $english, string|int|float|null ...$parts): string
    {
        return self::fill(__($english), $parts);
    }

    /** The same for a finished text, such as the title of a notice: "Request closed: Gold chair". */
    public static function known(string $text, ?string $language): string
    {
        $list = self::list($language);
        if (isset($list[$text])) {
            return $list[$text];
        }
        foreach ($list as $english => $said) {
            if (str_contains($english, '{0}') && preg_match('/^'.preg_replace('/\\\\\{\d\\\\\}/', '(.+)', preg_quote($english, '/')).'$/us', $text, $parts)) {
                return self::fill($said, array_slice($parts, 1));
            }
        }

        return $text;
    }

    /** @return array<string, string> */
    private static function list(?string $language): array
    {
        static $lists = [];
        if ($language === 'en' || ! in_array($language, self::LANGUAGES, true)) {
            return [];
        }

        return $lists[$language] ??= json_decode((string) @file_get_contents(lang_path("{$language}.json")), true) ?: [];
    }

    private static function fill(string $sentence, array $parts): string
    {
        return strtr($sentence, collect($parts)->values()->mapWithKeys(fn ($part, $n) => ['{'.$n.'}' => (string) $part])->all());
    }
}
