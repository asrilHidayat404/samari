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
        Schema::create('schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->foreignId('academic_year_id')->nullable()->constrained('academic_years')->nullOnDelete();
            $table->foreignId('school_class_id')->constrained('school_classes')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('teacher_id')->constrained('teachers')->cascadeOnDelete();
            $table->string('day_of_week', 16);
            $table->string('period_label', 20);
            $table->time('start_time');
            $table->time('end_time');
            $table->string('room_name', 64)->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['school_id', 'day_of_week'], 'idx_schedules_school_day');
            $table->index(['school_class_id', 'day_of_week'], 'idx_schedules_class_day');
            $table->index(['teacher_id', 'day_of_week'], 'idx_schedules_teacher_day');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('schedules');
    }
};
