<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Finds products by the words customers use, in the languages of search-words.php.
 *
 * Every word must fit the product, except words that only say what it is for ("wedding", "harusi"):
 * next to another word those put the best matches first and hide nothing. New words go into search-words.php.
 */
class SearchWords
{
    /** @var array{things: array<string, string>, looks: array<string, string>, uses: array<string, true>, deal: array<string, true>, small: array<string, true>}|null word => the English word */
    private static ?array $lists = null;

    /** Narrows a query on `products as p`, `categories as c`, `brands as b`, and returns it with the best matches first when $rank. */
    public static function apply(Builder $query, string $typed, bool $rank): void
    {
        $typed = trim((string) preg_replace('/\s+/u', ' ', Str::lower($typed)));
        $words = self::words($typed);
        $uses = array_values(array_filter($words, fn ($w) => self::find('uses', $w) !== null));
        $needed = array_values(array_diff($words, $uses)) ?: $words;
        $asked = preg_split('/[^\p{L}\p{M}\p{N}]+/u', $typed, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        // Only "wholesale" or "price", and no product: everything is for sale that way.
        if ($words === [] && array_filter($asked, self::isDeal(...))) {
            return;
        }

        $query->where(function ($q) use ($typed, $needed) {
            $q->where('p.name', 'like', self::like($typed))->orWhere('p.slug', 'like', self::like($typed));
            if ($needed !== []) {
                $q->orWhere(function ($all) use ($needed) {
                    foreach ($needed as $word) {
                        $all->where(fn ($one) => self::fits($one, $word));
                    }
                });
            }
        });

        if ($rank) {
            $query->orderByRaw('CASE WHEN LOWER(p.name) LIKE ? THEN 0 ELSE 1 END', [self::like($typed)]);
            if ($uses !== []) {
                $query->orderByRaw('CASE WHEN LOWER(COALESCE(p.description, \'\')) LIKE ? OR LOWER(p.name) LIKE ? THEN 0 ELSE 1 END', ['%wedding%', '%wedding%']);
            }
        }
    }

    private static function isDeal(string $word): bool
    {
        return self::find('deal', $word) !== null;
    }

    private static function fits(Builder $query, string $word): void
    {
        [$terms, $isThing] = self::terms($word);
        foreach ($terms as $term) {
            $like = self::like($term);
            foreach (['p.name', 'p.slug', 'c.name', 'b.name', ...($isThing ? [] : ['p.description'])] as $column) {
                $query->orWhere($column, 'like', $like);
            }
            if (! $isThing) {
                $query->orWhereExists(fn ($q) => $q->select(DB::raw(1))->from('product_images as si')->whereColumn('si.product_id', 'p.id')->whereNull('si.deleted_at')->where('si.color', 'like', $like));
            }
        }
    }

    /** @return array{0: list<string>, 1: bool} what to look for, and whether it is a thing */
    private static function terms(string $word): array
    {
        $single = self::single($word);
        foreach (['things' => true, 'looks' => false] as $list => $isThing) {
            if ($english = self::find($list, $word)) {
                return [array_values(array_unique([$english, $single])), $isThing];
            }
        }

        return [self::find('uses', $word) !== null ? ['wedding', 'banquet', 'event', $single] : [$single], false];
    }

    /** @return list<string> the words that say something, "婚礼椅子" cut into its two */
    private static function words(string $typed): array
    {
        $words = [];
        foreach (preg_split('/[^\p{L}\p{M}\p{N}]+/u', $typed, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $word) {
            array_push($words, ...(preg_match('/\p{Han}/u', $word) ? self::cut($word) : [$word]));
        }

        return array_values(array_unique(array_filter($words, fn ($w) => self::find('small', $w) === null && ! self::isDeal($w))));
    }

    /** Chinese is written without spaces: takes the longest words we know, and keeps the rest as it is. */
    private static function cut(string $text): array
    {
        $words = [];
        $rest = '';
        for ($at = 0; $at < mb_strlen($text); $at += $step) {
            $step = 1;
            $known = null;
            for ($length = 4; $length > 0 && $known === null; $length--) {
                $part = mb_substr($text, $at, $length);
                foreach (['things', 'looks', 'uses', 'deal', 'small'] as $list) {
                    if (mb_strlen($part) === $length && self::find($list, $part) !== null) {
                        [$known, $step] = [$part, $length];
                        break;
                    }
                }
            }
            if ($known === null) {
                $rest .= mb_substr($text, $at, 1);
            } else {
                array_push($words, ...array_filter([$rest, $known], fn ($w) => $w !== ''));
                $rest = '';
            }
        }

        return $rest === '' ? $words : [...$words, $rest];
    }

    /** The English word for one of the list, or null. */
    private static function find(string $list, string $word): ?string
    {
        if (self::$lists === null) {
            $source = require __DIR__.'/search-words.php';
            foreach (['things', 'looks'] as $kind) {
                foreach ($source[$kind] as $english => $names) {
                    foreach ([$english, ...explode(' ', $names)] as $name) {
                        self::$lists[$kind][self::plain($name)] ??= $english;
                    }
                }
            }
            foreach (['uses', 'deal', 'small'] as $kind) {
                self::$lists[$kind] = array_fill_keys(array_map(self::plain(...), explode(' ', $source[$kind])), $kind);
            }
        }

        return self::$lists[$list][self::plain($word)] ?? self::$lists[$list][self::single(self::plain($word))] ?? null;
    }

    /** Without accents in the Latin alphabet ("décor", "Stühle"); without the article in Arabic ("الكراسي"). */
    private static function plain(string $word): string
    {
        if (preg_match('/^[\p{Latin}\p{M}\p{N}]+$/u', $word)) {
            return Str::lower(Str::ascii($word));
        }

        return preg_replace('/^ال(?=\p{Arabic}{3})/u', '', strtr($word, ['أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ة' => 'ه', 'ё' => 'е', '़' => '']));
    }

    /** "chairs" also finds "Chair". */
    private static function single(string $word): string
    {
        return mb_strlen($word) > 3 && str_ends_with($word, 's') && ! str_ends_with($word, 'ss') ? mb_substr($word, 0, -1) : $word;
    }

    private static function like(string $term): string
    {
        return '%'.str_replace(['%', '_'], ' ', $term).'%';
    }
}
