<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up()
    {
        DB::statement("ALTER TABLE `inventory_stocks` 
            MODIFY COLUMN `movement_status` ENUM(
                'allocated',
                'out_for_delivery',
                'delivered',
                'returned',
                'unclaimed',
                'damaged',
                'expired',
                'cancelled',
                'returning_to_stock_room',
                'stock_room_verified'
            ) DEFAULT NULL");
    }

    public function down()
    {
        DB::statement("ALTER TABLE `inventory_stocks` 
            MODIFY COLUMN `movement_status` ENUM(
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
};