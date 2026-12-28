<?php

use App\Services\DatabaseBackup;
use App\Services\ExchangeRates;
use App\Support\ErrorAlert;
use App\Support\PanelRoles;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('rates:refresh {--force}', function () {
    $this->info('Rates: '.json_encode(app(ExchangeRates::class)->refresh((bool) $this->option('force'))));
})->purpose('Read today\'s exchange rates');

Artisan::command('currencies:add-world', function () {
    $this->info('Added '.app(ExchangeRates::class)->addWorldCurrencies().' currencies');
})->purpose('Add the currency of every delivery country');

// Every night, by the server's own clock (cron). Quiet until the owner has chosen a password in the admin.
Artisan::command('backup:make', function (DatabaseBackup $backup) {
    ErrorAlert::rememberAddresses();
    if (! DatabaseBackup::isSetUp()) {
        return $this->info('No backup password yet');
    }
    try {
        $this->info('Made '.$backup->make());
    } catch (Throwable $e) {
        Log::error('Backup failed: '.$e->getMessage());
        Mail::raw("Last night's backup of Alladin could not be made.\n\n".$e->getMessage()."\n\nOlder backups are still there: Admin > General Settings > Backup.", fn ($mail) => $mail->to(PanelRoles::administratorEmails())->subject('Alladin: the backup failed'));

        return 1;
    }
})->purpose('Make the nightly locked backup of the database');
