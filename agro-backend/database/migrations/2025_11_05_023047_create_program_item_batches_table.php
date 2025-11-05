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
        Schema::create('program_item_batches', function (Blueprint $table) {
            $table->id();

            // 🔗 Relationships
            $table->foreignId('program_beneficiary_item_id')
                ->constrained('program_beneficiary_items')
                ->onDelete('cascade');

            $table->foreignId('inventory_batch_id')
                ->constrained('inventory_batches')
                ->onDelete('cascade');

            // 🧮 Quantity taken from that batch
            $table->decimal('quantity', 10, 2)->default(0.00);

            $table->timestamps();

            // ✅ Prevent duplicate batch allocations for the same item
            $table->unique(
                ['program_beneficiary_item_id', 'inventory_batch_id'],
                'unique_item_batch'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('program_item_batches');
    }
};
