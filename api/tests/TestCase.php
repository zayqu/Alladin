<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** What staff writes when money arrived in the bank. Every call is another transfer. */
    protected function bankMoney(int|float $amount, array $more = []): array
    {
        static $transfers = 0;

        return $more + ['received_tzs' => (int) ceil($amount), 'bank_reference' => 'FT26'.str_pad((string) ++$transfers, 6, '0', STR_PAD_LEFT), 'received_on' => now()->toDateString()];
    }
}
