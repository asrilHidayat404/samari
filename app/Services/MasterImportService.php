<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Jobs\ProcessMasterImportJob;
use App\Models\ImportLog;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class MasterImportService
{
    public const TYPE_TEACHERS = 'teachers';

    public const TYPE_STAFF = 'staff_members';

    public const TYPE_STUDENTS = 'students';

    public function __construct(
        private readonly SpreadsheetHelper $spreadsheet,
        private readonly AuthorizationService $auth,
    ) {}

    /**
     * @return array<int, string>
     */
    public static function allowedTypes(): array
    {
        return [
            self::TYPE_TEACHERS,
            self::TYPE_STAFF,
            self::TYPE_STUDENTS,
        ];
    }

    /**
     * @return array{filename: string, headers: list<string>, sample_rows: list<list<string>>}
     */
    public function templateDefinition(string $type): array
    {
        return match ($type) {
            self::TYPE_TEACHERS => [
                'filename' => 'template_import_guru.csv',
                'headers' => [
                    'jenjang_madrasah',
                    'nip_nuptk',
                    'nama_lengkap',
                    'jenis_kelamin',
                    'bidang_studi',
                    'status_kepegawaian',
                    'no_hp',
                    'email',
                    'status',
                ],
                'sample_rows' => [
                    [
                        'MI',
                        '199001012020011001',
                        'Ustadz Ali Akbar, S.Pd.',
                        'L',
                        'Bahasa Arab',
                        'GTY',
                        '0812-3456-0011',
                        'ali.akbar@raudhatulihsan.sch.id',
                        'Aktif',
                    ],
                    [
                        'MTs',
                        '',
                        'Siti Fatimah, S.Pd.',
                        'P',
                        'IPA Terpadu',
                        'Honorer',
                        '0813-3456-0022',
                        'fatimah.ipa@raudhatulihsan.sch.id',
                        'Aktif',
                    ],
                ],
            ],
            self::TYPE_STAFF => [
                'filename' => 'template_import_staff.csv',
                'headers' => [
                    'jenjang_madrasah',
                    'kode_staff',
                    'nama_lengkap',
                    'jenis_kelamin',
                    'jabatan',
                    'status_kepegawaian',
                    'no_hp',
                    'email',
                    'status',
                ],
                'sample_rows' => [
                    [
                        'MI',
                        'STF-MI-002',
                        'Rizal Fauzi, S.E.',
                        'L',
                        'Staf Tata Usaha',
                        'GTY',
                        '0812-3456-0033',
                        'rizal.tu@raudhatulihsan.sch.id',
                        'Aktif',
                    ],
                    [
                        'MA',
                        'STF-MA-002',
                        'Dewi Kartika, A.Md.',
                        'P',
                        'Pustakawan',
                        'Honorer',
                        '0815-3456-0044',
                        'dewi.perpus@raudhatulihsan.sch.id',
                        'Aktif',
                    ],
                ],
            ],
            self::TYPE_STUDENTS => [
                'filename' => 'template_import_murid.csv',
                'headers' => [
                    'jenjang_madrasah',
                    'kode_kelas',
                    'nis',
                    'nisn',
                    'nik',
                    'nama_lengkap',
                    'jenis_kelamin',
                    'tempat_lahir',
                    'tanggal_lahir',
                    'tahun_masuk',
                    'alamat',
                    'status',
                ],
                'sample_rows' => [
                    [
                        'MI',
                        '4-A',
                        '202601099',
                        '0128459901',
                        '3273011205160099',
                        'Hafiz Ramadhan',
                        'L',
                        'Bandung',
                        '2016-05-12',
                        '2026',
                        'Jl. Antapani No. 10, Bandung',
                        'Aktif',
                    ],
                    [
                        'MTs',
                        'VII-A',
                        '202602099',
                        '0108459902',
                        '',
                        'Aulia Putri',
                        'P',
                        'Bandung',
                        '2014-08-18',
                        '2026',
                        'Jl. Cibiru No. 5, Bandung',
                        'Aktif',
                    ],
                ],
            ],
            default => throw new InvalidArgumentException("Unsupported import type: {$type}"),
        };
    }

    public function downloadTemplate(string $type, string $format = 'xlsx'): StreamedResponse
    {
        $definition = $this->templateDefinition($type);
        $baseName = pathinfo($definition['filename'], PATHINFO_FILENAME);

        if ($format === 'xlsx') {
            $binary = $this->spreadsheet->buildXlsxBinary(
                $definition['headers'],
                $definition['sample_rows'],
            );

            return response()->streamDownload(function () use ($binary): void {
                echo $binary;
            }, "{$baseName}.xlsx", [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);
        }

        return response()->streamDownload(function () use ($definition): void {
            $handle = fopen('php://output', 'wb');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM so Microsoft Excel detects UTF-8 encoding automatically
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, $definition['headers']);

            foreach ($definition['sample_rows'] as $row) {
                fputcsv($handle, $row);
            }

            fclose($handle);
        }, "{$baseName}.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function enqueue(string $type, UploadedFile $file, ?int $userId): ImportLog
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: 'csv');
        $storedPath = $file->storeAs('imports', Str::uuid()->toString().".{$extension}", 'local');
        if ($storedPath === false) {
            throw new InvalidArgumentException('Gagal menyimpan file import.');
        }

        $importLog = ImportLog::create([
            'user_id' => $userId,
            'type' => $type,
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $storedPath,
            'status' => 'queued',
        ]);

        ProcessMasterImportJob::dispatch($importLog->id);

        return $importLog;
    }

    /**
     * @return array<int, array{
     *     id: int,
     *     type: string,
     *     file_name: string,
     *     status: string,
     *     total_rows: int,
     *     success_rows: int,
     *     failed_rows: int,
     *     error_file_url: string|null,
     *     error_file_name: string|null,
     *     created_at: string,
     *     finished_at: string|null,
     * }>
     */
    public function recentLogs(string $type, ?User $user = null): array
    {
        $restrictToUser = $user !== null && $this->auth->effectiveRole($user) !== UserRole::SUPERADMIN;

        return ImportLog::query()
            ->where('type', $type)
            ->when($restrictToUser, fn ($q) => $q->where('user_id', $user->id))
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (ImportLog $log): array => $this->mapLog($log))
            ->values()
            ->all();
    }

    /**
     * @return array{
     *     data: array<int, array<string, mixed>>,
     *     pagination: array{current_page: int, last_page: int, per_page: int, total: int},
     * }
     */
    public function paginatedLogs(
        string $type,
        int $perPage,
        int $page,
        ?User $user = null,
        string $search = '',
        string $sort = 'created_at',
        string $direction = 'desc',
    ): array {
        $restrictToUser = $user !== null && $this->auth->effectiveRole($user) !== UserRole::SUPERADMIN;

        $sortable = ['file_name', 'status', 'total_rows', 'success_rows', 'failed_rows', 'created_at'];
        $sort = in_array($sort, $sortable, true) ? $sort : 'created_at';
        $direction = strtolower($direction) === 'asc' ? 'asc' : 'desc';
        $search = trim($search);

        $paginator = ImportLog::query()
            ->where('type', $type)
            ->when($restrictToUser, fn ($q) => $q->where('user_id', $user->id))
            ->when($search !== '', fn ($q) => $q->where('file_name', 'like', '%'.$search.'%'))
            ->orderBy($sort, $direction)
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', max(1, $page));

        return [
            'data' => collect($paginator->items())
                ->map(fn (ImportLog $log): array => $this->mapLog($log))
                ->values()
                ->all(),
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ];
    }

    /**
     * @return array{
     *     id: int,
     *     type: string,
     *     file_name: string,
     *     status: string,
     *     total_rows: int,
     *     success_rows: int,
     *     failed_rows: int,
     *     error_file_url: string|null,
     *     error_file_name: string|null,
     *     original_file_url: string|null,
     *     original_file_name: string|null,
     *     created_at: string,
     *     finished_at: string|null,
     * }
     */
    private function mapLog(ImportLog $log): array
    {
        $originalExists = $log->file_path !== null && Storage::disk('local')->exists($log->file_path);

        return [
            'id' => $log->id,
            'type' => $log->type,
            'file_name' => $log->file_name,
            'status' => $log->status,
            'total_rows' => $log->total_rows,
            'success_rows' => $log->success_rows,
            'failed_rows' => $log->failed_rows,
            'error_file_url' => $log->error_file_path !== null
                ? route('master.import.errors', ['importLog' => $log->id])
                : null,
            'error_file_name' => $log->error_file_path !== null
                ? $this->buildErrorDownloadFilename($log->file_name, $log->error_file_path)
                : null,
            'original_file_url' => $originalExists
                ? route('master.import.original', ['importLog' => $log->id])
                : null,
            'original_file_name' => $originalExists ? $log->file_name : null,
            'created_at' => $log->created_at?->format('d/m/Y H:i') ?? '-',
            'finished_at' => $log->finished_at?->format('d/m/Y H:i'),
        ];
    }

    /**
     * @return array{
     *     id: int,
     *     type: string,
     *     file_name: string,
     *     status: string,
     *     total_rows: int,
     *     success_rows: int,
     *     failed_rows: int,
     *     error_file_url: string|null,
     *     error_file_name: string|null,
     *     created_at: string,
     *     finished_at: string|null,
     * }
     */
    
    public function buildErrorDownloadFilename(string $originalFilename, string $storedErrorPath): string
    {
        $baseName = pathinfo($originalFilename, PATHINFO_FILENAME);
        $extension = pathinfo($storedErrorPath, PATHINFO_EXTENSION);

        return 'error_'.($baseName !== '' ? $baseName : 'import').'.'.($extension !== '' ? $extension : 'xlsx');
    }

    public function processLog(ImportLog $importLog): void
    {
        $importLog->update([
            'status' => 'processing',
            'started_at' => now(),
        ]);

        $fullPath = Storage::disk('local')->path($importLog->file_path);
        if (! is_file($fullPath)) {
            $importLog->update([
                'status' => 'failed',
                'errors' => [['row' => 0, 'message' => 'File import tidak ditemukan di storage.']],
                'finished_at' => now(),
            ]);

            return;
        }

        try {
            $extension = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION)) === 'xlsx' ? 'xlsx' : 'csv';
            $parsed = $extension === 'xlsx'
                ? $this->spreadsheet->parseXlsx(
                    $fullPath,
                    fn (string $header): string => $this->normalizeHeader($header),
                )
                : $this->parseCsvFile($fullPath);
            $expectedHeaders = $this->templateDefinition($importLog->type)['headers'];
            $missingHeaders = array_values(array_diff($expectedHeaders, $parsed['headers']));

            if ($missingHeaders !== []) {
                $importLog->update([
                    'status' => 'failed',
                    'errors' => [[
                        'row' => 1,
                        'message' => 'Header file tidak sesuai template. Kolom kurang: '.implode(', ', $missingHeaders),
                    ]],
                    'finished_at' => now(),
                ]);

                return;
            }

            $schoolsByKey = $this->buildSchoolLookup();
            $classesByKey = $this->buildClassLookup();
            $owner = $importLog->user;
            $allowedSchoolId = $owner !== null ? $this->auth->resolvedSchoolId($owner) : null;

            $totalRows = count($parsed['rows']);
            $successRows = 0;
            $failedRows = 0;
            /** @var array<int, array{row: int, message: string}> $errors */
            $errors = [];
            /** @var list<list<string>> $failedExportRows */
            $failedExportRows = [];

            // Persist total up-front so the UI can render live progress while the job runs.
            $importLog->update([
                'total_rows' => $totalRows,
                'success_rows' => 0,
                'failed_rows' => 0,
            ]);

            $processedRows = 0;
            $progressFlushEvery = 20;

            foreach ($parsed['rows'] as $rowEntry) {
                $rowNumber = $rowEntry['line'];
                $rowData = $rowEntry['data'];

                try {
                    $this->importSingleRow(
                        $importLog->type,
                        $rowData,
                        $schoolsByKey,
                        $classesByKey,
                        $allowedSchoolId,
                    );
                    $successRows++;
                } catch (Throwable $e) {
                    $failedRows++;
                    if (count($errors) < 50) {
                        $errors[] = [
                            'row' => $rowNumber,
                            'message' => $e->getMessage(),
                        ];
                    }

                    $failedRow = [];
                    foreach ($expectedHeaders as $header) {
                        $failedRow[] = $rowData[$header] ?? '';
                    }
                    $failedRow[] = $e->getMessage();
                    $failedExportRows[] = $failedRow;
                }

                $processedRows++;
                if ($processedRows % $progressFlushEvery === 0) {
                    $importLog->update([
                        'success_rows' => $successRows,
                        'failed_rows' => $failedRows,
                    ]);
                }
            }

            $finalStatus = match (true) {
                $totalRows === 0 => 'failed',
                $failedRows === 0 => 'completed',
                $successRows > 0 => 'completed_with_errors',
                default => 'failed',
            };

            if ($totalRows === 0) {
                $errors[] = ['row' => 0, 'message' => 'File tidak memiliki baris data.'];
            }

            $errorFilePath = $failedExportRows !== []
                ? $this->storeErrorFile($expectedHeaders, $failedExportRows, $extension)
                : null;

            $importLog->update([
                'status' => $finalStatus,
                'total_rows' => $totalRows,
                'success_rows' => $successRows,
                'failed_rows' => $failedRows,
                'errors' => $errors,
                'error_file_path' => $errorFilePath,
                'finished_at' => now(),
            ]);
        } finally {
            // Keep the original uploaded file so it can be downloaded from the import history.
        }
    }

    /**
     * @param  list<string>  $expectedHeaders
     * @param  list<list<string>>  $failedExportRows
     */
    private function storeErrorFile(array $expectedHeaders, array $failedExportRows, string $extension): string
    {
        $headersWithReason = [...$expectedHeaders, 'reason'];
        $targetPath = 'imports/errors/'.Str::uuid()->toString().".{$extension}";

        if ($extension === 'xlsx') {
            $binary = $this->spreadsheet->buildXlsxBinary($headersWithReason, $failedExportRows);
            Storage::disk('local')->put($targetPath, $binary);

            return $targetPath;
        }

        $stream = fopen('php://temp', 'w+b');
        if ($stream === false) {
            throw new InvalidArgumentException('Gagal membuat file error CSV.');
        }

        try {
            fwrite($stream, "\xEF\xBB\xBF");
            fputcsv($stream, $headersWithReason);
            foreach ($failedExportRows as $row) {
                fputcsv($stream, $row);
            }
            rewind($stream);
            $csvContent = stream_get_contents($stream);
            Storage::disk('local')->put($targetPath, $csvContent === false ? '' : $csvContent);
        } finally {
            fclose($stream);
        }

        return $targetPath;
    }

    /**
     * @return array{headers: list<string>, rows: list<array{line: int, data: array<string, string>}>}
     */
    private function parseCsvFile(string $fullPath): array
    {
        $handle = fopen($fullPath, 'rb');
        if ($handle === false) {
            throw new InvalidArgumentException('Gagal membaca file CSV.');
        }

        try {
            $firstLine = fgets($handle);
            if ($firstLine === false) {
                return ['headers' => [], 'rows' => []];
            }

            $cleanFirstLine = preg_replace('/^\xEF\xBB\xBF/', '', $firstLine) ?? $firstLine;
            $delimiter = $this->detectDelimiter($cleanFirstLine);
            rewind($handle);

            $rawHeaders = fgetcsv($handle, 0, $delimiter);
            if ($rawHeaders === false) {
                return ['headers' => [], 'rows' => []];
            }

            $headers = [];
            foreach ($rawHeaders as $index => $header) {
                $value = $index === 0
                    ? (preg_replace('/^\xEF\xBB\xBF/', '', (string) $header) ?? (string) $header)
                    : (string) $header;
                $headers[] = $this->normalizeHeader($value);
            }

            $rows = [];
            $lineNumber = 1;
            while (($values = fgetcsv($handle, 0, $delimiter)) !== false) {
                $lineNumber++;
                $trimmed = array_map(fn (?string $v): string => trim((string) $v), $values);

                if (implode('', $trimmed) === '') {
                    continue;
                }

                $assoc = [];
                foreach ($headers as $idx => $key) {
                    if ($key !== '') {
                        $assoc[$key] = $trimmed[$idx] ?? '';
                    }
                }

                $rows[] = [
                    'line' => $lineNumber,
                    'data' => $assoc,
                ];
            }

            return [
                'headers' => $headers,
                'rows' => $rows,
            ];
        } finally {
            fclose($handle);
        }
    }

    private function normalizeHeader(string $header): string
    {
        $clean = preg_replace('/^\xEF\xBB\xBF/', '', $header) ?? $header;

        return Str::of($clean)->trim()->lower()->replace([' ', '-'], '_')->toString();
    }

    private function detectDelimiter(string $headerLine): string
    {
        $commaCount = substr_count($headerLine, ',');
        $semicolonCount = substr_count($headerLine, ';');

        return $semicolonCount > $commaCount ? ';' : ',';
    }

    /**
     * @return array<string, int>
     */
    private function buildSchoolLookup(): array
    {
        $lookup = [];
        foreach (School::query()->get(['id', 'level', 'name', 'nsm']) as $school) {
            $lookup[mb_strtolower($school->level)] = $school->id;
            $lookup[mb_strtolower($school->name)] = $school->id;
            $lookup[mb_strtolower($school->nsm)] = $school->id;
        }

        return $lookup;
    }

    /**
     * @return array<string, int>
     */
    private function buildClassLookup(): array
    {
        $lookup = [];
        foreach (SchoolClass::query()->get(['id', 'school_id', 'code', 'name']) as $schoolClass) {
            $lookup[$schoolClass->school_id.'|'.mb_strtolower($schoolClass->code)] = $schoolClass->id;
            $lookup[$schoolClass->school_id.'|'.mb_strtolower($schoolClass->name)] = $schoolClass->id;
        }

        return $lookup;
    }

    /**
     * @param  array<string, string>  $row
     * @param  array<string, int>  $schoolsByKey
     * @param  array<string, int>  $classesByKey
     */
    private function importSingleRow(
        string $type,
        array $row,
        array $schoolsByKey,
        array $classesByKey,
        ?int $allowedSchoolId = null,
    ): void {
        $schoolKey = mb_strtolower($row['jenjang_madrasah'] ?? '');
        $schoolId = $schoolsByKey[$schoolKey] ?? null;

        if ($schoolId === null) {
            throw new InvalidArgumentException(
                'Madrasah tidak ditemukan: "'.($row['jenjang_madrasah'] ?? '').'" (gunakan RA, MI, MTs, MA, atau NSM/Nama Madrasah).',
            );
        }

        if ($allowedSchoolId !== null && $schoolId !== $allowedSchoolId) {
            throw new InvalidArgumentException(
                'Anda hanya diizinkan mengimport data untuk madrasah Anda sendiri.',
            );
        }

        match ($type) {
            self::TYPE_TEACHERS => $this->createTeacherRow($schoolId, $row),
            self::TYPE_STAFF => $this->createStaffRow($schoolId, $row),
            self::TYPE_STUDENTS => $this->createStudentRow($schoolId, $row, $classesByKey),
            default => throw new InvalidArgumentException("Unsupported import type: {$type}"),
        };
    }

    /**
     * @param  array<string, string>  $row
     */
    private function createTeacherRow(int $schoolId, array $row): void
    {
        $payload = [
            'school_id' => $schoolId,
            'nip_nuptk' => $row['nip_nuptk'] !== '' ? $row['nip_nuptk'] : null,
            'name' => $row['nama_lengkap'] ?? '',
            'gender' => strtoupper($row['jenis_kelamin'] ?? 'L'),
            'subject_specialty' => $row['bidang_studi'] ?? '',
            'employment_status' => $row['status_kepegawaian'] !== '' ? $row['status_kepegawaian'] : 'GTY',
            'phone' => $row['no_hp'] ?? '',
            'email' => $row['email'] !== '' ? $row['email'] : null,
            'status' => $row['status'] !== '' ? $row['status'] : 'Aktif',
        ];

        $validator = Validator::make($payload, [
            'school_id' => ['required', 'integer'],
            'nip_nuptk' => ['nullable', 'string', 'max:40', Rule::unique('teachers', 'nip_nuptk')],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'subject_specialty' => ['required', 'string', 'max:255'],
            'employment_status' => ['required', Rule::in(['PNS', 'PPPK', 'GTY', 'Honorer'])],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Nonaktif'])],
        ]);

        if ($validator->fails()) {
            throw new InvalidArgumentException($validator->errors()->first());
        }

        Teacher::create($validator->validated());
    }

    /**
     * @param  array<string, string>  $row
     */
    private function createStaffRow(int $schoolId, array $row): void
    {
        $payload = [
            'school_id' => $schoolId,
            'employee_code' => $row['kode_staff'] ?? '',
            'name' => $row['nama_lengkap'] ?? '',
            'gender' => strtoupper($row['jenis_kelamin'] ?? 'L'),
            'role_title' => $row['jabatan'] ?? '',
            'employment_status' => $row['status_kepegawaian'] !== '' ? $row['status_kepegawaian'] : 'GTY',
            'phone' => $row['no_hp'] ?? '',
            'email' => $row['email'] !== '' ? $row['email'] : null,
            'status' => $row['status'] !== '' ? $row['status'] : 'Aktif',
        ];

        $validator = Validator::make($payload, [
            'school_id' => ['required', 'integer'],
            'employee_code' => ['required', 'string', 'max:40', Rule::unique('staff_members', 'employee_code')],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'role_title' => ['required', 'string', 'max:255'],
            'employment_status' => ['required', Rule::in(['PNS', 'PPPK', 'GTY', 'Honorer'])],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Nonaktif'])],
        ]);

        if ($validator->fails()) {
            throw new InvalidArgumentException($validator->errors()->first());
        }

        StaffMember::create($validator->validated());
    }

    /**
     * @param  array<string, string>  $row
     * @param  array<string, int>  $classesByKey
     */
    private function createStudentRow(
        int $schoolId,
        array $row,
        array $classesByKey,
    ): void {
        $classCode = trim($row['kode_kelas'] ?? '');
        $classId = null;

        if ($classCode !== '') {
            $classId = $classesByKey[$schoolId.'|'.mb_strtolower($classCode)] ?? null;
            if ($classId === null) {
                throw new InvalidArgumentException(
                    "Kode kelas \"{$classCode}\" tidak ditemukan pada unit madrasah tersebut.",
                );
            }
        }

        $payload = [
            'school_id' => $schoolId,
            'school_class_id' => $classId,
            'nis' => $row['nis'] ?? '',
            'nisn' => $row['nisn'] !== '' ? $row['nisn'] : null,
            'nik' => $row['nik'] !== '' ? $row['nik'] : null,
            'name' => $row['nama_lengkap'] ?? '',
            'gender' => strtoupper($row['jenis_kelamin'] ?? 'L'),
            'birth_place' => $row['tempat_lahir'] !== '' ? $row['tempat_lahir'] : null,
            'birth_date' => $row['tanggal_lahir'] !== '' ? $row['tanggal_lahir'] : null,
            'entry_year' => $row['tahun_masuk'] !== '' ? $row['tahun_masuk'] : date('Y'),
            'address' => $row['alamat'] !== '' ? $row['alamat'] : null,
            'status' => $row['status'] !== '' ? $row['status'] : 'Aktif',
        ];

        $validator = Validator::make($payload, [
            'school_id' => ['required', 'integer'],
            'school_class_id' => ['nullable', 'integer'],
            'nis' => ['required', 'string', 'max:32', Rule::unique('students', 'nis')],
            'nisn' => ['nullable', 'string', 'max:32', Rule::unique('students', 'nisn')],
            'nik' => ['nullable', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'birth_place' => ['nullable', 'string', 'max:255'],
            'birth_date' => ['nullable', 'date'],
            'entry_year' => ['required', 'string', 'max:10'],
            'address' => ['nullable', 'string', 'max:1000'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Pindah', 'Lulus'])],
        ]);

        if ($validator->fails()) {
            throw new InvalidArgumentException($validator->errors()->first());
        }

        Student::create($validator->validated());
    }
}
