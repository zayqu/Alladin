<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Companies that ship for Alladin. They sign in to their own pages, give prices for packed orders and report where the goods are. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shipping_agents', function (Blueprint $table) {
            $table->id();
            $table->string('name', 191);
            $table->string('contact_name', 191)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('city', 128)->nullable();
            $table->string('address', 500)->nullable();
            /** What customers read, when the agent agreed to be shown. */
            $table->string('about', 1000)->nullable();
            $table->string('countries', 500)->nullable();
            $table->boolean('is_public')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });
        Schema::table('users', fn (Blueprint $table) => $table->foreignId('shipping_agent_id')->nullable()->constrained('shipping_agents')->nullOnDelete());
        Schema::create('shipping_agent_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('shipping_agent_id')->constrained('shipping_agents')->cascadeOnDelete();
            /** asked, offered, refused, chosen, closed */
            $table->string('status', 16)->default('asked')->index();
            $table->unsignedInteger('cartons');
            $table->decimal('weight_kg', 10, 2);
            $table->decimal('volume_m3', 10, 3)->nullable();
            $table->string('question', 500)->nullable();
            /** What the agent wants from Alladin. The customer never sees it. */
            $table->decimal('amount', 18, 2)->nullable();
            $table->string('currency_code', 3)->nullable();
            $table->decimal('amount_tzs', 18, 2)->nullable();
            $table->string('travel_time', 60)->nullable();
            $table->string('answer', 500)->nullable();
            $table->date('valid_until')->nullable();
            $table->unsignedBigInteger('asked_by_user_id')->nullable();
            $table->timestamp('answered_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamps();
            $table->unique(['order_id', 'shipping_agent_id']);
        });
        DB::table('roles')->insertOrIgnore(['name' => 'agent', 'label' => 'Shipping agent', 'created_at' => now(), 'updated_at' => now()]);
        $this->menu();
    }

    /** Whoever handles shipping may handle the agents. A fresh install gets this from the seeder. */
    private function menu(): void
    {
        $menuId = DB::table('menus')->where('code', 'orders')->value('id');
        if (! $menuId) {
            return;
        }
        $stamps = ['created_at' => now(), 'updated_at' => now()];
        DB::table('submenus')->insertOrIgnore(['menu_id' => $menuId, 'code' => 'ord-agents', 'name' => 'Shipping agents', 'icon' => 'GlobeAltIcon', 'path' => '/orders/agents', 'sort_order' => 35, 'is_active' => true] + $stamps);
        $submenuId = DB::table('submenus')->where('code', 'ord-agents')->value('id');
        DB::table('user_rights')->insertOrIgnore(DB::table('user_rights as ur')
            ->join('submenus as s', 's.id', '=', 'ur.submenu_id')->join('actions as a', 'a.id', '=', 'ur.action_id')
            ->where('s.code', 'ord-shipping')->whereIn('a.code', ['view', 'edit'])->get(['ur.user_id', 'ur.action_id'])
            ->map(fn ($right) => ['user_id' => $right->user_id, 'menu_id' => $menuId, 'submenu_id' => $submenuId, 'action_id' => $right->action_id] + $stamps)->all());
    }

    public function down(): void
    {
        DB::table('submenus')->where('code', 'ord-agents')->delete();
        Schema::dropIfExists('shipping_agent_jobs');
        Schema::table('users', fn (Blueprint $table) => $table->dropConstrainedForeignId('shipping_agent_id'));
        Schema::dropIfExists('shipping_agents');
    }
};
