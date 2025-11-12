<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('program_beneficiary_items', function (Blueprint $table) {
            $table->enum('status', [
                'pending',
                'out_for_delivery',
                'distributed',
                'unclaimed',
                'failed',
                'damaged',
                'replacement',
                'returned',
                'rescheduled',
                'pickup',
                'cancelled'
            ])->default('pending')->change();
        });
    }

    public function down(): void
    {
        Schema::table('program_beneficiary_items', function (Blueprint $table) {
            // revert to old list if needed
            $table->enum('status', [
                'pending',
                'out_for_delivery',
                'failed',
                'rescheduled',
                'distributed',
                'unclaimed',
                'returned',
                'pickup',
                'cancelled'
            ])->default('pending')->change();
        });
    }
};
