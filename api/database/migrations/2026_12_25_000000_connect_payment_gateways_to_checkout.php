<?php

use App\Support\CheckoutGateways;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The gateway list now controls checkout, so list every connected method and switch off entries that cannot take payments. */
    public function up(): void
    {
        Schema::table('payment_gateways', function (Blueprint $table) {
            /** Shown to customers who pay by hand, e.g. bank details. */
            $table->text('instructions')->nullable()->after('description');
            /** Provider keys, encrypted by the app. */
            $table->text('credentials')->nullable()->after('instructions');
        });

        // Added switched off: AzamPay and PayPal need keys, bank transfer needs bank details.
        foreach ([
            ['azampay', 'Card or mobile money (AzamPay)', 'Pay with M-Pesa, Mixx by Yas, Airtel Money, HaloPesa or bank via AzamPay.', 5],
            ['paypal', 'PayPal', 'Pay with your PayPal account or card. Charged in US dollars.', 10],
            [CheckoutGateways::MANUAL, 'Bank transfer', 'Place your order, then send the payment to our bank account.', 50],
        ] as [$code, $name, $description, $sort]) {
            DB::table('payment_gateways')->insertOrIgnore([
                'provider_code' => $code,
                'display_name' => $name,
                'description' => $description,
                'mode' => 'live',
                'currency_code' => 'TZS',
                'is_active' => false,
                'capture_immediately' => false,
                'sort_order' => $sort,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        foreach (DB::table('payment_gateways')->where('is_active', true)->get(['id', 'provider_code']) as $g) {
            if (! CheckoutGateways::isIntegrated($g->provider_code)) {
                DB::table('payment_gateways')->where('id', $g->id)->update(['is_active' => false, 'updated_at' => now()]);
            }
        }
    }

    /** Rows stay in place: an admin may have edited them since. */
    public function down(): void
    {
        Schema::table('payment_gateways', fn (Blueprint $table) => $table->dropColumn(['instructions', 'credentials']));
    }
};
