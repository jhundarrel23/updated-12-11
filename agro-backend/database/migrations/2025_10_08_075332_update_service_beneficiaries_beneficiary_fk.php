<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // The foreign key was already dropped in a previous migration
        // So we just need to add the new one
        
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->foreign('beneficiary_id')
                  ->references('id')
                  ->on('rsbsa_enrollments')
                  ->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->dropForeign(['beneficiary_id']);
        });
        
        // Optionally restore the old foreign key
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->foreign('beneficiary_id')
                  ->references('id')
                  ->on('beneficiary_details')
                  ->cascadeOnDelete();
        });
    }
};