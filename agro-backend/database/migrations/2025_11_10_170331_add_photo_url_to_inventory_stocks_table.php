<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('inventory_stocks', function (Blueprint $table) {
            $table->string('photo_url')->nullable()->after('remarks');
        });
    }

    public function down()
    {
        Schema::table('inventory_stocks', function (Blueprint $table) {
            $table->dropColumn('photo_url');
        });
    }
};