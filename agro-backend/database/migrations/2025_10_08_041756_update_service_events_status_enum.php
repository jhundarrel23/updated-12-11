<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void {
        // Update the enum to include 'pending' status
        DB::statement("ALTER TABLE service_events MODIFY COLUMN status ENUM('pending', 'scheduled', 'completed', 'cancelled') DEFAULT 'pending'");
    }

    public function down(): void {
        // Revert back to original enum
        DB::statement("ALTER TABLE service_events MODIFY COLUMN status ENUM('scheduled', 'completed', 'cancelled') DEFAULT 'scheduled'");
    }
};