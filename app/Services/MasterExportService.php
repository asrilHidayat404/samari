<?php

namespace App\Services;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Exceptions\JobCancelledException;
use App\Jobs\ProcessMasterExportJob;
use App\Models\AcademicYear;
use App\Models\ExportLog;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Throwable;

class MasterExportService
{
    public const TYPE_TEACHERS = 'teachers';

    public const TYPE_STAFF = 'staff_members';

    public const TYPE_STUDENTS = 'students';

    public const TYPE_CLASSES = 'classes';

    public const TYPE_SCHOOLS = 'schools';

    public const TYPE_SUBJECTS = 'subjects';

    public const TYPE_USERS = 'users';

    public const TYPE_ACADEMIC_YEARS = 'academic_years';

    public const TYPE_STUDENT_PARENTS = 'student_parents';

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
            self::TYPE_CLASSES,
            self::TYPE_SCHOOLS,
            self::TYPE_SUBJECTS,
            self::TYPE_USERS,
            self::TYPE_ACADEMIC_YEARS,
            self::TYPE_STUDENT_PARENTS,
        ];
    }

    public static function permissionFor(string $type): Permission
    {
        return match ($type) {
            self::TYPE_TEACHERS => Permission::TEACHERS_VIEW,
            self::TYPE_STAFF => Permission::STAFF_VIEW,
            self::TYPE_STUDENTS => Permission::STUDENTS_VIEW,
            self::TYPE_CLASSES => Permission::CLASSES_VIEW,
            self::TYPE_SCHOOLS => Permission::SCHOOLS_VIEW,
            self::TYPE_SUBJECTS => Permission::SUBJECTS_VIEW,
            self::TYPE_USERS => Permission::USERS_MANAGE,
            self::TYPE_ACADEMIC_YEARS => Permission::ACADEMIC_YEARS_MANAGE,
            self::TYPE_STUDENT_PARENTS => Permission::PARENTS_VIEW,
            default => throw new InvalidArgumentException("Unsupported export type: {$type}"),
        };
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function enqueue(string $type, string $format, array $filters, ?User $user): ExportLog
    {
        $definition = $this->definition($type);
        $format = $format === 'xlsx' ? 'xlsx' : 'csv';
        $normalizedFilters = $this->normalizeFilters($type, $filters, $user);

        $fileName = $definition['prefix'].'_'.now()->format('Ymd_His').'_'.Str::lower(Str::random(4)).".{$format}";

        $exportLog = ExportLog::create([
            'user_id' => $user?->id,
            'type' => $type,
            'format' => $format,
            'file_name' => $fileName,
            'filters' => $normalizedFilters !== [] ? $normalizedFilters : null,
            'status' => 'queued',
        ]);

        ProcessMasterExportJob::dispatch($exportLog->id);

        return $exportLog;
    }

    public function cancelLog(ExportLog $exportLog): bool
    {
        if (! in_array($exportLog->status, ['queued', 'processing'], true)) {
            return false;
        }

        $exportLog->update([
            'status' => 'cancelled',
            'errors' => [[
                'row' => 0,
                'message' => 'Proses export dibatalkan oleh pengguna.',
            ]],
            'finished_at' => now(),
        ]);

        return true;
    }

    public function processLog(ExportLog $exportLog): void
    {
        $exportLog->refresh();

        if ($exportLog->status === 'cancelled') {
            return;
        }

        $exportLog->update([
            'status' => 'processing',
            'started_at' => now(),
        ]);

        try {
            $definition = $this->definition($exportLog->type);
            $owner = $exportLog->user;
            $filters = is_array($exportLog->filters) ? $exportLog->filters : [];

            $query = $this->buildQuery($exportLog->type, $owner, $filters);
            $totalRows = (clone $query)->count();

            $exportLog->update([
                'total_rows' => $totalRows,
                'success_rows' => 0,
                'failed_rows' => 0,
            ]);

            // Stream rows chunk-by-chunk straight to disk so even very large
            // exports stay low-memory; progress is flushed per chunk.
            $streamed = $this->streamExportToFile($exportLog, $definition, $query);
            $resultPath = $streamed['path'];
            $successRows = $streamed['written_rows'];

            $fresh = $exportLog->fresh();
            if ($fresh !== null && $fresh->status === 'cancelled') {
                Storage::disk('local')->delete($resultPath);

                return;
            }

            $exportLog->update([
                'status' => 'completed',
                'total_rows' => $totalRows,
                'success_rows' => $successRows,
                'failed_rows' => 0,
                'result_file_path' => $resultPath,
                'finished_at' => now(),
            ]);
        } catch (JobCancelledException) {
            $exportLog->update([
                'status' => 'cancelled',
                'errors' => [[
                    'row' => 0,
                    'message' => 'Proses export dibatalkan oleh pengguna.',
                ]],
                'finished_at' => now(),
            ]);
        } catch (Throwable $e) {
            $fresh = $exportLog->fresh();
            if ($fresh !== null && $fresh->status === 'cancelled') {
                return;
            }

            $exportLog->update([
                'status' => 'failed',
                'errors' => [['row' => 0, 'message' => $e->getMessage()]],
                'finished_at' => now(),
            ]);
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function recentLogs(string $type, ?User $user = null): array
    {
        $restrictToUser = $user !== null && $this->auth->effectiveRole($user) !== UserRole::SUPERADMIN;

        return ExportLog::query()
            ->where('type', $type)
            ->when($restrictToUser, fn ($q) => $q->where('user_id', $user->id))
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (ExportLog $log): array => $this->mapLog($log))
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

        $paginator = ExportLog::query()
            ->where('type', $type)
            ->when($restrictToUser, fn ($q) => $q->where('user_id', $user->id))
            ->when($search !== '', fn ($q) => $q->where('file_name', 'like', '%'.$search.'%'))
            ->orderBy($sort, $direction)
            ->orderByDesc('id')
            ->paginate($perPage, ['*'], 'page', max(1, $page));

        return [
            'data' => collect($paginator->items())
                ->map(fn (ExportLog $log): array => $this->mapLog($log))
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
     * @return array<string, mixed>
     */
    private function mapLog(ExportLog $log): array
    {
        $hasResult = $log->result_file_path !== null
            && Storage::disk('local')->exists($log->result_file_path);

        return [
            'id' => $log->id,
            'type' => $log->type,
            'format' => $log->format,
            'file_name' => $log->file_name,
            'status' => $log->status,
            'total_rows' => $log->total_rows,
            'success_rows' => $log->success_rows,
            'failed_rows' => $log->failed_rows,
            'filters' => $log->filters,
            'filters_summary' => $this->summarizeFilters($log->filters),
            'download_url' => $hasResult
                ? route('master.export.download', ['exportLog' => $log->id])
                : null,
            'download_name' => $hasResult ? $log->file_name : null,
            'created_at' => $log->created_at?->format('d/m/Y H:i') ?? '-',
            'finished_at' => $log->finished_at?->format('d/m/Y H:i'),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $filters
     */
    private function summarizeFilters(?array $filters): string
    {
        if ($filters === null || $filters === []) {
            return '-';
        }

        $labels = [
            'search' => 'Cari',
            'status' => 'Status',
            'gender' => 'Gender',
            'year' => 'Tahun',
            'role' => 'Role',
            'category' => 'Kategori',
            'semester' => 'Semester',
            'grade_level' => 'Tingkat',
        ];

        $schoolLookup = null;
        $parts = [];

        foreach ($filters as $key => $value) {
            if ($value === null || $value === '') {
                continue;
            }

            if ($key === 'school_id') {
                $schoolLookup ??= School::query()->pluck('name', 'id');
                $name = $schoolLookup[(int) $value] ?? ('#'.$value);
                $parts[] = 'Madrasah: '.$name;

                continue;
            }

            $label = $labels[$key] ?? $key;
            $parts[] = $label.': '.$value;
        }

        return $parts !== [] ? implode(' • ', $parts) : '-';
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    private function normalizeFilters(string $type, array $filters, ?User $user): array
    {
        $definition = $this->definition($type);
        $allowed = array_merge(['search'], array_keys($definition['filters'] ?? []));
        $isSuper = $user !== null && $this->auth->effectiveRole($user) === UserRole::SUPERADMIN;

        $normalized = [];
        foreach ($allowed as $key) {
            if (! array_key_exists($key, $filters)) {
                continue;
            }

            $value = $filters[$key];

            if ($key === 'school_id' && ! $isSuper) {
                continue;
            }

            if ($value === null || $value === '') {
                continue;
            }

            $normalized[$key] = $key === 'search' ? trim((string) $value) : $value;
        }

        return $normalized;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function buildQuery(string $type, ?User $user, array $filters): Builder
    {
        $definition = $this->definition($type);
        $modelClass = $definition['model'];

        /** @var Builder $query */
        $query = $modelClass::query()->with($definition['with'] ?? []);

        $isSuper = $user !== null && $this->auth->effectiveRole($user) === UserRole::SUPERADMIN;
        $ownSchoolId = $user !== null ? $this->auth->resolvedSchoolId($user) : null;

        if (! $isSuper && $ownSchoolId !== null && ($definition['scoped'] ?? false)) {
            if ($type === self::TYPE_SCHOOLS) {
                $query->where('id', $ownSchoolId);
            } else {
                $query->where('school_id', $ownSchoolId);
            }
        }

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '' && ! empty($definition['search'])) {
            $query->where(function (Builder $q) use ($definition, $search): void {
                foreach ($definition['search'] as $index => $column) {
                    if ($index === 0) {
                        $q->where($column, 'like', '%'.$search.'%');
                    } else {
                        $q->orWhere($column, 'like', '%'.$search.'%');
                    }
                }
            });
        }

        foreach (($definition['filters'] ?? []) as $key => $column) {
            if ($key === 'school_id') {
                if ($isSuper && ! empty($filters['school_id'])) {
                    $query->where($column, (int) $filters['school_id']);
                }

                continue;
            }

            $value = $filters[$key] ?? null;
            if ($value !== null && $value !== '') {
                $query->where($column, $value);
            }
        }

        return $query->orderBy('id');
    }

    /**
     * Stream query results chunk-by-chunk to disk. Neither all rows nor the
     * complete file contents are accumulated in memory.
     *
     * @param  array{headers: list<string>, row: Closure(mixed): list<string>}  $definition
     * @param  Builder<Model>  $query
     * @return array{path: string, written_rows: int}
     */
    private function streamExportToFile(ExportLog $exportLog, array $definition, Builder $query): array
    {
        $format = $exportLog->format === 'xlsx' ? 'xlsx' : 'csv';
        $targetPath = 'exports/'.Str::uuid()->toString().".{$format}";
        $disk = Storage::disk('local');
        $targetDirectory = dirname($disk->path($targetPath));

        if (! is_dir($targetDirectory)) {
            mkdir($targetDirectory, 0777, true);
        }

        $headers = $definition['headers'];
        $mapper = $definition['row'];
        $writtenRows = 0;
        $tempPath = null;
        $stream = null;

        try {
            $tempPath = tempnam(sys_get_temp_dir(), 'samari_export_');
            if ($tempPath === false) {
                throw new InvalidArgumentException('Gagal membuat file sementara export.');
            }

            $stream = fopen($tempPath, 'wb');
            if ($stream === false) {
                throw new InvalidArgumentException('Gagal membuka file sementara export.');
            }

            if ($format === 'xlsx') {
                fwrite($stream, $this->spreadsheet->worksheetHeaderXml($headers));
                fwrite($stream, $this->spreadsheet->worksheetRowXml(1, $headers, true));
                $rowNumber = 1;

                $query->chunkById(500, function ($models) use ($stream, $mapper, $exportLog, &$rowNumber, &$writtenRows): void {
                    $fresh = $exportLog->fresh();
                    if ($fresh !== null && $fresh->status === 'cancelled') {
                        throw new JobCancelledException;
                    }

                    foreach ($models as $model) {
                        $rowNumber++;
                        fwrite($stream, $this->spreadsheet->worksheetRowXml($rowNumber, $mapper($model)));
                        $writtenRows++;
                    }

                    $exportLog->update(['success_rows' => $writtenRows]);
                });

                fwrite($stream, $this->spreadsheet->worksheetFooterXml());
                fflush($stream);
                fclose($stream);
                $stream = null;

                $this->spreadsheet->zipWithSheetFile($tempPath, $disk->path($targetPath));
            } else {
                fwrite($stream, "\xEF\xBB\xBF");
                fputcsv($stream, $headers);

                $query->chunkById(500, function ($models) use ($stream, $mapper, $exportLog, &$writtenRows): void {
                    $fresh = $exportLog->fresh();
                    if ($fresh !== null && $fresh->status === 'cancelled') {
                        throw new JobCancelledException;
                    }

                    foreach ($models as $model) {
                        fputcsv($stream, $mapper($model));
                        $writtenRows++;
                    }

                    $exportLog->update(['success_rows' => $writtenRows]);
                });

                fflush($stream);
                fclose($stream);
                $stream = null;

                $input = fopen($tempPath, 'rb');
                if ($input === false) {
                    throw new InvalidArgumentException('Gagal membaca file sementara export CSV.');
                }

                try {
                    $disk->put($targetPath, $input);
                } finally {
                    fclose($input);
                }
            }

            return [
                'path' => $targetPath,
                'written_rows' => $writtenRows,
            ];
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }

            if (is_string($tempPath) && is_file($tempPath)) {
                @unlink($tempPath);
            }
        }
    }

    /**
     * @return array{
     *     model: class-string,
     *     headers: list<string>,
     *     search: list<string>,
     *     filters: array<string, string>,
     *     with: list<string>,
     *     scoped: bool,
     *     prefix: string,
     *     row: Closure(mixed): list<string>,
     * }
     */
    private function definition(string $type): array
    {
        return match ($type) {
            self::TYPE_TEACHERS => [
                'model' => Teacher::class,
                'headers' => ['jenjang_madrasah', 'nip_nuptk', 'nama_lengkap', 'jenis_kelamin', 'bidang_studi', 'status_kepegawaian', 'no_hp', 'email', 'status'],
                'search' => ['name', 'nip_nuptk', 'email'],
                'filters' => ['status' => 'status', 'gender' => 'gender', 'school_id' => 'school_id'],
                'with' => ['school'],
                'scoped' => true,
                'prefix' => 'export_guru',
                'row' => fn (Teacher $t): array => [
                    $t->school?->level ?? '',
                    $t->nip_nuptk ?? '',
                    $t->name,
                    $t->gender,
                    $t->subject_specialty,
                    $t->employment_status,
                    $t->phone,
                    $t->email ?? '',
                    $t->status,
                ],
            ],
            self::TYPE_STAFF => [
                'model' => StaffMember::class,
                'headers' => ['jenjang_madrasah', 'kode_staff', 'nama_lengkap', 'jenis_kelamin', 'jabatan', 'status_kepegawaian', 'no_hp', 'email', 'status'],
                'search' => ['name', 'employee_code', 'email'],
                'filters' => ['status' => 'status', 'gender' => 'gender', 'school_id' => 'school_id'],
                'with' => ['school'],
                'scoped' => true,
                'prefix' => 'export_staff',
                'row' => fn (StaffMember $s): array => [
                    $s->school?->level ?? '',
                    $s->employee_code,
                    $s->name,
                    $s->gender,
                    $s->role_title,
                    $s->employment_status,
                    $s->phone,
                    $s->email ?? '',
                    $s->status,
                ],
            ],
            self::TYPE_STUDENTS => [
                'model' => Student::class,
                'headers' => ['jenjang_madrasah', 'kode_kelas', 'nis', 'nisn', 'nik', 'nama_lengkap', 'jenis_kelamin', 'tempat_lahir', 'tanggal_lahir', 'tahun_masuk', 'alamat', 'status'],
                'search' => ['name', 'nis', 'nisn', 'nik'],
                'filters' => ['status' => 'status', 'gender' => 'gender', 'school_id' => 'school_id', 'year' => 'entry_year'],
                'with' => ['school', 'schoolClass'],
                'scoped' => true,
                'prefix' => 'export_siswa',
                'row' => fn (Student $s): array => [
                    $s->school?->level ?? '',
                    $s->schoolClass?->code ?? '',
                    $s->nis,
                    $s->nisn ?? '',
                    $s->nik ?? '',
                    $s->name,
                    $s->gender,
                    $s->birth_place ?? '',
                    $s->birth_date?->format('Y-m-d') ?? '',
                    $s->entry_year,
                    $s->address ?? '',
                    $s->status,
                ],
            ],
            self::TYPE_CLASSES => [
                'model' => SchoolClass::class,
                'headers' => ['jenjang_madrasah', 'kode_kelas', 'nama_kelas', 'tingkat', 'tahun_ajaran', 'kapasitas', 'wali_kelas'],
                'search' => ['code', 'name'],
                'filters' => ['school_id' => 'school_id', 'year' => 'academic_year', 'grade_level' => 'grade_level'],
                'with' => ['school', 'teacher'],
                'scoped' => true,
                'prefix' => 'export_kelas',
                'row' => fn (SchoolClass $c): array => [
                    $c->school?->level ?? '',
                    $c->code,
                    $c->name,
                    $c->grade_level,
                    $c->academic_year,
                    (string) $c->capacity,
                    $c->teacher?->name ?? '',
                ],
            ],
            self::TYPE_SCHOOLS => [
                'model' => School::class,
                'headers' => ['nsm', 'npsn', 'nama', 'jenjang', 'no_hp', 'email', 'alamat', 'status'],
                'search' => ['name', 'nsm', 'npsn'],
                'filters' => ['status' => 'status', 'level' => 'level'],
                'with' => [],
                'scoped' => true,
                'prefix' => 'export_madrasah',
                'row' => fn (School $s): array => [
                    $s->nsm,
                    $s->npsn ?? '',
                    $s->name,
                    $s->level,
                    $s->phone,
                    $s->email ?? '',
                    $s->address,
                    $s->status,
                ],
            ],
            self::TYPE_SUBJECTS => [
                'model' => Subject::class,
                'headers' => ['jenjang_madrasah', 'kode', 'nama', 'kategori', 'tingkat', 'kkm', 'jam_per_minggu', 'status'],
                'search' => ['name', 'code'],
                'filters' => ['status' => 'status', 'school_id' => 'school_id', 'category' => 'category'],
                'with' => ['school'],
                'scoped' => true,
                'prefix' => 'export_mapel',
                'row' => fn (Subject $s): array => [
                    $s->school?->level ?? '',
                    $s->code,
                    $s->name,
                    $s->category,
                    $s->grade_levels,
                    (string) $s->kkm,
                    (string) $s->hours_per_week,
                    $s->status,
                ],
            ],
            self::TYPE_USERS => [
                'model' => User::class,
                'headers' => ['nama', 'email', 'role', 'madrasah', 'email_terverifikasi'],
                'search' => ['name', 'email'],
                'filters' => ['role' => 'role', 'school_id' => 'school_id'],
                'with' => ['school'],
                'scoped' => true,
                'prefix' => 'export_pengguna',
                'row' => fn (User $u): array => [
                    $u->name,
                    $u->email,
                    $u->role?->value ?? '',
                    $u->school?->name ?? '',
                    $u->email_verified_at ? 'Ya' : 'Tidak',
                ],
            ],
            self::TYPE_ACADEMIC_YEARS => [
                'model' => AcademicYear::class,
                'headers' => ['kode', 'nama', 'semester', 'tanggal_mulai', 'tanggal_selesai', 'kurikulum', 'status'],
                'search' => ['code', 'name'],
                'filters' => ['status' => 'status', 'semester' => 'semester'],
                'with' => [],
                'scoped' => false,
                'prefix' => 'export_tahun_ajaran',
                'row' => fn (AcademicYear $a): array => [
                    $a->code,
                    $a->name,
                    $a->semester,
                    $a->start_date?->format('Y-m-d') ?? '',
                    $a->end_date?->format('Y-m-d') ?? '',
                    $a->curriculum,
                    $a->status,
                ],
            ],
            self::TYPE_STUDENT_PARENTS => [
                'model' => StudentParent::class,
                'headers' => ['nik', 'nama_lengkap', 'jenis_kelamin', 'pekerjaan', 'no_hp', 'email', 'alamat'],
                'search' => ['name', 'nik', 'phone', 'email'],
                'filters' => ['gender' => 'gender'],
                'with' => [],
                'scoped' => false,
                'prefix' => 'export_wali_murid',
                'row' => fn (StudentParent $p): array => [
                    $p->nik ?? '',
                    $p->name,
                    $p->gender,
                    $p->occupation ?? '',
                    $p->phone,
                    $p->email ?? '',
                    $p->address ?? '',
                ],
            ],
            default => throw new InvalidArgumentException("Unsupported export type: {$type}"),
        };
    }
}
