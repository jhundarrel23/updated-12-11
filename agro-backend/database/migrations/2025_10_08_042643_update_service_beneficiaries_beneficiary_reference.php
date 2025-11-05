<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
    
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->dropForeign(['beneficiary_id']);
        });
        
 
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->unsignedBigInteger('beneficiary_id')->change();
            $table->index('beneficiary_id');
        });
    }

    public function down(): void {

        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->dropIndex(['beneficiary_id']);
        });
        Schema::table('service_beneficiaries', function (Blueprint $table) {
            $table->foreignId('beneficiary_id')->constrained('beneficiary_details')->cascadeOnDelete();
        });
    }
};