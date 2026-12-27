<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** A customer asks for a price, Alladin answers with one or more quotes, and an accepted quote becomes an order. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quote_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('what', 200);
            $table->text('details')->nullable();
            $table->unsignedInteger('quantity');
            $table->string('unit', 24);
            $table->decimal('target_price', 18, 2)->nullable();
            $table->string('target_currency', 3)->nullable();
            $table->string('deliver_country', 128);
            $table->string('deliver_city', 128);
            $table->date('needed_by')->nullable();
            /** waiting (for a price from us), quoted, ordered, closed */
            $table->string('status', 16)->default('waiting')->index();
            $table->string('closed_reason', 300)->nullable();
            /** Since when the customer waits for us; not the same as the last change. */
            $table->timestamp('waiting_since')->nullable();
            /** Made by the customer's device, so trying again never sends the request twice. */
            $table->string('client_key', 64);
            $table->timestamps();
            $table->unique(['user_id', 'client_key']);
        });
        Schema::create('quote_request_photos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quote_request_id')->constrained('quote_requests')->cascadeOnDelete();
            /** On the private disk, never with a public address. */
            $table->string('path');
            $table->string('mime', 64);
        });
        Schema::create('quotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quote_request_id')->constrained('quote_requests')->cascadeOnDelete();
            /** The number stays when the price changes; the version goes up. */
            $table->unsignedInteger('number');
            $table->unsignedSmallInteger('version')->default(1);
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('title', 191);
            $table->string('description', 500)->nullable();
            $table->unsignedInteger('quantity');
            /** As the staff wrote it, and fixed in shillings at that moment. */
            $table->decimal('unit_price', 18, 2);
            $table->string('currency_code', 3);
            $table->decimal('unit_price_tzs', 18, 2);
            $table->unsignedSmallInteger('production_days')->nullable();
            $table->string('note', 500)->nullable();
            $table->string('photo_path')->nullable();
            $table->string('photo_mime', 64)->nullable();
            $table->date('valid_until');
            /** offered, accepted, declined, replaced, withdrawn; "expired" is worked out from the date */
            $table->string('status', 16)->default('offered');
            $table->boolean('changes_asked')->default(false);
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->unsignedBigInteger('created_by_user_id')->nullable();
            $table->timestamp('answered_at')->nullable();
            $table->timestamps();
            $table->unique(['number', 'version']);
        });
        Schema::table('conversations', fn (Blueprint $table) => $table->foreignId('quote_request_id')->nullable()->constrained('quote_requests')->cascadeOnDelete());
        // A quoted thing is often not a product of the shop.
        Schema::table('order_items', function (Blueprint $table) {
            $table->unsignedBigInteger('product_id')->nullable()->change();
            $table->unsignedBigInteger('quote_id')->nullable();
        });
        $this->menu();
    }

    /** Whoever answers the customers' messages may price their requests. A fresh install gets this from the seeder. */
    private function menu(): void
    {
        $menuId = DB::table('menus')->where('code', 'sourcing')->value('id');
        if (! $menuId) {
            return;
        }
        $stamps = ['created_at' => now(), 'updated_at' => now()];
        DB::table('submenus')->insertOrIgnore([
            'menu_id' => $menuId, 'code' => 'src-requests', 'name' => 'Price requests', 'icon' => 'ClipboardDocumentListIcon',
            'path' => '/sourcing/requests', 'sort_order' => 5, 'is_active' => true,
        ] + $stamps);
        $submenuId = DB::table('submenus')->where('code', 'src-requests')->value('id');
        DB::table('user_rights')->insertOrIgnore(DB::table('user_rights as ur')
            ->join('submenus as s', 's.id', '=', 'ur.submenu_id')->join('actions as a', 'a.id', '=', 'ur.action_id')
            ->where('s.code', 'cus-messages')->whereIn('a.code', ['view', 'edit'])
            ->get(['ur.user_id', 'ur.action_id'])
            ->map(fn ($right) => ['user_id' => $right->user_id, 'menu_id' => $menuId, 'submenu_id' => $submenuId, 'action_id' => $right->action_id] + $stamps)
            ->all());
    }

    public function down(): void
    {
        DB::table('submenus')->where('code', 'src-requests')->delete();
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('quote_id'));
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('quote_request_id');
        });
        Schema::dropIfExists('quotes');
        Schema::dropIfExists('quote_request_photos');
        Schema::dropIfExists('quote_requests');
    }
};
