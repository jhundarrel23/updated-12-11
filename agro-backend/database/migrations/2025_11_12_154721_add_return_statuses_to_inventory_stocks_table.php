<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Add new enum values to movement_status
        DB::statement("ALTER TABLE inventory_stocks 
            MODIFY COLUMN movement_status ENUM(
                'allocated',
                'packed',
                'out_for_delivery',
                'delivered',
                'returned',
                'damaged',
                'expired',
                'cancelled',
                'returning_to_stock_room',
                'stock_room_verified'
            ) DEFAULT NULL");
    }

    public function down(): void
    {
        // Revert to original enum values
        DB::statement("ALTER TABLE inventory_stocks 
            MODIFY COLUMN movement_status ENUM(
                'allocated',
                'packed',
                'out_for_delivery',
                'delivered',
                'returned',
                'damaged',
                'expired',
                'cancelled'
            ) DEFAULT NULL");
    }
};