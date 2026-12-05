<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        if (! User::query()->where('email', 'test@example.com')->exists()) {
            User::factory()->superadmin()->create([
                'name' => 'Admin SAMARI',
                'email' => 'test@example.com',
            ]);
        }

        $this->call([
            SchoolCoreSeeder::class,
            AdmissionTrialSeeder::class,
            AcademicRealSeeder::class,
        ]);

        $this->seedRoleAccounts();
    }

    private function seedRoleAccounts(): void
    {
        $mi = School::query()->where('level', 'MI')->first();
        if ($mi === null) {
            return;
        }

        $headmasterUser = User::query()->firstOrCreate(
            ['email' => 'kepala.mi@raudhatulihsan.sch.id'],
            [
                'name' => 'Kepala MI Raudhatul Ihsan',
                'role' => UserRole::HEADMASTER,
                'school_id' => $mi->id,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        if ($mi->headmaster_teacher_id !== null) {
            Teacher::query()
                ->whereKey($mi->headmaster_teacher_id)
                ->whereNull('user_id')
                ->update(['user_id' => $headmasterUser->id]);
        }

        $teacherUser = User::query()->firstOrCreate(
            ['email' => 'guru.mi@raudhatulihsan.sch.id'],
            [
                'name' => 'Guru Wali MI',
                'role' => UserRole::TEACHER,
                'school_id' => $mi->id,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        $homeroomTeacherId = $mi->classes()->whereNotNull('teacher_id')->value('teacher_id');
        if ($homeroomTeacherId !== null) {
            Teacher::query()
                ->whereKey((int) $homeroomTeacherId)
                ->whereNull('user_id')
                ->update(['user_id' => $teacherUser->id]);
        }

        $studentUser = User::query()->firstOrCreate(
            ['email' => 'murid.mi@raudhatulihsan.sch.id'],
            [
                'name' => 'Murid MI Raudhatul Ihsan',
                'role' => UserRole::STUDENT,
                'school_id' => $mi->id,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        Student::query()
            ->where('school_id', $mi->id)
            ->whereNull('user_id')
            ->oldest('id')
            ->limit(1)
            ->update(['user_id' => $studentUser->id]);

        $staffUser = User::query()->firstOrCreate(
            ['email' => 'staff.mi@raudhatulihsan.sch.id'],
            [
                'name' => 'Staff TU MI Raudhatul Ihsan',
                'role' => UserRole::STAFF,
                'school_id' => $mi->id,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        StaffMember::query()
            ->where('school_id', $mi->id)
            ->whereNull('user_id')
            ->oldest('id')
            ->limit(1)
            ->update(['user_id' => $staffUser->id]);

        $parentUser = User::query()->firstOrCreate(
            ['email' => 'wali.mi@raudhatulihsan.sch.id'],
            [
                'name' => 'Wali Murid MI Raudhatul Ihsan',
                'role' => UserRole::STUDENT_PARENT,
                'school_id' => null,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        );

        StudentParent::query()
            ->whereNull('user_id')
            ->whereHas('students', fn ($q) => $q->where('school_id', $mi->id))
            ->oldest('id')
            ->limit(1)
            ->update(['user_id' => $parentUser->id]);
    }
}
