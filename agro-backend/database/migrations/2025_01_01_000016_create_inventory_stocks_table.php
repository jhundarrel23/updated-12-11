<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventory_stocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inventory_id')->constrained('inventories')->onDelete('cascade');
            $table->foreignId('inventory_batch_id')->nullable()->constrained('inventory_batches')->onDelete('cascade');
            $table->decimal('quantity', 12, 2);
            $table->enum('movement_type', ['stock_in', 'stock_out', 'distribution']);
            $table->enum('transaction_type', ['purchase', 'grant', 'return', 'distribution', 'damage', 'expired']);
            $table->decimal('unit_cost', 12, 2)->nullable();
            $table->decimal('total_value', 14, 2)->nullable();
            $table->string('reference_number', 255)->nullable();
            $table->string('source', 255)->nullable();
            $table->string('destination', 255)->nullable();
            $table->date('transaction_date');
            $table->date('expiry_date')->nullable();
            $table->text('remarks')->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected', 'completed'])->default('pending');
            $table->boolean('is_verified')->default(false);
            $table->foreignId('transacted_by')->constrained('users')->onDelete('cascade');
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->timestamps();

            // Indexes
            $table->index(['inventory_batch_id', 'movement_type']);
            $table->index('transaction_date');
            $table->index(['status', 'is_verified']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventory_stocks');
    }
};
