<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inventory_stocks', function (Blueprint $table) {
 
            $table->foreignId('program_item_batch_id')
                ->nullable()
                ->after('inventory_batch_id')
                ->constrained('program_item_batches')
                ->onDelete('set null');


            $table->enum('movement_status', [
                'allocated',
                'packed',
                'out_for_delivery',
                'delivered',
                'returned',
                'damaged',
                'expired',
                'cancelled'
            ])->nullable()->after('status');


            $table->string('current_location', 255)->nullable()->after('movement_status');

     
            $table->dateTime('occurred_at')->nullable()->after('transaction_date');

            $table->foreignId('recorded_by')
                ->nullable()
                ->after('transacted_by')
                ->constrained('users')
                ->onDelete('set null');

            $table->text('note')->nullable()->after('remarks');
        });
    }

    public function down(): void
    {
        Schema::table('inventory_stocks', function (Blueprint $table) {
            $table->dropForeign(['program_item_batch_id']);
            $table->dropForeign(['recorded_by']);
            $table->dropColumn([
                'program_item_batch_id',
                'movement_status',
                'current_location',
                'occurred_at',
                'recorded_by',
                'note'
            ]);
        });
    }
};
