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
        Schema::create('schools', function (Blueprint $table) {
            $table->id();
            $table->string('nsm', 32)->unique();
            $table->string('npsn', 32)->nullable();
            $table->string('name');
            $table->string('level', 20);
            $table->string('headmaster_name')->nullable();
            $table->string('phone', 30);
            $table->string('email')->nullable();
            $table->text('address');
            $table->string('status', 20)->default('Aktif');
            $table->softDeletes();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('schools');
    }
};
