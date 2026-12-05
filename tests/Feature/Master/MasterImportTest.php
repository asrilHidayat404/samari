<?php

use App\Jobs\ProcessMasterImportJob;
use App\Models\ImportLog;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Services\MasterImportService;
use App\Services\SpreadsheetHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);

    $this->mi = School::create([
        'nsm' => '111232730002',
        'name' => 'MI Raudhatul Ihsan',
        'level' => 'MI',
        'phone' => '022-7201101',
        'address' => 'Blok B',
        'status' => 'Aktif',
    ]);

    $this->kelasMi = SchoolClass::create([
        'school_id' => $this->mi->id,
        'code' => '4-A',
        'name' => '4 Al-Farabi',
        'grade_level' => '4',
        'academic_year' => '2026/2027',
        'capacity' => 30,
    ]);
});

test('authenticated user can download CSV and XLSX templates for teachers, staff, and students', function (string $type, string $expectedHeader) {
    $csvResponse = $this->get(route('master.import.template', ['type' => $type, 'format' => 'csv']));
    $csvResponse->assertOk();
    expect($csvResponse->streamedContent())->toContain($expectedHeader);

    $xlsxResponse = $this->get(route('master.import.template', ['type' => $type, 'format' => 'xlsx']));
    $xlsxResponse->assertOk();
    $binary = $xlsxResponse->streamedContent();
    expect(str_starts_with($binary, 'PK'))->toBeTrue();
})->with([
    ['teachers', 'bidang_studi'],
    ['staff_members', 'kode_staff'],
    ['students', 'kode_kelas'],
]);

test('import rejects non-csv and non-xlsx files such as txt', function () {
    Storage::fake('local');

    $txtFile = UploadedFile::fake()->createWithContent('notes.txt', 'hello world');

    $this->post(route('master.import.store'), [
        'type' => MasterImportService::TYPE_TEACHERS,
        'file' => $txtFile,
    ])->assertSessionHasErrors('file');
});

test('uploading CSV or XLSX queues ProcessMasterImportJob asynchronously', function () {
    Storage::fake('local');
    Queue::fake();

    $csv = "jenjang_madrasah,nip_nuptk,nama_lengkap,jenis_kelamin,bidang_studi,status_kepegawaian,no_hp,email,status\n"
        ."MI,199001012020011099,Ustadz Ahmad,L,Fiqih,GTY,0812-1111-0001,ahmad@raudhatulihsan.sch.id,Aktif\n";

    $file = UploadedFile::fake()->createWithContent('guru.csv', $csv);

    $this->post(route('master.import.store'), [
        'type' => MasterImportService::TYPE_TEACHERS,
        'file' => $file,
    ])->assertRedirect();

    $log = ImportLog::query()->firstOrFail();
    expect($log->status)->toBe('queued');
    expect($log->type)->toBe(MasterImportService::TYPE_TEACHERS);

    Queue::assertPushed(ProcessMasterImportJob::class, function (ProcessMasterImportJob $job) use ($log): bool {
        return $job->importLogId === $log->id;
    });
});

