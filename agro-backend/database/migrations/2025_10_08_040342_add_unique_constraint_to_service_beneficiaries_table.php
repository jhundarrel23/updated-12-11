<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->unique(
                ['service_event_id', 'beneficiary_id', 'species'], 
                'service_ben_species_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->dropUnique('service_ben_species_unique');
        });
    }
};