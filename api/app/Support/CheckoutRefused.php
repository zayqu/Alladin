<?php

namespace App\Support;

/** Undoes the order that was being saved and tells the customer why. */
class CheckoutRefused extends \RuntimeException
{
    /** @param  array<string, mixed>  $answer */
    public function __construct(public readonly array $answer, public readonly int $status)
    {
        parent::__construct($answer['error']);
    }
}
