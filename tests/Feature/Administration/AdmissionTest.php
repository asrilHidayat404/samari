<?php

use App\Models\AcademicYear;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionPeriod;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\User;
use Database\Seeders\AdmissionTrialSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->mi = School::create([
        'nsm' => '111232730011',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7201101',
        'address' => 'Blok B',
    ]);

    $this->mts = School::create([
        'nsm' => '121232730012',
        'name' => 'MTs Raudhatul Ihsan',
        'level' => 'MTs',
        'phone' => '022-7201102',
        'address' => 'Blok C',
    ]);
});

test('superadmin can manage academic years and centralized admission periods', function () {
    $superadmin = User::factory()->superadmin()->create();
    $staff = User::factory()->staff($this->mi->id)->create();

    $this->actingAs($superadmin);

    $this->post(route('master.tahun-ajaran.store'), [
        'code' => 'TA-2026-1',
        'name' => '2026/2027',
        'semester' => 'Ganjil',
        'start_date' => '2026-07-13',
        'end_date' => '2026-12-18',
        'curriculum' => 'Kurikulum Merdeka',
        'status' => 'Aktif',
    ])->assertRedirect(route('master.tahun-ajaran'));

    $year = AcademicYear::query()->where('code', 'TA-2026-1')->firstOrFail();

    $this->post(route('administrasi.ppdb.periods.store'), [
        'academic_year_id' => $year->id,
        'code' => 'PPDB-2026-G1',
        'name' => 'Gelombang 1 PPDB 2026/2027',
        'start_date' => '2026-05-01',
        'end_date' => '2026-06-30',
        'quota' => 100,
        'tracks' => ['Zonasi', 'Prestasi'],
        'required_documents' => ['Kartu Keluarga', 'Akta Kelahiran'],
        'status' => 'Dibuka',
    ])->assertRedirect(route('administrasi.ppdb'));

    $period = AdmissionPeriod::query()->where('code', 'PPDB-2026-G1')->firstOrFail();
    expect($period->status)->toBe('Dibuka');

    // Non-superadmin cannot manage centralized periods
    $this->actingAs($staff);
    $this->post(route('administrasi.ppdb.periods.store'), [
        'academic_year_id' => $year->id,
        'code' => 'PPDB-2026-G2',
        'name' => 'Gelombang 2',
        'start_date' => '2026-07-01',
        'end_date' => '2026-07-15',
        'tracks' => ['Zonasi'],
        'required_documents' => ['Kartu Keluarga'],
        'status' => 'Draft',
    ])->assertForbidden();
});

