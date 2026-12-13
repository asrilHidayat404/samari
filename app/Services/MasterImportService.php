<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Jobs\ProcessMasterImportJob;
use App\Models\ImportLog;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Closure;
use Generator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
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

    public function cancelLog(ImportLog $importLog): bool
    {
        if (! in_array($importLog->status, ['queued', 'processing'], true)) {
            return false;
        }

        $importLog->update([
            'status' => 'cancelled',
            'errors' => [[
                'row' => 0,
                'message' => 'Proses import dibatalkan oleh pengguna.',
            ]],
            'finished_at' => now(),
        ]);

        return true;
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
        $importLog->refresh();

        if ($importLog->status === 'cancelled') {
            return;
        }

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

        $failedTempPath = null;
        $failedHandle = null;

        try {
            $extension = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION)) === 'xlsx' ? 'xlsx' : 'csv';

            if ($extension === 'xlsx') {
                $headers = $this->spreadsheet->readXlsxHeaders(
                    $fullPath,
                    fn (string $header): string => $this->normalizeHeader($header),
                );
                $rowEntries = $this->spreadsheet->iterateXlsxRows($fullPath, $headers);
                $totalRows = $this->spreadsheet->countXlsxDataRows($fullPath);
            } else {
                [$headers, $delimiter] = $this->readCsvHeader($fullPath);
                $rowEntries = $this->iterateCsvRows($fullPath, $headers, $delimiter);
                $totalRows = $this->countCsvDataRows($fullPath, $delimiter);
            }

            $expectedHeaders = $this->templateDefinition($importLog->type)['headers'];
            $missingHeaders = array_values(array_diff($expectedHeaders, $headers));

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

            $resolveSchoolId = $this->schoolIdResolver();
            $resolveClassId = $this->classIdResolver();
            $owner = $importLog->user;
            $allowedSchoolId = $owner !== null ? $this->auth->resolvedSchoolId($owner) : null;

            $successRows = 0;
            $failedRows = 0;
            /** @var array<int, array{row: int, message: string}> $errors */
            $errors = [];

            $importLog->update([
                'total_rows' => $totalRows,
                'success_rows' => 0,
                'failed_rows' => 0,
            ]);

            $failedTempPath = tempnam(sys_get_temp_dir(), 'samari_import_errors_');
            if ($failedTempPath === false) {
                throw new InvalidArgumentException('Gagal membuat file sementara error import.');
            }

            $failedHandle = fopen($failedTempPath, 'wb');
            if ($failedHandle === false) {
                throw new InvalidArgumentException('Gagal membuka file sementara error import.');
            }

            fwrite($failedHandle, "\xEF\xBB\xBF");
            fputcsv($failedHandle, [...$expectedHeaders, 'reason']);

            $processedRows = 0;
            $progressFlushEvery = 20;
            $wasCancelled = false;

            foreach ($rowEntries as $rowEntry) {
                if ($processedRows % $progressFlushEvery === 0) {
                    $fresh = $importLog->fresh();
                    if ($fresh !== null && $fresh->status === 'cancelled') {
                        $wasCancelled = true;
                        break;
                    }
                }

                $rowNumber = $rowEntry['line'];
                $rowData = $rowEntry['data'];

                try {
                    $this->importSingleRow(
                        $importLog->type,
                        $rowData,
                        $resolveSchoolId,
                        $resolveClassId,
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
                    fputcsv($failedHandle, $failedRow);
                }

                $processedRows++;
                if ($processedRows % $progressFlushEvery === 0) {
                    $importLog->update([
                        'success_rows' => $successRows,
                        'failed_rows' => $failedRows,
                    ]);
                }
            }

            $freshBeforeFinish = $importLog->fresh();
            if ($freshBeforeFinish !== null && $freshBeforeFinish->status === 'cancelled') {
                $wasCancelled = true;
            }

            $finalStatus = match (true) {
                $wasCancelled => 'cancelled',
                $totalRows === 0 => 'failed',
                $failedRows === 0 => 'completed',
                $successRows > 0 => 'completed_with_errors',
                default => 'failed',
            };

            if ($wasCancelled) {
                $errors[] = ['row' => 0, 'message' => 'Proses import dibatalkan oleh pengguna.'];
            }

            if ($totalRows === 0) {
                $errors[] = ['row' => 0, 'message' => 'File tidak memiliki baris data.'];
            }

            $errorFilePath = $failedRows > 0
                ? $this->storeErrorFileFromTemp($failedTempPath, $expectedHeaders, $extension)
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
            if (is_resource($failedHandle)) {
                fclose($failedHandle);
            }

            if (is_string($failedTempPath) && is_file($failedTempPath)) {
                @unlink($failedTempPath);
            }
        }
    }

    /**
     * @param  list<string>  $expectedHeaders
     */
    private function storeErrorFileFromTemp(string $tempCsvPath, array $expectedHeaders, string $extension): string
    {
        $headersWithReason = [...$expectedHeaders, 'reason'];
        $targetPath = 'imports/errors/'.Str::uuid()->toString().".{$extension}";

        if ($extension === 'xlsx') {
            $sheetTempPath = tempnam(sys_get_temp_dir(), 'samari_import_errors_sheet_');
            if ($sheetTempPath === false) {
                throw new InvalidArgumentException('Gagal membuat file sementara error import.');
            }

            $sheetHandle = fopen($sheetTempPath, 'wb');
            if ($sheetHandle === false) {
                @unlink($sheetTempPath);
                throw new InvalidArgumentException('Gagal membuka file sementara error import.');
            }

            try {
                fwrite($sheetHandle, $this->spreadsheet->worksheetHeaderXml($headersWithReason));
                fwrite($sheetHandle, $this->spreadsheet->worksheetRowXml(1, $headersWithReason, true));

                $csvHandle = fopen($tempCsvPath, 'rb');
                if ($csvHandle === false) {
                    throw new InvalidArgumentException('Gagal membaca file sementara error import.');
                }

                try {
                    $rowNumber = 1;
                    fgetcsv($csvHandle);

                    while (($values = fgetcsv($csvHandle)) !== false) {
                        $rowNumber++;
                        fwrite($sheetHandle, $this->spreadsheet->worksheetRowXml($rowNumber, array_map(fn ($value): string => (string) ($value ?? ''), $values), false));
                    }
                } finally {
                    fclose($csvHandle);
                }

                fwrite($sheetHandle, $this->spreadsheet->worksheetFooterXml());
                fflush($sheetHandle);
            } finally {
                fclose($sheetHandle);
            }

            try {
                $this->spreadsheet->zipWithSheetFile($sheetTempPath, Storage::disk('local')->path($targetPath));
            } finally {
                @unlink($sheetTempPath);
            }

            return $targetPath;
        }

        $input = fopen($tempCsvPath, 'rb');
        if ($input === false) {
            throw new InvalidArgumentException('Gagal membaca file sementara error import.');
        }

        try {
            Storage::disk('local')->put($targetPath, $input);
        } finally {
            fclose($input);
        }

        return $targetPath;
    }

    /**
     * @return array{0: list<string>, 1: string}
     */
    private function readCsvHeader(string $fullPath): array
    {
        $handle = fopen($fullPath, 'rb');
        if ($handle === false) {
            throw new InvalidArgumentException('Gagal membaca file CSV.');
        }

        try {
            $firstLine = fgets($handle);
            if ($firstLine === false) {
                return [[], ','];
            }

            $cleanFirstLine = preg_replace('/^\xEF\xBB\xBF/', '', $firstLine) ?? $firstLine;
            $delimiter = $this->detectDelimiter($cleanFirstLine);
            rewind($handle);

            $rawHeaders = fgetcsv($handle, 0, $delimiter);
            if ($rawHeaders === false) {
                return [[], $delimiter];
            }

            $headers = [];
            foreach ($rawHeaders as $index => $header) {
                $value = $index === 0
                    ? (preg_replace('/^\xEF\xBB\xBF/', '', (string) $header) ?? (string) $header)
                    : (string) $header;
                $headers[] = $this->normalizeHeader($value);
            }

            return [$headers, $delimiter];
        } finally {
            fclose($handle);
        }
    }

    private function countCsvDataRows(string $fullPath, string $delimiter): int
    {
        $handle = fopen($fullPath, 'rb');
        if ($handle === false) {
            throw new InvalidArgumentException('Gagal membaca file CSV.');
        }

        try {
            fgetcsv($handle, 0, $delimiter);

            $count = 0;
            while (($values = fgetcsv($handle, 0, $delimiter)) !== false) {
                $trimmed = array_map(fn (?string $v): string => trim((string) $v), $values);

                if (implode('', $trimmed) === '') {
                    continue;
                }

                $count++;
            }

            return $count;
        } finally {
            fclose($handle);
        }
    }

    /**
     * @param  list<string>  $headers
     * @return Generator<array{line: int, data: array<string, string>}>
     */
    private function iterateCsvRows(string $fullPath, array $headers, string $delimiter): Generator
    {
        $handle = fopen($fullPath, 'rb');
        if ($handle === false) {
            throw new InvalidArgumentException('Gagal membaca file CSV.');
        }

        try {
            fgetcsv($handle, 0, $delimiter);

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

                yield [
                    'line' => $lineNumber,
                    'data' => $assoc,
                ];
            }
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
     * Resolve school ids lazily per distinct key instead of hydrating every
     * school row up front; falls back to a bulk map after 5000 distinct keys.
     *
     * @return Closure(string): ?int
     */
    private function schoolIdResolver(): Closure
    {
        $cache = [];
        $map = null;

        return function (string $key) use (&$cache, &$map): ?int {
            $needle = mb_strtolower(trim($key));

            if ($needle === '') {
                return null;
            }

            if ($map !== null) {
                return $map[$needle] ?? null;
            }

            if (array_key_exists($needle, $cache)) {
                return $cache[$needle];
            }

            if (count($cache) >= 5000) {
                $map = [];

                DB::table('schools')
                    ->select(['id', 'level', 'name', 'nsm'])
                    ->chunkById(5000, function ($rows) use (&$map): void {
                        foreach ($rows as $school) {
                            $map[mb_strtolower((string) $school->level)] = (int) $school->id;
                            $map[mb_strtolower((string) $school->name)] = (int) $school->id;
                            $map[mb_strtolower((string) $school->nsm)] = (int) $school->id;
                        }
                    });

                return $map[$needle] ?? null;
            }

            $id = DB::table('schools')
                ->whereRaw('LOWER(level) = ?', [$needle])
                ->orderByDesc('id')
                ->value('id');

            if ($id === null) {
                $id = DB::table('schools')
                    ->whereRaw('LOWER(nsm) = ?', [$needle])
                    ->orderByDesc('id')
                    ->value('id');
            }

            if ($id === null) {
                $id = DB::table('schools')
                    ->whereRaw('LOWER(name) = ?', [$needle])
                    ->orderByDesc('id')
                    ->value('id');
            }

            $cache[$needle] = $id !== null ? (int) $id : null;

            return $cache[$needle];
        };
    }

    /**
     * Resolve class ids lazily per distinct school|code key; falls back to a
     * bulk map after 5000 distinct keys.
     *
     * @return Closure(int, string): ?int
     */
    private function classIdResolver(): Closure
    {
        $cache = [];
        $map = null;

        return function (int $schoolId, string $code) use (&$cache, &$map): ?int {
            $needle = mb_strtolower(trim($code));

            if ($needle === '') {
                return null;
            }

            $key = $schoolId.'|'.$needle;

            if ($map !== null) {
                return $map[$key] ?? null;
            }

            if (array_key_exists($key, $cache)) {
                return $cache[$key];
            }

            if (count($cache) >= 5000) {
                $map = [];

                DB::table('school_classes')
                    ->select(['id', 'school_id', 'code', 'name'])
                    ->chunkById(5000, function ($rows) use (&$map): void {
                        foreach ($rows as $schoolClass) {
                            $map[$schoolClass->school_id.'|'.mb_strtolower((string) $schoolClass->code)] = (int) $schoolClass->id;
                            $map[$schoolClass->school_id.'|'.mb_strtolower((string) $schoolClass->name)] = (int) $schoolClass->id;
                        }
                    });

                return $map[$key] ?? null;
            }

            $id = DB::table('school_classes')
                ->where('school_id', $schoolId)
                ->whereRaw('LOWER(code) = ?', [$needle])
                ->orderByDesc('id')
                ->value('id');

            if ($id === null) {
                $id = DB::table('school_classes')
                    ->where('school_id', $schoolId)
                    ->whereRaw('LOWER(name) = ?', [$needle])
                    ->orderByDesc('id')
                    ->value('id');
            }

            $cache[$key] = $id !== null ? (int) $id : null;

            return $cache[$key];
        };
    }

    /**
     * @param  array<string, string>  $row
     */
    private function importSingleRow(
        string $type,
        array $row,
        Closure $resolveSchoolId,
        Closure $resolveClassId,
        ?int $allowedSchoolId = null,
    ): void {
        $schoolId = $resolveSchoolId($row['jenjang_madrasah'] ?? '');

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
            self::TYPE_STUDENTS => $this->createStudentRow($schoolId, $row, $resolveClassId),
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
     */
    private function createStudentRow(
        int $schoolId,
        array $row,
        Closure $resolveClassId,
    ): void {
        $classCode = trim($row['kode_kelas'] ?? '');
        $classId = null;

        if ($classCode !== '') {
            $classId = $resolveClassId($schoolId, $classCode);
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
