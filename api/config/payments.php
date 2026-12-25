<?php

return [
    // Only opt in on an isolated staging system. Production retains the legacy
    // checkout until provider migration, reconciliation and release are approved.
    'manage_checkout_gateways' => env('MANAGE_CHECKOUT_GATEWAYS', false),
];
