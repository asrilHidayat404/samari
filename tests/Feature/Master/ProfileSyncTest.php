<?php

use App\Enums\UserRole;
use App\Models\School;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->school = School::create([
        'nsm' => '111232730099',
        'name' => 'MI Sinkronisasi',
        'level' => 'MI',
        'phone' => '022-7209999',
        'address' => 'Jl. Cibiru',
    ]);
});

test('updating user via user management or profile settings syncs name and email to linked profile', function () {
    $superadmin = User::factory()->superadmin()->create();
    $teacherUser = User::factory()->teacher($this->school->id)->create([
        'name' => 'Guru Awal',
        'email' => 'guru.awal@example.test',
    ]);
    $teacher = Teacher::create([
        'school_id' => $this->school->id,
        'user_id' => $teacherUser->id,
        'name' => 'Guru Awal',
        'gender' => 'L',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812000111',
        'email' => 'guru.awal@example.test',
        'status' => 'Aktif',
    ]);

    $this->actingAs($superadmin);
    $this->put(route('master.users.update', $teacherUser), [
        'name' => 'Guru Baru',
        'email' => 'guru.baru@example.test',
        'role' => UserRole::TEACHER->value,
        'school_id' => $this->school->id,
        'teacher_id' => $teacher->id,
    ])->assertRedirect(route('master.users.index'));

    $teacher->refresh();
    expect($teacher->name)->toBe('Guru Baru')
        ->and($teacher->email)->toBe('guru.baru@example.test');

    // Update from own profile settings
    $this->actingAs($teacherUser->fresh());
    $this->patch(route('profile.update'), [
        'name' => 'Guru Profil',
        'email' => 'guru.profil@example.test',
    ])->assertRedirect(route('profile.edit'));

    $teacher->refresh();
    expect($teacher->name)->toBe('Guru Profil')
        ->and($teacher->email)->toBe('guru.profil@example.test');
});

test('updating linked teacher or student profile syncs name and unique email back to user', function () {
    $superadmin = User::factory()->superadmin()->create();
    $teacherUser = User::factory()->teacher($this->school->id)->create([
        'name' => 'Nama Lama',
        'email' => 'lama@example.test',
    ]);
    $teacher = Teacher::create([
        'school_id' => $this->school->id,
        'user_id' => $teacherUser->id,
        'name' => 'Nama Lama',
        'gender' => 'P',
        'subject_specialty' => 'Bahasa Arab',
        'employment_status' => 'GTY',
        'phone' => '0812000222',
        'email' => 'lama@example.test',
        'status' => 'Aktif',
    ]);

    $studentUser = User::factory()->student($this->school->id)->create([
        'name' => 'Murid Lama',
        'email' => 'murid.lama@example.test',
    ]);
    $student = Student::create([
        'school_id' => $this->school->id,
        'user_id' => $studentUser->id,
        'nis' => '20269901',
        'name' => 'Murid Lama',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);

    $this->actingAs($superadmin);

    $this->put(route('master.guru.update', $teacher), [
        'school_id' => $this->school->id,
        'name' => 'Nama Master Guru',
        'gender' => 'P',
        'subject_specialty' => 'Bahasa Arab',
        'employment_status' => 'GTY',
        'phone' => '0812000222',
        'email' => 'master.guru@example.test',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.guru.index'));

    $teacherUser->refresh();
    expect($teacherUser->name)->toBe('Nama Master Guru')
        ->and($teacherUser->email)->toBe('master.guru@example.test');

    $this->put(route('master.murid.update', $student), [
        'school_id' => $this->school->id,
        'nis' => '20269901',
        'name' => 'Murid Master Baru',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.murid.index'));

    $studentUser->refresh();
    expect($studentUser->name)->toBe('Murid Master Baru');
});
