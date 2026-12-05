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
        Schema::create('student_parents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('nik', 32)->nullable()->unique();
            $table->string('name');
            $table->string('gender', 1)->default('L');
            $table->string('occupation')->nullable();
            $table->string('phone', 30);
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('student_parent_student', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_parent_id')->constrained('student_parents')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->string('relationship', 20)->default('Ayah');
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->unique(['student_parent_id', 'student_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_parent_student');
        Schema::dropIfExists('student_parents');
    }
};
