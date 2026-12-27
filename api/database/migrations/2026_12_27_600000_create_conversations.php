<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Messages between a customer and the shop: one conversation for each order, and one for everything else. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->cascadeOnDelete();
            /** "general" or "order-12": with the customer it names one conversation, also when two messages come at once. */
            $table->string('topic', 32);
            $table->boolean('needs_answer')->default(false)->index();
            $table->unsignedBigInteger('customer_read_id')->default(0);
            $table->unsignedBigInteger('staff_read_id')->default(0);
            $table->timestamp('last_message_at')->nullable()->index();
            $table->timestamps();
            $table->unique(['user_id', 'topic']);
        });
        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('conversations')->cascadeOnDelete();
            $table->boolean('from_staff');
            $table->unsignedBigInteger('sender_id')->nullable();
            $table->text('body')->nullable();
            /** On the private disk, never with a public address. */
            $table->string('file_path')->nullable();
            $table->string('mime', 64)->nullable();
            $table->unsignedBigInteger('product_id')->nullable();
            /** Made by the sender's device, so trying again never writes the message twice. */
            $table->string('client_key', 64);
            $table->timestamps();
            $table->unique(['conversation_id', 'client_key']);
        });
        // Emails about a message that belongs to no order are written down in the same list.
        Schema::table('order_emails', fn (Blueprint $table) => $table->unsignedBigInteger('order_id')->nullable()->change());

        $this->menu();
    }

    /** Whoever may see the customers may read and answer their messages. A fresh install gets this from the seeder. */
    private function menu(): void
    {
        $menuId = DB::table('menus')->where('code', 'customers')->value('id');
        if (! $menuId) {
            return;
        }
        $stamps = ['created_at' => now(), 'updated_at' => now()];
        DB::table('submenus')->insertOrIgnore([
            'menu_id' => $menuId, 'code' => 'cus-messages', 'name' => 'Messages', 'icon' => 'ChatBubbleOvalLeftEllipsisIcon',
            'path' => '/customers/messages', 'sort_order' => 5, 'is_active' => true,
        ] + $stamps);
        $submenuId = DB::table('submenus')->where('code', 'cus-messages')->value('id');
        DB::table('user_rights')->insertOrIgnore(DB::table('user_rights as ur')
            ->join('submenus as s', 's.id', '=', 'ur.submenu_id')->join('actions as a', 'a.id', '=', 'ur.action_id')
            ->where('s.code', 'cus-list')->whereIn('a.code', ['view', 'edit'])
            ->get(['ur.user_id', 'ur.action_id'])
            ->map(fn ($right) => ['user_id' => $right->user_id, 'menu_id' => $menuId, 'submenu_id' => $submenuId, 'action_id' => $right->action_id] + $stamps)
            ->all());
    }

    public function down(): void
    {
        DB::table('submenus')->where('code', 'cus-messages')->delete();
        DB::table('order_emails')->whereNull('order_id')->delete();
        Schema::table('order_emails', fn (Blueprint $table) => $table->unsignedBigInteger('order_id')->nullable(false)->change());
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversations');
    }
};
