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
        Schema::table('inventory_batches', function (Blueprint $table) {
            // ✅ Add created_by column (references users table)
            $table->unsignedBigInteger('created_by')->nullable()->after('id');

            // ✅ (Optional) Add foreign key constraint for data integrity
            $table->foreign('created_by')
                ->references('id')
                ->on('users')
                ->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('inventory_batches', function (Blueprint $table) {
            // ✅ Drop foreign key and column if rolled back
            $table->dropForeign(['created_by']);
            $table->dropColumn('created_by');
        });
    }
};
