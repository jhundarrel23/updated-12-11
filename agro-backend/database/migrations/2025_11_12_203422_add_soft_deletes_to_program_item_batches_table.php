<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Adds soft delete functionality to program_item_batches table
     */
    public function up(): void
    {
        Schema::table('program_item_batches', function (Blueprint $table) {
            $table->softDeletes(); // Adds deleted_at TIMESTAMP NULL column
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('program_item_batches', function (Blueprint $table) {
            $table->dropSoftDeletes(); // Removes deleted_at column
        });
    }
};