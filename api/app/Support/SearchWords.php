<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Finds products by the words customers use, in English and Kiswahili.
 *
 * Every word must fit the product, except words that only say what it is for ("wedding", "harusi"):
 * next to another word those put the best matches first and hide nothing. Add new words to the lists here.
 */
class SearchWords
{
    /** Things we may sell. Matched on name, category and brand only: a chair's text may mention tables. */
    private const THINGS = [
        'chair' => ['chair', 'kiti', 'viti', 'seat'],
        'table' => ['table', 'meza'],
        'sofa' => ['sofa', 'couch', 'kochi', 'makochi'],
        'light' => ['light', 'lamp', 'taa'],
        'decor' => ['decor', 'decoration', 'pambo', 'mapambo'],
        'flower' => ['flower', 'ua', 'maua'],
        'tent' => ['tent', 'hema', 'mahema', 'turubai'],
        'carpet' => ['carpet', 'zulia', 'mazulia'],
        'curtain' => ['curtain', 'backdrop', 'pazia', 'mapazia'],
        'cloth' => ['cloth', 'linen', 'kitambaa', 'vitambaa'],
        'stage' => ['stage', 'jukwaa'],
        'furniture' => ['furniture', 'samani', 'fanicha'],
    ];

    private const LOOKS = [
        'gold' => ['gold', 'golden', 'dhahabu'],
        'silver' => ['silver', 'fedha'],
        'white' => ['white', 'nyeupe', 'cheupe', 'vyeupe', 'jeupe'],
        'black' => ['black', 'nyeusi', 'cheusi', 'vyeusi', 'jeusi'],
        'red' => ['red', 'nyekundu', 'chekundu', 'vyekundu', 'jekundu'],
        'round' => ['round', 'duara', 'mviringo'],
        'folding' => ['folding', 'foldable', 'kukunja'],
        'set' => ['set', 'seti'],
    ];

    private const USES = ['wedding', 'banquet', 'event', 'party', 'venue', 'hall', 'ceremony', 'harusi', 'arusi', 'sherehe', 'shughuli', 'tukio', 'matukio', 'ukumbi', 'ukumbini', 'kumbi'];

    private const SMALL = ['ya', 'vya', 'za', 'la', 'wa', 'cha', 'kwa', 'na', 'the', 'a', 'an', 'of', 'for', 'and', 'with', 'in'];

    /** Narrows a query on `products as p`, `categories as c`, `brands as b`, and returns it with the best matches first when $rank. */
    public static function apply(Builder $query, string $typed, bool $rank): void
    {
        $typed = trim((string) preg_replace('/\s+/u', ' ', Str::lower($typed)));
        $words = array_values(array_diff(array_filter(preg_split('/[^\p{L}\p{N}]+/u', $typed) ?: [], fn ($w) => $w !== ''), self::SMALL));
        $uses = array_values(array_filter($words, fn ($w) => in_array(self::single($w), self::USES, true)));
        $needed = array_values(array_diff($words, $uses)) ?: $words;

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
        foreach (self::THINGS as $english => $names) {
            if (in_array($single, $names, true)) {
                return [array_values(array_unique([$english, $single])), true];
            }
        }
        foreach (self::LOOKS as $english => $names) {
            if (in_array($single, $names, true)) {
                return [array_values(array_unique([$english, $single])), false];
            }
        }

        return [in_array($single, self::USES, true) ? ['wedding', 'banquet', 'event', $single] : [$single], false];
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
