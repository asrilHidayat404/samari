<?php

use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->mi = School::create([
        'nsm' => '111232730051',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7205101',
        'address' => 'Blok B',
    ]);

    $this->mts = School::create([
        'nsm' => '121232730052',
        'name' => 'MTs Raudhatul Ihsan',
        'level' => 'MTs',
        'phone' => '022-7205102',
        'address' => 'Blok C',
    ]);
});

test('staff can manage subjects and class teacher assignments within own madrasah only', function () {
    $miStaff = User::factory()->staff($this->mi->id)->create();
    $miClass = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '1A',
        'name' => '1A',
        'grade_level' => '1',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);
    $miTeacher = Teacher::create([
        'school_id' => $this->mi->id,
        'name' => 'Bu Siti',
        'gender' => 'P',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812000511',
        'status' => 'Aktif',
    ]);

    $mtsSubject = Subject::create([
        'school_id' => $this->mts->id,
        'code' => 'MTK',
        'name' => 'Matematika MTs',
        'category' => 'Wajib',
        'grade_levels' => '7, 8, 9',
        'kkm' => 75,
        'hours_per_week' => 4,
        'status' => 'Aktif',
    ]);

    $this->actingAs($miStaff);

    $this->post(route('master.mata-pelajaran.store'), [
        'school_id' => $this->mi->id,
        'code' => 'MTK',
        'name' => 'Matematika MI',
        'category' => 'Wajib',
        'grade_levels' => '1, 2, 3',
        'kkm' => 75,
        'hours_per_week' => 4,
        'status' => 'Aktif',
    ])->assertRedirect(route('master.mata-pelajaran.index'));

    $miSubject = Subject::query()->where('school_id', $this->mi->id)->where('code', 'MTK')->firstOrFail();

    $this->put(route('master.mata-pelajaran.sync-classes', $miSubject), [
        'assignments' => [
            [
                'school_class_id' => $miClass->id,
                'teacher_id' => $miTeacher->id,
            ],
        ],
    ])->assertRedirect(route('master.mata-pelajaran.index'));

    $this->get(route('master.mata-pelajaran.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('master/subjects')
            ->has('subjects', 1)
            ->where('subjects.0.class_assignments.0.teacher_name', 'Bu Siti'));

    // Cannot create or edit subjects for another madrasah
    $this->post(route('master.mata-pelajaran.store'), [
        'school_id' => $this->mts->id,
        'code' => 'IPA',
        'name' => 'IPA Terpadu',
        'category' => 'Wajib',
        'grade_levels' => '7',
        'kkm' => 75,
        'hours_per_week' => 3,
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->put(route('master.mata-pelajaran.update', $mtsSubject), [
        'school_id' => $this->mts->id,
        'code' => 'MTK',
        'name' => 'Matematika MTs Diubah',
        'category' => 'Wajib',
        'grade_levels' => '7, 8, 9',
        'kkm' => 80,
        'hours_per_week' => 4,
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->delete(route('master.mata-pelajaran.destroy', $miSubject))
        ->assertRedirect(route('master.mata-pelajaran.index'));
    expect(Subject::query()->find($miSubject->id))->toBeNull()
        ->and(Subject::withTrashed()->find($miSubject->id))->not->toBeNull();
});

test('teacher can view subjects in own madrasah but cannot manipulate them', function () {
    $teacherUser = User::factory()->teacher($this->mi->id)->create();
    $subject = Subject::create([
        'school_id' => $this->mi->id,
        'code' => 'PAI',
        'name' => 'Akidah Akhlak',
        'category' => 'Keagamaan',
        'grade_levels' => '1 - 6',
        'kkm' => 78,
        'hours_per_week' => 2,
        'status' => 'Aktif',
    ]);

    $this->actingAs($teacherUser);
    $this->get(route('master.mata-pelajaran.index'))->assertOk();

    $this->post(route('master.mata-pelajaran.store'), [
        'school_id' => $this->mi->id,
        'code' => 'FIQ',
        'name' => 'Fiqih',
        'category' => 'Keagamaan',
        'grade_levels' => '1 - 6',
        'kkm' => 78,
        'hours_per_week' => 2,
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->put(route('master.mata-pelajaran.update', $subject), [
        'school_id' => $this->mi->id,
        'code' => 'PAI',
        'name' => 'Akidah Akhlak Ubah',
        'category' => 'Keagamaan',
        'grade_levels' => '1 - 6',
        'kkm' => 78,
        'hours_per_week' => 2,
        'status' => 'Aktif',
    ])->assertForbidden();

    $this->delete(route('master.mata-pelajaran.destroy', $subject))->assertForbidden();
});
