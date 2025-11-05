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
        Schema::create('service_aggregates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_event_id')->constrained('service_events')->cascadeOnDelete();
            $table->foreignId('service_catalog_id')->constrained('service_catalogs')->cascadeOnDelete();
            
            // Owner Info (always walk-ins)
            $table->string('owner_name');
            $table->string('owner_contact');
            
            // Service Details
            $table->string('service_item')->nullable();
            $table->string('target_category');
            $table->string('target_breed')->nullable();
            $table->decimal('quantity', 10, 2);
            $table->string('unit');
            $table->decimal('age_months', 5, 2)->nullable();
            $table->string('sex')->nullable();
            $table->text('remarks')->nullable();
            $table->enum('status', ['pending', 'provided', 'cancelled', 'no_show'])->default('pending');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_aggregates');
    }
};