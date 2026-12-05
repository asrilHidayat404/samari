<?php

use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\SchoolCoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('raudhatul ihsan seeder creates RA, MI, MTs, and MA units', function () {
    $this->seed(SchoolCoreSeeder::class);

    $levels = School::query()->orderBy('id')->pluck('level')->all();
    expect($levels)->toBe(['RA', 'MI', 'MTs', 'MA']);
    expect(School::query()->where('name', 'like', '%Raudhatul Ihsan%')->count())->toBe(4);
});

test('school and class can be created with nullable headmaster and homeroom teacher', function () {
    $this->post(route('master.madrasah.store'), [
        'nsm' => '121232730099',
        'npsn' => '20299999',
        'name' => 'MTs Raudhatul Ihsan Baru',
        'level' => 'MTs',
        'phone' => '022-7001122',
        'email' => 'info@raudhatulihsan.sch.id',
        'address' => 'Jl. Cibiru No. 1',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.madrasah.index'));

    $school = School::query()->where('nsm', '121232730099')->firstOrFail();
    expect($school->headmaster_teacher_id)->toBeNull();

    $this->post(route('master.kelas.store'), [
        'school_id' => $school->id,
        'code' => 'VII-B',
        'name' => 'VII-B Al-Ghazali',
        'grade_level' => '7',
        'academic_year' => '2026/2027',
        'capacity' => 32,
    ])->assertRedirect(route('master.kelas.index'));

    $schoolClass = SchoolClass::query()->where('code', 'VII-B')->firstOrFail();
    expect($schoolClass->teacher_id)->toBeNull();

    $this->put(route('master.madrasah.update', $school), [
        'nsm' => '121232730099',
        'npsn' => '20299999',
        'name' => 'MTs Raudhatul Ihsan Updated',
        'level' => 'MTs',
        'phone' => '022-7001122',
        'email' => 'info@raudhatulihsan.sch.id',
        'address' => 'Jl. Cibiru No. 1',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.madrasah.index'));

    expect($school->fresh()->name)->toBe('MTs Raudhatul Ihsan Updated');

    $this->delete(route('master.madrasah.destroy', $school))
        ->assertRedirect(route('master.madrasah.index'));

    expect(School::query()->find($school->id))->toBeNull();
});

test('headmaster can also be assigned as homeroom teacher while preventing duplicate same-role assignments', function () {
    $mi = School::create([
        'nsm' => '111232730011',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-111',
        'address' => 'Blok B',
        'status' => 'Aktif',
    ]);
    $mts = School::create([
        'nsm' => '121232730012',
        'name' => 'MTs Raudhatul Ihsan',
        'level' => 'MTs',
        'phone' => '022-222',
        'address' => 'Blok C',
        'status' => 'Aktif',
    ]);

    $teacherA = Teacher::create([
        'school_id' => $mi->id,
        'name' => 'Ustadz Ahmad',
        'gender' => 'L',
        'subject_specialty' => 'PAI',
        'employment_status' => 'GTY',
        'phone' => '0812-111',
        'status' => 'Aktif',
    ]);
    $teacherB = Teacher::create([
        'school_id' => $mts->id,
        'name' => 'Ustadzah Budi',
        'gender' => 'P',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812-222',
        'status' => 'Aktif',
    ]);

    $mtsClass = SchoolClass::create([
        'school_id' => $mts->id,
        'code' => 'VII-A',
        'name' => 'VII-A Ibnu Sina',
        'grade_level' => '7',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);
    $miClass = SchoolClass::create([
        'school_id' => $mi->id,
        'code' => '4-A',
        'name' => '4 Al-Farabi',
        'grade_level' => '4',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);

    // Assign teacherA sebagai Kepala MI
    $this->patch(route('master.madrasah.assign-headmaster', $mi), [
        'teacher_id' => $teacherA->id,
    ])->assertRedirect(route('master.madrasah.index'));

    expect($mi->fresh()->headmaster_teacher_id)->toBe($teacherA->id);

    // Kepala MI BISA merangkap menjadi Wali Kelas
    $this->patch(route('master.kelas.assign-homeroom', $miClass), [
        'teacher_id' => $teacherA->id,
    ])->assertRedirect(route('master.kelas.index'));

    expect($miClass->fresh()->teacher_id)->toBe($teacherA->id);

    // teacherA TIDAK bisa menjabat Kepala di madrasah kedua (MTs)
    $this->patch(route('master.madrasah.assign-headmaster', $mts), [
        'teacher_id' => $teacherA->id,
    ])->assertSessionHasErrors('teacher_id');

    // teacherA TIDAK bisa menjabat Wali Kelas kedua di tahun ajaran yang sama (MTs VII-A)
    $this->patch(route('master.kelas.assign-homeroom', $mtsClass), [
        'teacher_id' => $teacherA->id,
    ])->assertSessionHasErrors('teacher_id');

    // teacherB jadi Wali Kelas VII-A terlebih dahulu -> juga BISA merangkap Kepala MTs
    $this->patch(route('master.kelas.assign-homeroom', $mtsClass), [
        'teacher_id' => $teacherB->id,
    ])->assertRedirect(route('master.kelas.index'));

    $this->patch(route('master.madrasah.assign-headmaster', $mts), [
        'teacher_id' => $teacherB->id,
    ])->assertRedirect(route('master.madrasah.index'));

    expect($mts->fresh()->headmaster_teacher_id)->toBe($teacherB->id);
    expect($mtsClass->fresh()->teacher_id)->toBe($teacherB->id);

    // Lepas jabatan Kepala MI dari teacherA -> jabatan Wali Kelas MI tetap melekat
    $this->patch(route('master.madrasah.assign-headmaster', $mi), [
        'teacher_id' => null,
    ])->assertRedirect(route('master.madrasah.index'));

    expect($mi->fresh()->headmaster_teacher_id)->toBeNull();
    expect($miClass->fresh()->teacher_id)->toBe($teacherA->id);
});

test('staff, teacher, school class, student, and student parent CRUD with relations works', function () {
    $school = School::create([
        'nsm' => '111232730088',
        'name' => 'MI Raudhatul Ihsan Test',
        'level' => 'MI',
        'phone' => '022-7112233',
        'address' => 'Jl. Raya Ujung Berung',
        'status' => 'Aktif',
    ]);

    $this->post(route('master.staff.store'), [
        'school_id' => $school->id,
        'employee_code' => 'STF-001',
        'name' => 'Andi Wijaya',
        'gender' => 'L',
        'role_title' => 'Operator EMIS',
        'employment_status' => 'GTY',
        'phone' => '0812-1111-2222',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.staff.index'));

    $staff = StaffMember::query()->where('employee_code', 'STF-001')->firstOrFail();
    expect($staff->school_id)->toBe($school->id);

    $this->post(route('master.guru.store'), [
        'school_id' => $school->id,
        'nip_nuptk' => '198801012015011001',
        'name' => 'Ustadz Hasan, S.Pd.I.',
        'gender' => 'L',
        'subject_specialty' => 'Bahasa Arab',
        'employment_status' => 'PPPK',
        'phone' => '0813-3333-4444',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.guru.index'));

    $teacher = Teacher::query()->where('nip_nuptk', '198801012015011001')->firstOrFail();

    $this->post(route('master.kelas.store'), [
        'school_id' => $school->id,
        'teacher_id' => $teacher->id,
        'code' => '5-A',
        'name' => '5 Ibnu Battuta',
        'grade_level' => '5',
        'academic_year' => '2026/2027',
        'capacity' => 28,
    ])->assertRedirect(route('master.kelas.index'));

    $schoolClass = SchoolClass::query()->where('code', '5-A')->firstOrFail();
    expect($schoolClass->teacher_id)->toBe($teacher->id);

    $this->post(route('master.wali-murid.store'), [
        'nik' => '3273011201850001',
        'name' => 'H. Mahmud',
        'gender' => 'L',
        'occupation' => 'Pedagang',
        'phone' => '0812-9999-8888',
        'address' => 'Jl. Cicaheum No. 10',
    ])->assertRedirect(route('master.wali-murid.index'));

    $parent = StudentParent::query()->where('nik', '3273011201850001')->firstOrFail();

    $this->post(route('master.murid.store'), [
        'school_id' => $school->id,
        'school_class_id' => $schoolClass->id,
        'nis' => '202605001',
        'nisn' => '0135550001',
        'name' => 'Zaid bin Mahmud',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
        'parent_links' => [
            [
                'student_parent_id' => $parent->id,
                'relationship' => 'Ayah',
                'is_primary' => true,
            ],
        ],
    ])->assertRedirect(route('master.murid.index'));

    $student = Student::query()->where('nis', '202605001')->firstOrFail();
    expect($student->school_class_id)->toBe($schoolClass->id);
    expect($student->studentParents()->count())->toBe(1);
    expect($parent->students()->count())->toBe(1);
});

test('assignable teachers endpoint filters teachers by selected school and omits heavy props on index pages', function () {
    $mi = School::create([
        'nsm' => '111232730021',
        'name' => 'MI Al-Ihsan',
        'level' => 'MI',
        'phone' => '022-111',
        'address' => 'Blok B',
        'status' => 'Aktif',
    ]);
    $mts = School::create([
        'nsm' => '121232730022',
        'name' => 'MTs Al-Ihsan',
        'level' => 'MTs',
        'phone' => '022-222',
        'address' => 'Blok C',
        'status' => 'Aktif',
    ]);

    Teacher::create([
        'school_id' => $mi->id,
        'name' => 'Guru Khusus MI',
        'gender' => 'L',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812-100',
        'status' => 'Aktif',
    ]);
    Teacher::create([
        'school_id' => $mts->id,
        'name' => 'Guru Khusus MTs',
        'gender' => 'P',
        'subject_specialty' => 'Bahasa Arab',
        'employment_status' => 'GTY',
        'phone' => '0812-200',
        'status' => 'Aktif',
    ]);

    $this->get(route('master.madrasah.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->missing('teachers'));

    $this->get(route('master.kelas.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->missing('teachers'));

    $this->getJson(route('master.guru.assignable', ['school_id' => $mi->id]))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonCount(1, 'teachers')
        ->assertJsonPath('teachers.0.name', 'Guru Khusus MI');

    $this->getJson(route('master.guru.assignable', ['school_id' => $mts->id, 'search' => 'Arab']))
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('teachers.0.name', 'Guru Khusus MTs');
});