test('async import job processes XLSX and CSV files for teachers, staff, and students', function () {
    Storage::fake('local');

    // 1. Teachers from XLSX (including 1 invalid row)
    $spreadsheet = app(SpreadsheetHelper::class);
    $xlsxBinary = $spreadsheet->buildXlsxBinary(
        ['jenjang_madrasah', 'nip_nuptk', 'nama_lengkap', 'jenis_kelamin', 'bidang_studi', 'status_kepegawaian', 'no_hp', 'email', 'status'],
        [
            ['MI', '199101012020011001', 'Guru Excel Satu', 'L', 'Al-Quran', 'GTY', '0812000111', 'guru1@raudhatulihsan.sch.id', 'Aktif'],
            ['UNIT_SALAH', '199101012020011002', 'Guru Gagal', 'P', 'Fiqih', 'GTY', '0812000222', '', 'Aktif'],
        ],
    );

    $teacherFile = UploadedFile::fake()->createWithContent('teachers.xlsx', $xlsxBinary);
    $teacherLog = app(MasterImportService::class)->enqueue(MasterImportService::TYPE_TEACHERS, $teacherFile, $this->user->id);

    $teacherLog->refresh();
    expect($teacherLog->status)->toBe('completed_with_errors');
    expect($teacherLog->total_rows)->toBe(2);
    expect($teacherLog->success_rows)->toBe(1);
    expect($teacherLog->failed_rows)->toBe(1);
    expect($teacherLog->error_file_path)->not->toBeNull();
    expect(Teacher::query()->where('nip_nuptk', '199101012020011001')->exists())->toBeTrue();

    // Status JSON omits error messages list and exposes error file download URL
    $this->getJson(route('master.import.status', ['type' => MasterImportService::TYPE_TEACHERS]))
        ->assertOk()
        ->assertJsonPath('logs.0.failed_rows', 1)
        ->assertJsonMissingPath('logs.0.errors')
        ->assertJsonPath('logs.0.error_file_name', 'error_teachers.xlsx');

    // Download generated XLSX error file and verify columns + data + reason
    $errorResponse = $this->get(route('master.import.errors', ['importLog' => $teacherLog]));
    $errorResponse->assertOk();

    $tempErrorXlsx = tempnam(sys_get_temp_dir(), 'err_xlsx_');
    expect($tempErrorXlsx)->not->toBeFalse();
    file_put_contents($tempErrorXlsx, $errorResponse->streamedContent());
    $parsedErrorXlsx = $spreadsheet->parseXlsx($tempErrorXlsx, fn (string $h): string => strtolower(trim($h)));
    @unlink($tempErrorXlsx);

    expect($parsedErrorXlsx['headers'])->toBe([
        'jenjang_madrasah',
        'nip_nuptk',
        'nama_lengkap',
        'jenis_kelamin',
        'bidang_studi',
        'status_kepegawaian',
        'no_hp',
        'email',
        'status',
        'reason',
    ]);
    expect($parsedErrorXlsx['rows'])->toHaveCount(1);
    expect($parsedErrorXlsx['rows'][0]['data']['jenjang_madrasah'])->toBe('UNIT_SALAH');
    expect($parsedErrorXlsx['rows'][0]['data']['nama_lengkap'])->toBe('Guru Gagal');
    expect($parsedErrorXlsx['rows'][0]['data']['reason'])->toContain('Madrasah tidak ditemukan');

    // 2. Staff from CSV (semicolon delimiter, 1 valid + 1 invalid -> generates CSV error file)
    $staffCsv = "jenjang_madrasah;kode_staff;nama_lengkap;jenis_kelamin;jabatan;status_kepegawaian;no_hp;email;status\n"
        ."MI;STF-IMP-01;Staff Import Satu;P;Tata Usaha;GTY;0812000333;staff1@raudhatulihsan.sch.id;Aktif\n"
        ."MI;STF-IMP-01;Staff Duplikat;L;Operator;GTY;0812000444;staff2@raudhatulihsan.sch.id;Aktif\n";

    $staffFile = UploadedFile::fake()->createWithContent('staff.csv', $staffCsv);
    $staffLog = app(MasterImportService::class)->enqueue(MasterImportService::TYPE_STAFF, $staffFile, $this->user->id);

    $staffLog->refresh();
    expect($staffLog->status)->toBe('completed_with_errors');
    expect($staffLog->success_rows)->toBe(1);
    expect($staffLog->failed_rows)->toBe(1);
    expect($staffLog->error_file_path)->toEndWith('.csv');
    expect(StaffMember::query()->where('employee_code', 'STF-IMP-01')->exists())->toBeTrue();

    $staffErrorResponse = $this->get(route('master.import.errors', ['importLog' => $staffLog]));
    $staffErrorResponse->assertOk();
    $staffErrorCsv = $staffErrorResponse->streamedContent();
    expect($staffErrorCsv)->toContain('jenjang_madrasah,kode_staff,nama_lengkap,jenis_kelamin,jabatan,status_kepegawaian,no_hp,email,status,reason');
    expect($staffErrorCsv)->toContain('STF-IMP-01');
    expect($staffErrorCsv)->toContain('Staff Duplikat');

    // 3. Students from XLSX (all valid -> no error file)
    $studentXlsx = $spreadsheet->buildXlsxBinary(
        ['jenjang_madrasah', 'kode_kelas', 'nis', 'nisn', 'nik', 'nama_lengkap', 'jenis_kelamin', 'tempat_lahir', 'tanggal_lahir', 'tahun_masuk', 'alamat', 'status'],
        [
            ['MI', '4-A', '202699001', '0129990001', '', 'Murid Excel Satu', 'L', 'Bandung', '2016-01-10', '2026', 'Jl. Merdeka 1', 'Aktif'],
        ],
    );

    $studentFile = UploadedFile::fake()->createWithContent('students.xlsx', $studentXlsx);
    $studentLog = app(MasterImportService::class)->enqueue(MasterImportService::TYPE_STUDENTS, $studentFile, $this->user->id);

    $studentLog->refresh();
    expect($studentLog->status)->toBe('completed');
    expect($studentLog->success_rows)->toBe(1);
    expect($studentLog->error_file_path)->toBeNull();

    $this->get(route('master.import.errors', ['importLog' => $studentLog]))->assertNotFound();

    $importedStudent = Student::query()->where('nis', '202699001')->firstOrFail();
    expect($importedStudent->school_id)->toBe($this->mi->id);
    expect($importedStudent->school_class_id)->toBe($this->kelasMi->id);

    $this->getJson(route('master.import.status', ['type' => MasterImportService::TYPE_STUDENTS]))
        ->assertOk()
        ->assertJsonPath('logs.0.status', 'completed')
        ->assertJsonPath('logs.0.error_file_url', null);
});