test('public visitors can register online, check status, and are blocked when period is closed or full', function () {
    $year = AcademicYear::create([
        'code' => 'TA-2026-1',
        'name' => '2026/2027',
        'semester' => 'Ganjil',
        'start_date' => '2026-07-13',
        'end_date' => '2026-12-18',
        'curriculum' => 'Kurikulum Merdeka',
        'status' => 'Aktif',
    ]);

    $period = AdmissionPeriod::create([
        'academic_year_id' => $year->id,
        'code' => 'PPDB-2026-G1',
        'name' => 'Gelombang 1',
        'start_date' => '2026-05-01',
        'end_date' => '2026-06-30',
        'quota' => 1,
        'tracks' => ['Zonasi', 'Prestasi'],
        'required_documents' => ['Kartu Keluarga', 'Akta Kelahiran'],
        'status' => 'Dibuka',
    ]);

    $this->get(route('ppdb.public.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/ppdb')
            ->has('openPeriods', 1));

    $this->post(route('ppdb.public.store'), [
        'admission_period_id' => $period->id,
        'school_id' => $this->mi->id,
        'track' => 'Zonasi',
        'full_name' => 'Ahmad Fauzan',
        'gender' => 'L',
        'previous_school' => 'TK Al-Hikmah',
        'parent_name' => 'Budi Santoso',
        'parent_phone' => '081234567890',
    ])->assertRedirect(route('ppdb.public.index'))
        ->assertSessionHas('registration_receipt');

    $applicant = AdmissionApplicant::query()->firstOrFail();
    expect($applicant->submitted_via)->toBe('public')
        ->and($applicant->administration_status)->toBe('Belum Lunas')
        ->and($applicant->selection_status)->toBe('Menunggu Verifikasi');

    // Status lookup works with registration number + parent phone
    $this->get(route('ppdb.public.index', [
        'registration_number' => $applicant->registration_number,
        'parent_phone' => '081234567890',
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('lookupResult.full_name', 'Ahmad Fauzan')
            ->where('lookupResult.administration_status', 'Belum Lunas'));

    // Quota is 1, so second public registration is rejected
    $this->post(route('ppdb.public.store'), [
        'admission_period_id' => $period->id,
        'school_id' => $this->mi->id,
        'track' => 'Zonasi',
        'full_name' => 'Siti Aminah',
        'gender' => 'P',
        'previous_school' => 'TK Melati',
        'parent_name' => 'Hendra',
        'parent_phone' => '081299998888',
    ])->assertSessionHasErrors('admission_period_id');
});

test('unit staff can verify administration and promote accepted applicant to student with school scoping', function () {
    $year = AcademicYear::create([
        'code' => 'TA-2026-1',
        'name' => '2026/2027',
        'semester' => 'Ganjil',
        'start_date' => '2026-07-13',
        'end_date' => '2026-12-18',
        'curriculum' => 'Kurikulum Merdeka',
        'status' => 'Aktif',
    ]);

    $period = AdmissionPeriod::create([
        'academic_year_id' => $year->id,
        'code' => 'PPDB-2026-G1',
        'name' => 'Gelombang 1',
        'start_date' => '2026-05-01',
        'end_date' => '2026-06-30',
        'quota' => 50,
        'tracks' => ['Zonasi'],
        'required_documents' => ['Kartu Keluarga', 'Akta Kelahiran'],
        'status' => 'Dibuka',
    ]);

    $miClass = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '1A',
        'name' => '1A',
        'grade_level' => '1',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);

    $applicant = AdmissionApplicant::create([
        'admission_period_id' => $period->id,
        'school_id' => $this->mi->id,
        'registration_number' => 'PPDB-2026-0001',
        'track' => 'Zonasi',
        'full_name' => 'Zaki Pratama',
        'gender' => 'L',
        'previous_school' => 'RA An-Nur',
        'parent_name' => 'Slamet Riyadi',
        'parent_phone' => '081311112222',
        'document_checklist' => ['Kartu Keluarga' => false, 'Akta Kelahiran' => false],
        'documents_complete' => false,
        'administration_status' => 'Belum Lunas',
        'selection_status' => 'Menunggu Verifikasi',
        'submitted_via' => 'public',
    ]);

    $miStaff = User::factory()->staff($this->mi->id)->create();
    $mtsStaff = User::factory()->staff($this->mts->id)->create();

    // Staff of MTs cannot verify or promote MI's applicant
    $this->actingAs($mtsStaff);
    $this->patch(route('administrasi.ppdb.applicants.verify', $applicant), [
        'document_checklist' => ['Kartu Keluarga' => true, 'Akta Kelahiran' => true],
        'administration_status' => 'Lunas',
        'selection_status' => 'Diterima',
    ])->assertForbidden();

    // Staff of MI can verify documents, mark Lunas & Diterima, and promote to Student
    $this->actingAs($miStaff);
    $this->patch(route('administrasi.ppdb.applicants.verify', $applicant), [
        'document_checklist' => ['Kartu Keluarga' => true, 'Akta Kelahiran' => true],
        'administration_status' => 'Lunas',
        'administration_notes' => 'Berkas dan daftar ulang lengkap.',
        'selection_status' => 'Diterima',
    ])->assertRedirect(route('administrasi.ppdb'));

    $applicant->refresh();
    expect($applicant->documents_complete)->toBeTrue()
        ->and($applicant->administration_status)->toBe('Lunas')
        ->and($applicant->selection_status)->toBe('Diterima');

    $this->post(route('administrasi.ppdb.applicants.promote', $applicant), [
        'school_class_id' => $miClass->id,
    ])->assertRedirect(route('administrasi.ppdb'));

    $applicant->refresh();
    expect($applicant->converted_student_id)->not->toBeNull();

    $student = Student::query()->findOrFail($applicant->converted_student_id);
    expect($student->name)->toBe('Zaki Pratama')
        ->and($student->school_id)->toBe($this->mi->id)
        ->and($student->school_class_id)->toBe($miClass->id);

    $parent = StudentParent::query()->where('phone', '081311112222')->firstOrFail();
    expect($student->studentParents()->whereKey($parent->id)->exists())->toBeTrue();

    // Promoting a second time is rejected
    $this->post(route('administrasi.ppdb.applicants.promote', $applicant), [])
        ->assertSessionHasErrors('applicant');
});

test('trial seeder populates ppdb data and superadmin or staff can bulk promote checked applicants in one step', function () {
    $this->seed(AdmissionTrialSeeder::class);

    $readyApplicants = AdmissionApplicant::query()
        ->where('school_id', $this->mi->id)
        ->where('selection_status', 'Diterima')
        ->where('administration_status', 'Lunas')
        ->whereNull('converted_student_id')
        ->get();

    expect($readyApplicants)->toHaveCount(3);

    $miClass = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '1B',
        'name' => '1B',
        'grade_level' => '1',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);

    $miStaff = User::factory()->staff($this->mi->id)->create();
    $this->actingAs($miStaff);

    $this->post(route('administrasi.ppdb.applicants.promote-bulk'), [
        'applicant_ids' => $readyApplicants->pluck('id')->all(),
        'school_class_id' => $miClass->id,
    ])->assertRedirect(route('administrasi.ppdb'));

    foreach ($readyApplicants as $item) {
        $item->refresh();
        expect($item->converted_student_id)->not->toBeNull();
        expect(Student::query()->find($item->converted_student_id)?->school_class_id)->toBe($miClass->id);
    }

    expect(Student::query()->where('school_id', $this->mi->id)->count())->toBe(3);
});
