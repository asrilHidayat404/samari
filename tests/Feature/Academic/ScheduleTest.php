<?php

use App\Models\Schedule;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->mi = School::create([
        'nsm' => '111232730071',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7207101',
        'address' => 'Blok B',
    ]);

    $this->mts = School::create([
        'nsm' => '121232730072',
        'name' => 'MTs Raudhatul Ihsan',
        'level' => 'MTs',
        'phone' => '022-7207102',
        'address' => 'Blok C',
    ]);
});

test('staff can manage schedules in own madrasah with anti-conflict checks and school scoping', function () {
    $miStaff = User::factory()->staff($this->mi->id)->create();
    $classA = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '1A',
        'name' => '1A',
        'grade_level' => '1',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);
    $classB = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '1B',
        'name' => '1B',
        'grade_level' => '1',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);
    $subject = Subject::create([
        'school_id' => $this->mi->id,
        'code' => 'MTK',
        'name' => 'Matematika',
        'category' => 'Wajib',
        'grade_levels' => '1',
        'kkm' => 75,
        'hours_per_week' => 4,
        'status' => 'Aktif',
    ]);
    $teacher1 = Teacher::create([
        'school_id' => $this->mi->id,
        'name' => 'Pak Ahmad',
        'gender' => 'L',
        'subject_specialty' => 'Matematika',
        'employment_status' => 'GTY',
        'phone' => '0812000701',
        'status' => 'Aktif',
    ]);
    $teacher2 = Teacher::create([
        'school_id' => $this->mi->id,
        'name' => 'Bu Rina',
        'gender' => 'P',
        'subject_specialty' => 'Bahasa Indonesia',
        'employment_status' => 'GTY',
        'phone' => '0812000702',
        'status' => 'Aktif',
    ]);

    $this->actingAs($miStaff);

    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mi->id,
        'school_class_id' => $classA->id,
        'subject_id' => $subject->id,
        'teacher_id' => $teacher1->id,
        'day_of_week' => 'Senin',
        'period_label' => '1-2',
        'start_time' => '07:00',
        'end_time' => '08:30',
        'room_name' => 'R-101',
    ])->assertRedirect(route('akademik.jadwal.index'));

    // Overlapping time for same class is rejected
    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mi->id,
        'school_class_id' => $classA->id,
        'subject_id' => $subject->id,
        'teacher_id' => $teacher2->id,
        'day_of_week' => 'Senin',
        'period_label' => '2-3',
        'start_time' => '08:00',
        'end_time' => '09:00',
    ])->assertSessionHasErrors('start_time');

    // Overlapping time for same teacher in another class is rejected
    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mi->id,
        'school_class_id' => $classB->id,
        'subject_id' => $subject->id,
        'teacher_id' => $teacher1->id,
        'day_of_week' => 'Senin',
        'period_label' => '1-2',
        'start_time' => '07:30',
        'end_time' => '08:30',
    ])->assertSessionHasErrors('teacher_id');

    // Non-overlapping schedule in class B succeeds
    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mi->id,
        'school_class_id' => $classB->id,
        'subject_id' => $subject->id,
        'teacher_id' => $teacher1->id,
        'day_of_week' => 'Senin',
        'period_label' => '3-4',
        'start_time' => '08:30',
        'end_time' => '10:00',
    ])->assertRedirect(route('akademik.jadwal.index'));

    // Student only sees own class schedule and cannot mutate
    $studentUser = User::factory()->student($this->mi->id)->create();
    Student::create([
        'school_id' => $this->mi->id,
        'school_class_id' => $classA->id,
        'user_id' => $studentUser->id,
        'nis' => '20267701',
        'name' => 'Murid 1A',
        'gender' => 'L',
        'entry_year' => '2026',
        'status' => 'Aktif',
    ]);

    $this->actingAs($studentUser);
    $this->get(route('akademik.jadwal.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('academic/schedules')
            ->has('schedules', 1)
            ->where('schedules.0.class_name', '1A'));

    $scheduleA = Schedule::query()->where('school_class_id', $classA->id)->firstOrFail();
    $this->delete(route('akademik.jadwal.destroy', $scheduleA))->assertForbidden();

    // Teacher can view own schedules but cannot create/modify schedules
    $teacherUser = User::factory()->teacher($this->mi->id)->create();
    $teacher1->update(['user_id' => $teacherUser->id]);
    $this->actingAs($teacherUser);
    $this->get(route('akademik.jadwal.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('schedules', 2));
    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mi->id,
        'school_class_id' => $classA->id,
        'subject_id' => $subject->id,
        'teacher_id' => $teacher1->id,
        'day_of_week' => 'Selasa',
        'period_label' => '1-2',
        'start_time' => '07:00',
        'end_time' => '08:30',
    ])->assertForbidden();

    // Staff cannot manage schedules in another madrasah
    $mtsClass = SchoolClass::create([
        'school_id' => $this->mts->id,
        'code' => '7A',
        'name' => '7A',
        'grade_level' => '7',
        'academic_year' => '2026/2027',
        'capacity' => 32,
    ]);
    $mtsSubject = Subject::create([
        'school_id' => $this->mts->id,
        'code' => 'IPA',
        'name' => 'IPA',
        'category' => 'Wajib',
        'grade_levels' => '7',
        'kkm' => 75,
        'hours_per_week' => 3,
        'status' => 'Aktif',
    ]);
    $mtsTeacher = Teacher::create([
        'school_id' => $this->mts->id,
        'name' => 'Guru MTs',
        'gender' => 'L',
        'subject_specialty' => 'IPA',
        'employment_status' => 'GTY',
        'phone' => '0812000799',
        'status' => 'Aktif',
    ]);

    $this->actingAs($miStaff);
    $this->post(route('akademik.jadwal.store'), [
        'school_id' => $this->mts->id,
        'school_class_id' => $mtsClass->id,
        'subject_id' => $mtsSubject->id,
        'teacher_id' => $mtsTeacher->id,
        'day_of_week' => 'Senin',
        'period_label' => '1-2',
        'start_time' => '07:00',
        'end_time' => '08:30',
    ])->assertForbidden();
});
