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
        Schema::create('inventory_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inventory_id')->constrained('inventories')->onDelete('cascade');
            $table->foreignId('inventory_location_id')->constrained('inventory_locations')->onDelete('cascade');
            $table->string('batch_number', 100)->unique();
            $table->date('date_received');
            $table->date('expiry_date')->nullable();
            $table->string('source', 255)->nullable();
            $table->decimal('current_balance', 12, 2)->default(0);
            $table->decimal('unit_cost', 12, 2);
            $table->boolean('is_expired')->default(false);
            $table->text('remarks')->nullable();
            $table->timestamps();
            
            $table->index(['inventory_id', 'current_balance']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('inventory_batches');
    }
};
