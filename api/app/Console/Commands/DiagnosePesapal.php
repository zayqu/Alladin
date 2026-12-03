<?php

namespace App\Console\Commands;

use App\Services\PesapalGateway;
use Illuminate\Console\Command;

class DiagnosePesapal extends Command
{
    protected $signature = 'pesapal:diagnose';

    protected $description = 'Check Pesapal credentials, URLs, and token (no payment charge)';

    public function handle(PesapalGateway $pesapal): int
    {
        $report = $pesapal->diagnose();

        foreach ($report as $key => $value) {
            if (is_bool($value)) {
                $this->line(sprintf('%-22s %s', $key.':', $value ? 'yes' : 'no'));
            } else {
                $this->line(sprintf('%-22s %s', $key.':', $value ?? '—'));
            }
        }

        if (! ($report['auth_ok'] ?? false)) {
            $this->newLine();
            $this->error('Pesapal auth failed — check PESAPAL_CONSUMER_KEY / PESAPAL_CONSUMER_SECRET and PESAPAL_BASE_URL');

            return self::FAILURE;
        }

        if (! ($report['storefront_https_ok'] ?? false)) {
            $this->newLine();
            $this->warn('STOREFRONT_URL must be your live shop, e.g. https://web.alladinevents.com');
            $this->warn('Then run: php artisan config:clear');
        }

        $this->newLine();
        $this->info('Pesapal auth OK. If payments still fail, check laravel.log after SubmitOrderRequest.');

        return self::SUCCESS;
    }
}
