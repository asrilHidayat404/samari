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
        Schema::table('schools', function (Blueprint $table) {
            $table->foreignId('headmaster_teacher_id')
                ->nullable()
                ->unique()
                ->after('level')
                ->constrained('teachers')
                ->nullOnDelete();
            $table->dropColumn('headmaster_name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('schools', function (Blueprint $table) {
            $table->dropConstrainedForeignId('headmaster_teacher_id');
            $table->string('headmaster_name')->nullable()->after('level');
        });
    }
};
