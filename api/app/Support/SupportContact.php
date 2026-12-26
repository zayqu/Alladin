<?php

namespace App\Support;

use App\Models\StoreSetting;

/** The support number customers see, from Admin > General Settings. */
class SupportContact
{
    /** @return array{number: string, whatsapp: string}|null */
    public static function current(): ?array
    {
        $number = trim((string) StoreSetting::current()->phone);
        $digits = preg_replace('/^00/', '', preg_replace('/\D/', '', $number));

        return strlen($digits) < 7 ? null : ['number' => $number, 'whatsapp' => 'https://wa.me/'.$digits];
    }
}
