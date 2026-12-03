<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menus', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 191);
            $table->string('icon', 64)->nullable();
            /** Route path for leaf menus (e.g. /dashboard); null when menu only groups submenus. */
            $table->string('path', 191)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('submenus', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_id')->constrained('menus')->cascadeOnDelete();
            $table->string('code', 64)->unique();
            $table->string('name', 191);
            $table->string('icon', 64)->nullable();
            $table->string('path', 191);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('actions', function (Blueprint $table) {
            $table->id();
            $table->string('code', 32)->unique();
            $table->string('name', 64);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('user_rights', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('menu_id')->constrained('menus')->cascadeOnDelete();
            $table->foreignId('submenu_id')->nullable()->constrained('submenus')->cascadeOnDelete();
            $table->foreignId('action_id')->constrained('actions')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'menu_id', 'submenu_id', 'action_id'], 'user_rights_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_rights');
        Schema::dropIfExists('actions');
        Schema::dropIfExists('submenus');
        Schema::dropIfExists('menus');
    }
};
