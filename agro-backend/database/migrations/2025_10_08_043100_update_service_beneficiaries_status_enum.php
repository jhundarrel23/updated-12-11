<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Step 1: Change to VARCHAR temporarily
        DB::statement("ALTER TABLE service_beneficiaries 
            CHANGE status status VARCHAR(50) DEFAULT 'pending'");
        
        // Step 2: Update any 'provided' to 'pending' first
        DB::statement("UPDATE service_beneficiaries 
            SET status = 'pending' 
            WHERE status = 'provided'");
        
        // Step 3: Convert to new enum
        DB::statement("ALTER TABLE service_beneficiaries 
            CHANGE status status 
            ENUM('pending', 'provided', 'cancelled') 
            DEFAULT 'pending'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE service_beneficiaries 
            CHANGE status status VARCHAR(50) DEFAULT 'provided'");
        
        DB::statement("UPDATE service_beneficiaries 
            SET status = 'provided' 
            WHERE status IN ('pending', 'completed')");
        
        DB::statement("ALTER TABLE service_beneficiaries 
            CHANGE status status 
            ENUM('provided', 'cancelled') 
            DEFAULT 'provided'");
    }
};