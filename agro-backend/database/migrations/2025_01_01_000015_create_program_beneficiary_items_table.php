<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('program_beneficiary_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('program_beneficiary_id')
                ->constrained('program_beneficiaries')
                ->onDelete('cascade');

            // 🔹 Removed inventory_batch_id (now handled by program_item_batches)
            $table->foreignId('inventory_id')
                ->nullable()
                ->constrained('inventories')
                ->onDelete('set null');

            $table->string('item_name', 255)->nullable();
            $table->enum('assistance_type', ['aid', 'cash', 'gasoline', 'voucher']);
            $table->decimal('quantity', 10, 2);
            $table->string('unit', 50);
            $table->decimal('unit_value', 10, 2)->nullable();
            $table->decimal('total_value', 10, 2)->nullable();

            $table->enum('status', [
                'pending',
                'out_for_delivery',
                'failed',
                'rescheduled',
                'distributed',
                'unclaimed',
                'returned',
                'pickup',
                'cancelled'
            ])->default('pending');

            $table->integer('attempt_count')->default(0);
            $table->dateTime('last_attempt_at')->nullable();
            $table->dateTime('rescheduled_at')->nullable();
            $table->dateTime('distributed_at')->nullable();

            $table->foreignId('distributed_by')
                ->nullable()
                ->constrained('users')
                ->onDelete('set null');

            $table->text('remarks')->nullable();
            $table->string('photo_proof', 255)->nullable();
            $table->string('signature', 255)->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('program_beneficiary_items');
    }
};
