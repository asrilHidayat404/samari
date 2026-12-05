<?php

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use App\Services\MasterImportService;
use App\Services\SpreadsheetHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->mi = School::create([
        'nsm' => '111232730002',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7201101',
        'address' => 'Blok B',
        'status' => 'Aktif',
    ]);

    $this->mts = School::create([
        'nsm' => '121232730003',
        'name' => 'MTs Raudhatul Ihsan',
        'level' => 'MTs',
        'phone' => '022-7201102',
        'address' => 'Blok C',
        'status' => 'Aktif',
    ]);

    $this->miClassA = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '4-A',
        'name' => '4 Al-Farabi',
        'grade_level' => '4',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);

    $this->miClassB = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '4-B',
        'name' => '4 Al-Khawarizmi',
        'grade_level' => '4',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);

    $this->mtsClass = SchoolClass::create([
        'school_id' => $this->mts->id,
        'code' => 'VII-A',
        'name' => 'VII Ibnu Sina',
        'grade_level' => '7',
        'academic_year' => '2026/2027',
        'capacity' => 32,
    ]);
});

test('headmaster can only manage own school, classes, teachers, students, subjects and cannot create/delete schools or access staff', function () {
    $headmaster = User::factory()->headmaster($this->mi->id)->create();
    $this->actingAs($headmaster);

    $miTeacher = Teacher::create([
        'school_id' => $this->mi->id,
        'name' => 'Guru MI',
        'gender' => 'L',
        'subject_specialty' => 'Fiqih',
        'employment_status' => 'GTY',
        'phone' => '0812-001',
        'status' => 'Aktif',
    ]);
    $mtsTeacher = Teacher::create([
        'school_id' => $this->mts->id,
        'name' => 'Guru MTs',
        'gender' => 'P',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812-002',
        'status' => 'Aktif',
    ]);

    // Sees only MI on /master/madrasah
    $this->get(route('master.madrasah.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('schools', 1)
            ->where('schools.0.id', $this->mi->id));

    // Can update own MI school, forbidden on MTs school, forbidden creating/deleting school
    $this->put(route('master.madrasah.update', $this->mi), [
        'nsm' => $this->mi->nsm,
        'name' => 'MI Raudhatul Ihsan Updated',
        'level' => 'MI',
        'phone' => '022-7201101',
        'address' => 'Blok B Baru',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.madrasah.index'));

    $this->put(route('master.madrasah.update', $this->mts), [
        'nsm' => $this->mts->nsm,
        'name' => 'MTs Hacked',
        'level' => 'MTs',
        'phone' => '022-7201102',
        'address' => 'Blok C',
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->post(route('master.madrasah.store'), [
        'nsm' => '999999999',
        'name' => 'New School',
        'level' => 'MA',
        'phone' => '022-999',
        'address' => 'Blok D',
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->delete(route('master.madrasah.destroy', $this->mi))->assertForbidden();

    // Can manage own school's classes/teachers/students and subjects; forbidden on other school or staff/users
    $this->get(route('master.mata-pelajaran.index'))->assertOk();
    $this->get(route('master.staff.index'))->assertForbidden();
    $this->get(route('master.users.index'))->assertForbidden();

    $this->put(route('master.guru.update', $mtsTeacher), [
        'school_id' => $this->mts->id,
        'name' => 'Nope',
        'gender' => 'P',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812-002',
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->patch(route('master.kelas.assign-homeroom', $this->miClassA), [
        'teacher_id' => $miTeacher->id,
    ])->assertRedirect(route('master.kelas.index'));

    $this->patch(route('master.kelas.assign-homeroom', $this->mtsClass), [
        'teacher_id' => $mtsTeacher->id,
    ])->assertForbidden();

    // Headmaster import rejects rows from other school while allowing own school
    Storage::fake('local');
    $xlsx = app(SpreadsheetHelper::class)->buildXlsxBinary(
        ['jenjang_madrasah', 'nip_nuptk', 'nama_lengkap', 'jenis_kelamin', 'bidang_studi', 'status_kepegawaian', 'no_hp', 'email', 'status'],
        [
            ['MI', '199701012026000001', 'Guru Import MI', 'L', 'Arab', 'GTY', '0812-111', '', 'Aktif'],
            ['MTs', '199701012026000002', 'Guru Import MTs', 'P', 'IPA', 'GTY', '0812-222', '', 'Aktif'],
        ],
    );

    $this->post(route('master.import.store'), [
        'type' => MasterImportService::TYPE_TEACHERS,
        'file' => UploadedFile::fake()->createWithContent('teachers.xlsx', $xlsx),
    ])->assertRedirect();

    expect(Teacher::query()->where('nip_nuptk', '199701012026000001')->exists())->toBeTrue();
    expect(Teacher::query()->where('nip_nuptk', '199701012026000002')->exists())->toBeFalse();

    // Staff import forbidden for headmaster
    $this->post(route('master.import.store'), [
        'type' => MasterImportService::TYPE_STAFF,
        'file' => UploadedFile::fake()->createWithContent('staff.xlsx', $xlsx),
    ])->assertForbidden();
});

test('teacher assigned as headmaster automatically receives headmaster role access', function () {
    $teacherUser = User::factory()->teacher($this->mi->id)->create();
    $teacher = Teacher::create([
        'school_id' => $this->mi->id,
        'user_id' => $teacherUser->id,
        'name' => 'Calon Kepala MI',
        'gender' => 'L',
        'subject_specialty' => 'PAI',
        'employment_status' => 'GTY',
        'phone' => '0812-555',
        'status' => 'Aktif',
    ]);

    $this->actingAs($teacherUser);
    $this->get(route('master.madrasah.index'))->assertForbidden();

    $this->mi->update(['headmaster_teacher_id' => $teacher->id]);
    $this->get(route('master.madrasah.index'))->assertOk();
});

test('teacher can view only assigned classes and students plus subjects, schedules, attendance, and cannot perform admin actions', function () {
    $teacherUser = User::factory()->teacher($this->mi->id)->create();
    $teacher = Teacher::create([
        'school_id' => $this->mi->id,
        'user_id' => $teacherUser->id,
        'name' => 'Ustadz Wali',
        'gender' => 'L',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812-333',
        'status' => 'Aktif',
    ]);
    $this->miClassA->update(['teacher_id' => $teacher->id]);

    $studentInA = Student::create([
        'school_id' => $this->mi->id,
        'school_class_id' => $this->miClassA->id,
        'nis' => '202601',
        'name' => 'Murid Kelas A',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);
    Student::create([
        'school_id' => $this->mi->id,
        'school_class_id' => $this->miClassB->id,
        'nis' => '202602',
        'name' => 'Murid Kelas B',
        'gender' => 'P',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);

    $this->actingAs($teacherUser);

    // Sees only miClassA on /master/kelas
    $this->get(route('master.kelas.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('classes', 1)
            ->where('classes.0.id', $this->miClassA->id));

    // Sees only studentInA on /master/murid
    $this->get(route('master.murid.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('students', 1)
            ->where('students.0.id', $studentInA->id));

    // Can access teaching pages
    $this->get(route('master.mata-pelajaran.index'))->assertOk();
    $this->get(route('akademik.jadwal.index'))->assertOk();
    $this->get(route('administrasi.presensi'))->assertOk();

    // Forbidden from administrative / CRUD mutations
    $this->get(route('master.madrasah.index'))->assertForbidden();
    $this->get(route('master.guru.index'))->assertForbidden();
    $this->get(route('master.staff.index'))->assertForbidden();
    $this->get(route('administrasi.keuangan'))->assertForbidden();
    $this->post(route('master.murid.store'), [
        'school_id' => $this->mi->id,
        'nis' => '202699',
        'name' => 'Hack',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ])->assertForbidden();
});

test('student has read-only access to own portal profile, classroom, and schedule only', function () {
    $studentUser = User::factory()->student($this->mi->id)->create();
    Student::create([
        'school_id' => $this->mi->id,
        'school_class_id' => $this->miClassA->id,
        'user_id' => $studentUser->id,
        'nis' => '202610',
        'name' => 'Murid Portal',
        'gender' => 'P',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);

    $this->actingAs($studentUser);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('studentOverview.linked', true)
            ->where('studentOverview.nis', '202610'));

    $this->get(route('portal.profile'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('portal/student-profile')
            ->where('student.nis', '202610'));

    $this->get(route('portal.classroom'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('portal/student-classroom')
            ->where('schoolClass.code', '4-A'));

    $this->get(route('akademik.jadwal.index'))->assertOk();

    // Forbidden from admin/teacher routes
    $this->get(route('master.madrasah.index'))->assertForbidden();
    $this->get(route('master.kelas.index'))->assertForbidden();
    $this->get(route('master.guru.index'))->assertForbidden();
    $this->get(route('master.murid.index'))->assertForbidden();
    $this->get(route('administrasi.presensi'))->assertForbidden();
    $this->get(route('master.users.index'))->assertForbidden();
});

test('superadmin can manage users, roles, school scope, and profile links', function () {
    $superadmin = User::factory()->superadmin()->create();
    $student = Student::create([
        'school_id' => $this->mi->id,
        'school_class_id' => $this->miClassA->id,
        'nis' => '202677',
        'name' => 'Ahmad Siswa',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);

    $this->actingAs($superadmin);

    $this->get(route('master.users.index'))->assertOk();

    $this->post(route('master.users.store'), [
        'name' => 'Akun Ahmad',
        'email' => 'ahmad.siswa@samari.sch.id',
        'role' => UserRole::STUDENT->value,
        'school_id' => $this->mi->id,
        'student_id' => $student->id,
        'password' => 'password123',
    ])->assertRedirect(route('master.users.index'));

    $createdUser = User::query()->where('email', 'ahmad.siswa@samari.sch.id')->firstOrFail();
    expect($createdUser->role)->toBe(UserRole::STUDENT);
    expect($student->fresh()->user_id)->toBe($createdUser->id);

    // Promote user to headmaster of MTs
    $this->put(route('master.users.update', $createdUser), [
        'name' => 'Akun Ahmad Updated',
        'email' => 'ahmad.siswa@samari.sch.id',
        'role' => UserRole::HEADMASTER->value,
        'school_id' => $this->mts->id,
    ])->assertRedirect(route('master.users.index'));

    expect($createdUser->fresh()->role)->toBe(UserRole::HEADMASTER);
    expect($createdUser->fresh()->school_id)->toBe($this->mts->id);
    expect($student->fresh()->user_id)->toBeNull();

    // Superadmin cannot self-demote
    $this->put(route('master.users.update', $superadmin), [
        'name' => $superadmin->name,
        'email' => $superadmin->email,
        'role' => UserRole::TEACHER->value,
    ])->assertSessionHasErrors('role');

    // Superadmin can delete other managed user
    $this->delete(route('master.users.destroy', $createdUser))
        ->assertRedirect(route('master.users.index'));
    expect(User::query()->find($createdUser->id))->toBeNull();

    // Verify staff member routes remain accessible to superadmin
    StaffMember::create([
        'school_id' => $this->mi->id,
        'employee_code' => 'STF-01',
        'name' => 'Staf Satu',
        'gender' => 'L',
        'role_title' => 'TU',
        'employment_status' => 'GTY',
        'phone' => '0812-000',
        'status' => 'Aktif',
    ]);
    $this->get(route('master.staff.index'))->assertOk();
});

test('impersonation follows a LIFO stack (superadmin -> staff -> teacher) and blocks teacher from login as', function () {
    $superadmin = User::factory()->superadmin()->create(['name' => 'Root Admin']);
    $staffUser = User::factory()->staff($this->mi->id)->create(['name' => 'Staff MI']);
    $teacherUser = User::factory()->teacher($this->mi->id)->create(['name' => 'Guru MI']);
    $otherSchoolStudent = User::factory()->student($this->mts->id)->create(['name' => 'Siswa MTs']);

    // Non-superadmin/non-staff cannot list or start impersonation
    $this->actingAs($teacherUser);
    $this->getJson(route('impersonate.users'))->assertForbidden();
    $this->post(route('master.users.impersonate', $otherSchoolStudent))->assertForbidden();

    // Superadmin -> Staff
    $this->actingAs($superadmin);
    $this->post(route('master.users.impersonate', $staffUser))
        ->assertRedirect(route('dashboard'));
    $this->assertAuthenticatedAs($staffUser);

    // Staff cannot impersonate Superadmin or other school user, but CAN impersonate Teacher in own school
    $this->post(route('master.users.impersonate', $superadmin))->assertForbidden();
    $this->post(route('master.users.impersonate', $otherSchoolStudent))->assertForbidden();
    $this->post(route('master.users.impersonate', $teacherUser))
        ->assertRedirect(route('dashboard'));
    $this->assertAuthenticatedAs($teacherUser);

    // Inside Teacher: cannot impersonate anyone, and auth.impersonating points to Staff (immediate previous)
    $this->getJson(route('impersonate.users'))->assertForbidden();
    $this->post(route('master.users.impersonate', $staffUser))->assertForbidden();
    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.impersonating.id', $staffUser->id)
            ->where('auth.impersonating.name', 'Staff MI'));

    // First leave: Teacher -> Staff (auth.impersonating now points to Superadmin)
    $this->post(route('impersonate.leave'))
        ->assertRedirect(route('dashboard'));
    $this->assertAuthenticatedAs($staffUser);
    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.impersonating.id', $superadmin->id)
            ->where('auth.impersonating.name', 'Root Admin'));

    // Second leave: Staff -> Superadmin (impersonating is now null)
    $this->post(route('impersonate.leave'))
        ->assertRedirect(route('master.users.index'));
    $this->assertAuthenticatedAs($superadmin);
    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.impersonating', null));
});

test('superadmin can create staff and student_parent accounts with linked profiles and proper scoping', function () {
    $superadmin = User::factory()->superadmin()->create();
    $staffProfile = StaffMember::create([
        'school_id' => $this->mi->id,
        'employee_code' => 'STF-10',
        'name' => 'Staff TU MI',
        'gender' => 'P',
        'role_title' => 'Tata Usaha',
        'employment_status' => 'GTY',
        'phone' => '0812-111',
        'status' => 'Aktif',
    ]);
    $parentProfile = StudentParent::create([
        'name' => 'Wali Murid Satu',
        'gender' => 'L',
        'phone' => '0813-222',
    ]);

    $this->actingAs($superadmin);

    $this->get(route('master.users.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('roles', 6)
            ->has('staffMembers', 1)
            ->has('studentParents', 1));

    $this->post(route('master.users.store'), [
        'name' => 'Akun Staff TU',
        'email' => 'staff-tu@example.test',
        'role' => UserRole::STAFF->value,
        'school_id' => $this->mi->id,
        'staff_member_id' => $staffProfile->id,
        'password' => 'Password123!',
    ])->assertRedirect(route('master.users.index'));

    $staffUser = User::query()->where('email', 'staff-tu@example.test')->firstOrFail();
    expect($staffProfile->fresh()?->user_id)->toBe($staffUser->id);

    $this->post(route('master.users.store'), [
        'name' => 'Akun Wali Murid',
        'email' => 'wali@example.test',
        'role' => UserRole::STUDENT_PARENT->value,
        'student_parent_id' => $parentProfile->id,
        'password' => 'Password123!',
    ])->assertRedirect(route('master.users.index'));

    $parentUser = User::query()->where('email', 'wali@example.test')->firstOrFail();
    expect($parentProfile->fresh()?->user_id)->toBe($parentUser->id);

    // Staff has unit-scoped child master data & administration access, but cannot manage Madrasah itself
    $this->actingAs($staffUser);
    $this->get(route('master.madrasah.index'))->assertForbidden();
    $this->get(route('master.kelas.index'))->assertOk();
    $this->get(route('master.guru.index'))->assertOk();
    $this->get(route('master.staff.index'))->assertOk();
    $this->get(route('master.murid.index'))->assertOk();
    $this->get(route('master.wali-murid.index'))->assertOk();
    $this->get(route('master.mata-pelajaran.index'))->assertOk();
    $this->get(route('master.ruangan'))->assertOk();
    $this->get(route('administrasi.persuratan'))->assertOk();
    $this->get(route('master.users.index'))->assertForbidden();
    $this->get(route('master.tahun-ajaran'))->assertForbidden();

    // Teacher has no manipulation access to master data and cannot login as student
    $teacherUser = User::factory()->teacher($this->mi->id)->create();
    $studentTarget = User::factory()->student($this->mi->id)->create();
    $this->actingAs($teacherUser);
    expect($teacherUser->can(Permission::SUBJECTS_MANAGE->value))->toBeFalse();
    $this->post(route('master.users.impersonate', $studentTarget))->assertForbidden();

    // Student parent only has read-only access to dashboard & schedules
    $this->actingAs($parentUser);
    $this->get(route('dashboard'))->assertOk();
    $this->get(route('akademik.jadwal.index'))->assertOk();
    $this->get(route('master.murid.index'))->assertForbidden();
    $this->get(route('master.users.index'))->assertForbidden();
});
