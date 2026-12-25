<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class CheckoutGateways
{
    public function managed(): bool
    {
        return (bool) config('payments.manage_checkout_gateways')
            && app()->environment('local', 'testing', 'staging');
    }

    // Explicit implementations only. A catalogue entry is never an integration.
    // AzamPay must remain unavailable until its merchant sandbox contract and
    // authenticated status verification have been implemented and accepted.
    public function implemented(string $provider): bool
    {
        return $provider === 'pesapal';
    }

    public function resolve(string $provider): ?HostedCheckoutGateway
    {
        if (! $this->implemented($provider)) {
            return null;
        }

        $gateway = app(PesapalGateway::class);
        if (! $gateway->isConfigured()) {
            return null;
        }

        if (! $this->managed()) {
            return $gateway;
        }

        // The isolated test configuration must never initiate live payments.
        if (! $this->sandboxSafe()) {
            return null;
        }

        $entry = DB::table('payment_gateways')
            ->where('provider_code', $provider)
            ->whereNull('deleted_at')
            ->where('is_active', true)
            ->where('mode', 'test')
            ->where('currency_code', 'TZS')
            ->first();

        return $entry ? $gateway : null;
    }

    public function sandboxSafe(): bool
    {
        return ! $this->managed() || (
            rtrim((string) config('services.pesapal.base_url'), '/') === 'https://cybqa.pesapal.com/pesapalv3'
            && strtoupper((string) config('services.pesapal.currency')) === 'TZS'
        );
    }

    public function methods(): array
    {
        if (! $this->resolve('pesapal')) {
            return [];
        }

        return [[
            'value' => 'pesapal',
            'label' => 'Card or mobile money (Pesapal)',
            'hint' => 'Complete your payment on Pesapal.',
        ]];
    }

    public function status(string $provider): string
    {
        if (! $this->implemented($provider)) {
            return 'integration_required';
        }

        return $this->resolve($provider) ? 'available' : 'unavailable';
    }
}
