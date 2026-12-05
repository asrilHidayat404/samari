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
        Schema::create('admission_applicants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admission_period_id')->constrained('admission_periods')->cascadeOnDelete();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->string('registration_number', 40)->unique();
            $table->string('track', 50);
            $table->string('full_name');
            $table->string('gender', 1)->default('L');
            $table->string('nik', 32)->nullable();
            $table->string('nisn', 32)->nullable();
            $table->string('birth_place')->nullable();
            $table->date('birth_date')->nullable();
            $table->string('previous_school');
            $table->decimal('average_score', 5, 2)->nullable();
            $table->text('address')->nullable();
            $table->string('parent_name');
            $table->string('parent_phone', 32);
            $table->string('parent_occupation', 100)->nullable();
            $table->json('document_checklist')->nullable();
            $table->boolean('documents_complete')->default(false);
            $table->string('administration_status', 24)->default('Belum Lunas');
            $table->timestamp('administration_verified_at')->nullable();
            $table->text('administration_notes')->nullable();
            $table->string('selection_status', 32)->default('Menunggu Verifikasi');
            $table->foreignId('converted_student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->timestamp('converted_at')->nullable();
            $table->string('submitted_via', 16)->default('internal');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->softDeletes();
            $table->timestamps();

            $table->index(['school_id', 'selection_status'], 'idx_applicants_school_selection');
            $table->index(['admission_period_id', 'administration_status'], 'idx_applicants_period_admin');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('admission_applicants');
    }
};
