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
        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->string('code', 32);
            $table->string('name');
            $table->string('category', 32)->default('Wajib');
            $table->string('grade_levels', 100);
            $table->unsignedTinyInteger('kkm')->default(75);
            $table->unsignedTinyInteger('hours_per_week')->default(2);
            $table->string('status', 20)->default('Aktif');
            $table->softDeletes();
            $table->timestamps();

            $table->unique(['school_id', 'code']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('subjects');
    }
};
