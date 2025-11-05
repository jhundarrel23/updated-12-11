            <?php

            use Illuminate\Database\Migrations\Migration;
            use Illuminate\Database\Schema\Blueprint;
            use Illuminate\Support\Facades\Schema;

            return new class extends Migration
            {
            public function up()
        {
            Schema::create('inventories', function (Blueprint $table) {
                $table->id();
                $table->string('item_name', 255);
                $table->string('item_code', 100)->nullable()->unique();
                $table->string('unit_of_measure', 50);
                $table->string('item_type', 100)->nullable();
                $table->string('category', 100)->nullable();
                $table->boolean('is_trackable_stock')->default(true);
                $table->decimal('total_value', 14, 2)->nullable();
                $table->text('description')->nullable();
                $table->timestamps();
            });
        }

                public function down(): void
                {
                    Schema::dropIfExists('inventories');
                }
            };