<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Photos and papers that show the goods were handed over: the cartons, the agent's receipt, the packing list. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('handover_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('file_path');
            $table->string('mime', 60);
            $table->string('note', 300)->nullable();
            $table->unsignedBigInteger('added_by')->nullable();
            $table->unsignedBigInteger('removed_by')->nullable();
            $table->timestamps();
            // Taken away from the page, never from the disk: it is evidence.
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('handover_files');
    }
};
