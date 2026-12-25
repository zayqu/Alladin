<?php

use App\Services\ExchangeRates;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('rates:refresh {--force}', function () {
    $this->info('Rates: '.json_encode(app(ExchangeRates::class)->refresh((bool) $this->option('force'))));
})->purpose('Read today\'s exchange rates');

Artisan::command('currencies:add-world', function () {
    $this->info('Added '.app(ExchangeRates::class)->addWorldCurrencies().' currencies');
})->purpose('Add the currency of every delivery country');
