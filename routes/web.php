<?php

use App\Http\Controllers\Academic\ScheduleController;
use App\Http\Controllers\Administration\AdmissionApplicantController;
use App\Http\Controllers\Administration\AdmissionPeriodController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ImpersonationController;
use App\Http\Controllers\Master\AcademicYearController;
use App\Http\Controllers\Master\MasterExportController;
use App\Http\Controllers\Master\MasterImportController;
use App\Http\Controllers\Master\MasterOptionsController;
use App\Http\Controllers\Master\SchoolClassController;
use App\Http\Controllers\Master\SchoolController;
use App\Http\Controllers\Master\StaffMemberController;
use App\Http\Controllers\Master\StudentController;
use App\Http\Controllers\Master\StudentParentController;
use App\Http\Controllers\Master\SubjectController;
use App\Http\Controllers\Master\TeacherController;
use App\Http\Controllers\Master\UserRoleController;
use App\Http\Controllers\PublicAdmissionController;
use App\Http\Controllers\StudentPortalController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::get('ppdb', [PublicAdmissionController::class, 'index'])->name('ppdb.public.index');
Route::get('ppdb/schools', [PublicAdmissionController::class, 'schoolOptions'])->name('ppdb.public.schools');
Route::post('ppdb', [PublicAdmissionController::class, 'store'])->name('ppdb.public.store');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('master/options/schools', [MasterOptionsController::class, 'schools'])->name('master.options.schools');
    Route::get('master/options/classes', [MasterOptionsController::class, 'classes'])->name('master.options.classes');
    Route::get('master/options/teachers', [MasterOptionsController::class, 'teachers'])->name('master.options.teachers');
    Route::get('master/options/staff', [MasterOptionsController::class, 'staff'])->name('master.options.staff');
    Route::get('master/options/subjects', [MasterOptionsController::class, 'subjects'])->name('master.options.subjects');
    Route::get('master/options/students', [MasterOptionsController::class, 'students'])->name('master.options.students');
    Route::get('master/options/parents', [MasterOptionsController::class, 'parents'])->name('master.options.parents');
    Route::get('impersonate/users', [ImpersonationController::class, 'users'])->name('impersonate.users');
    Route::post('impersonate/leave', [ImpersonationController::class, 'leave'])->name('impersonate.leave');

    Route::prefix('portal')->name('portal.')->middleware('can:student_portal.view')->group(function () {
        Route::get('profil', [StudentPortalController::class, 'profile'])->name('profile');
        Route::get('kelas-madrasah', [StudentPortalController::class, 'classroom'])->name('classroom');
    });

    Route::prefix('administrasi')->name('administrasi.')->group(function () {
        Route::get('ppdb', [AdmissionApplicantController::class, 'index'])
            ->middleware('can:admissions.manage')
            ->name('ppdb');
        Route::post('ppdb/pendaftar', [AdmissionApplicantController::class, 'store'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.store');
        Route::put('ppdb/pendaftar/{applicant}', [AdmissionApplicantController::class, 'update'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.update');
        Route::patch('ppdb/pendaftar/{applicant}/verifikasi', [AdmissionApplicantController::class, 'verifyAdministration'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.verify');
        Route::post('ppdb/pendaftar/promosi-massal', [AdmissionApplicantController::class, 'promoteBulk'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.promote-bulk');
        Route::post('ppdb/pendaftar/{applicant}/promosi', [AdmissionApplicantController::class, 'promote'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.promote');
        Route::delete('ppdb/pendaftar/{applicant}', [AdmissionApplicantController::class, 'destroy'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.applicants.destroy');

        Route::post('ppdb/periode', [AdmissionPeriodController::class, 'store'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.periods.store');
        Route::put('ppdb/periode/{admissionPeriod}', [AdmissionPeriodController::class, 'update'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.periods.update');
        Route::patch('ppdb/periode/{admissionPeriod}/status', [AdmissionPeriodController::class, 'toggleStatus'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.periods.toggle-status');
        Route::delete('ppdb/periode/{admissionPeriod}', [AdmissionPeriodController::class, 'destroy'])
            ->middleware('can:admissions.manage')
            ->name('ppdb.periods.destroy');
        Route::inertia('persuratan', 'administration/letters')
            ->middleware('can:letters.manage')
            ->name('persuratan');
        Route::inertia('keuangan', 'administration/finance')
            ->middleware('can:finance.manage')
            ->name('keuangan');
        Route::inertia('presensi', 'administration/attendance')
            ->middleware('can:attendance.view')
            ->name('presensi');
    });

    Route::prefix('akademik')->name('akademik.')->group(function () {
        Route::resource('jadwal', ScheduleController::class)
            ->parameters(['jadwal' => 'schedule'])
            ->except(['create', 'show', 'edit']);
    });

    Route::prefix('master')->name('master.')->group(function () {
        Route::resource('madrasah', SchoolController::class)
            ->parameters(['madrasah' => 'school'])
            ->except(['create', 'show', 'edit']);
        Route::patch('madrasah/{school}/assign-headmaster', [SchoolController::class, 'assignHeadmaster'])
            ->name('madrasah.assign-headmaster');

        Route::resource('kelas', SchoolClassController::class)
            ->parameters(['kelas' => 'schoolClass'])
            ->except(['create', 'show', 'edit']);
        Route::patch('kelas/{schoolClass}/assign-homeroom', [SchoolClassController::class, 'assignHomeroomTeacher'])
            ->name('kelas.assign-homeroom');

        Route::resource('staff', StaffMemberController::class)
            ->parameters(['staff' => 'staffMember'])
            ->except(['create', 'show', 'edit']);

        Route::get('guru/assignable', [TeacherController::class, 'assignable'])
            ->name('guru.assignable');
        Route::resource('guru', TeacherController::class)
            ->parameters(['guru' => 'teacher'])
            ->except(['create', 'show', 'edit']);

        Route::resource('murid', StudentController::class)
            ->parameters(['murid' => 'student'])
            ->except(['create', 'show', 'edit']);

        Route::resource('wali-murid', StudentParentController::class)
            ->parameters(['wali-murid' => 'studentParent'])
            ->except(['create', 'show', 'edit']);

        Route::resource('users', UserRoleController::class)
            ->parameters(['users' => 'managedUser'])
            ->except(['create', 'show', 'edit'])
            ->middleware('can:users.manage');
        Route::post('users/{managedUser}/impersonate', [ImpersonationController::class, 'start'])
            ->name('users.impersonate');

        Route::get('import/{type}/template', [MasterImportController::class, 'template'])
            ->name('import.template');
        Route::post('import', [MasterImportController::class, 'store'])
            ->name('import.store');
        Route::get('import/{type}/status', [MasterImportController::class, 'status'])
            ->name('import.status');
        Route::get('import/logs/{importLog}/errors', [MasterImportController::class, 'downloadErrors'])
            ->name('import.errors');
        Route::get('import/logs/{importLog}/original', [MasterImportController::class, 'downloadOriginal'])
            ->name('import.original');
        Route::post('import/logs/{importLog}/cancel', [MasterImportController::class, 'cancel'])
            ->name('import.cancel');

        Route::post('export', [MasterExportController::class, 'store'])
            ->name('export.store');
        Route::get('export/{type}/status', [MasterExportController::class, 'status'])
            ->name('export.status');
        Route::get('export/logs/{exportLog}/download', [MasterExportController::class, 'download'])
            ->name('export.download');
        Route::post('export/logs/{exportLog}/cancel', [MasterExportController::class, 'cancel'])
            ->name('export.cancel');

        Route::get('tahun-ajaran', [AcademicYearController::class, 'index'])
            ->middleware('can:academic_years.manage')
            ->name('tahun-ajaran');
        Route::post('tahun-ajaran', [AcademicYearController::class, 'store'])
            ->middleware('can:academic_years.manage')
            ->name('tahun-ajaran.store');
        Route::put('tahun-ajaran/{academicYear}', [AcademicYearController::class, 'update'])
            ->middleware('can:academic_years.manage')
            ->name('tahun-ajaran.update');
        Route::patch('tahun-ajaran/{academicYear}/aktifkan', [AcademicYearController::class, 'activate'])
            ->middleware('can:academic_years.manage')
            ->name('tahun-ajaran.activate');
        Route::delete('tahun-ajaran/{academicYear}', [AcademicYearController::class, 'destroy'])
            ->middleware('can:academic_years.manage')
            ->name('tahun-ajaran.destroy');
        Route::resource('mata-pelajaran', SubjectController::class)
            ->parameters(['mata-pelajaran' => 'subject'])
            ->except(['create', 'show', 'edit']);
        Route::put('mata-pelajaran/{subject}/kelas', [SubjectController::class, 'syncClasses'])
            ->name('mata-pelajaran.sync-classes');
        Route::inertia('ruangan', 'master/rooms')
            ->middleware('can:rooms.manage')
            ->name('ruangan');
    });
});

require __DIR__.'/settings.php';
