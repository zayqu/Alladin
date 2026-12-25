<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Web address made from a name. Two items may share a name, so a taken address gets a number. */
class UniqueSlug
{
    public static function make(string $table, string $name, ?int $ownId = null): string
    {
        $base = Str::limit(Str::slug($name) ?: 'item', 180, '');
        for ($n = 1, $slug = $base; DB::table($table)->where('slug', $slug)->where('id', '!=', $ownId ?? 0)->exists(); $slug = $base.'-'.$n) {
            $n++;
        }

        return $slug;
    }
}
