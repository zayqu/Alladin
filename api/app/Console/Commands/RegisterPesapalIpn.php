<?php

namespace App\Console\Commands;

use App\Services\PesapalGateway;
use Illuminate\Console\Command;

class RegisterPesapalIpn extends Command
{
    protected $signature = 'pesapal:register-ipn {--type=GET : GET or POST notification type}';

    protected $description = 'Register the Pesapal IPN URL and print the notification ID for .env';

    public function handle(PesapalGateway $pesapal): int
    {
        if (! $pesapal->isConfigured()) {
            $this->error('Set PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET in .env first.');

            return self::FAILURE;
        }

        $type = strtoupper((string) $this->option('type'));
        if (! in_array($type, ['GET', 'POST'], true)) {
            $this->error('Notification type must be GET or POST.');

            return self::FAILURE;
        }

        $this->info('Registering IPN URL: '.$pesapal->ipnUrl());

        try {
            $result = $pesapal->registerIpn($type);
        } catch (\Throwable $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->newLine();
        $this->line('Add this to api/.env:');
        $this->info('PESAPAL_IPN_ID='.$result['ipn_id']);
        $this->newLine();
        $this->line('Registered URL: '.$result['url']);

        return self::SUCCESS;
    }
}
