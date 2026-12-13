<?php

use App\Models\School;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('newly registered user can access dashboard without email verification', function () {
    Notification::fake();

    $response = $this->post(route('register.store'), [
        'name' => 'Admin Sekolah',
        'email' => 'admin@samari.sch.id',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
    Notification::assertNothingSent();

    $this->get(route('dashboard'))->assertOk();
});

test('authenticated users can visit school administration and master pages', function (string $routeName) {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route($routeName));
    $response->assertOk();
})->with([
    'dashboard',
    'administrasi.ppdb',
    'administrasi.persuratan',
    'administrasi.keuangan',
    'administrasi.presensi',
    'akademik.jadwal.index',
    'master.madrasah.index',
    'master.kelas.index',
    'master.staff.index',
    'master.guru.index',
    'master.murid.index',
    'master.wali-murid.index',
    'master.tahun-ajaran',
    'master.mata-pelajaran.index',
    'master.ruangan',
]);

test('dashboard provides both informative stats and matrix breakdown props', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    School::create([
        'nsm' => '111232730002',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7201101',
        'address' => 'Blok B',
        'status' => 'Aktif',
    ]);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('stats.schools_count')
            ->missing('schools')
            ->missing('recentStudents')
            ->missing('matrix')
            ->loadDeferredProps('dashboard', fn (Assert $deferred) => $deferred
                ->has('schools', 1)
                ->has('recentStudents')
                ->has('matrix.governance.schools_total')
                ->has('matrix.student_gender', 2)
                ->has('matrix.student_status', 4)
                ->has('matrix.employment_breakdown', 4)
                ->has('matrix.schedule_by_day', 6)
                ->has('matrix.applicant_monthly', 6)
                ->has('matrix.applicant_status', 5)
                ->has('matrix.ppdb_funnel', 4)
                ->has('matrix.sparklines.leadership', 6)));
});
