<?php

namespace App\Support;

/** The order was cancelled or paid while the customer was choosing how to pay. */
class OrderChanged extends \RuntimeException
{
    public function __construct()
    {
        parent::__construct('This order is not waiting for payment');
    }
}
