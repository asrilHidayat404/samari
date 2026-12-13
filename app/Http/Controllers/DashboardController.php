<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\AdmissionApplicant;
use App\Models\Schedule;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function __invoke(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $role = $this->auth->effectiveRole($user);

        if ($role === UserRole::STUDENT) {
            return Inertia::render('dashboard', [
                'stats' => [
                    'schools_count' => 0,
                    'classes_count' => 0,
                    'teachers_count' => 0,
                    'staff_count' => 0,
                    'students_count' => 0,
                    'student_parents_count' => 0,
                ],
                'schools' => [],
                'recentStudents' => [],
                'matrix' => $this->emptyMatrix(),
                'studentOverview' => $this->buildStudentOverview($user),
            ]);
        }

        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $assignedClassIds = $this->auth->assignedClassIds($user);
        $isTeacherOnly = $role === UserRole::TEACHER;

        $studentScope = Student::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when(
                $isTeacherOnly,
                fn ($q) => $assignedClassIds === []
                    ? $q->whereRaw('1 = 0')
                    : $q->whereIn('school_class_id', $assignedClassIds),
            );

        $classScope = SchoolClass::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when(
                $isTeacherOnly,
                fn ($q) => $assignedClassIds === []
                    ? $q->whereRaw('1 = 0')
                    : $q->whereIn('id', $assignedClassIds),
            );

        $schoolScope = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId));

        $teacherScope = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId));

        $staffScope = StaffMember::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId));

        return Inertia::render('dashboard', [
            'stats' => [
                'schools_count' => (clone $schoolScope)->where('status', 'Aktif')->count(),
                'classes_count' => (clone $classScope)->count(),
                'teachers_count' => (clone $teacherScope)->where('status', 'Aktif')->count(),
                'staff_count' => $role === UserRole::SUPERADMIN
                    ? (clone $staffScope)->where('status', 'Aktif')->count()
                    : 0,
                'students_count' => (clone $studentScope)->where('status', 'Aktif')->count(),
                'student_parents_count' => $role === UserRole::SUPERADMIN
                    ? StudentParent::query()->count()
                    : 0,
            ],
            'schools' => Inertia::defer(
                fn (): array => $this->buildSchoolsList($scopedSchoolId, $isTeacherOnly, $assignedClassIds),
                'dashboard',
            ),
            'recentStudents' => Inertia::defer(
                fn (): array => $this->buildRecentStudents($studentScope),
                'dashboard',
            ),
            'matrix' => Inertia::defer(
                fn (): array => $this->buildMatrix(
                    $role,
                    $scopedSchoolId,
                    $schoolScope,
                    $classScope,
                    $studentScope,
                    $teacherScope,
                    $staffScope,
                    $isTeacherOnly,
                    $assignedClassIds,
                ),
                'dashboard',
            ),
            'studentOverview' => null,
        ]);
    }

    /**
     * @param  list<int>  $assignedClassIds
     * @return list<array<string, mixed>>
     */
    private function buildSchoolsList(?int $scopedSchoolId, bool $isTeacherOnly, array $assignedClassIds): array
    {
        return School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->withCount([
                'classes' => fn ($q) => $q->when(
                    $isTeacherOnly,
                    fn ($cq) => $assignedClassIds === []
                        ? $cq->whereRaw('1 = 0')
                        : $cq->whereIn('id', $assignedClassIds),
                ),
                'teachers',
                'staffMembers',
                'students' => fn ($q) => $q->when(
                    $isTeacherOnly,
                    fn ($sq) => $assignedClassIds === []
                        ? $sq->whereRaw('1 = 0')
                        : $sq->whereIn('school_class_id', $assignedClassIds),
                ),
            ])
            ->withSum([
                'classes' => fn ($q) => $q->when(
                    $isTeacherOnly,
                    fn ($cq) => $assignedClassIds === []
                        ? $cq->whereRaw('1 = 0')
                        : $cq->whereIn('id', $assignedClassIds),
                ),
            ], 'capacity')
            ->orderBy('name')
            ->limit(10)
            ->get()
            ->map(fn (School $school): array => [
                'id' => $school->id,
                'name' => $school->name,
                'level' => $school->level,
                'status' => $school->status,
                'has_headmaster' => $school->headmaster_teacher_id !== null,
                'classes_count' => (int) ($school->classes_count ?? 0),
                'classes_capacity' => (int) ($school->classes_sum_capacity ?? 0),
                'teachers_count' => (int) ($school->teachers_count ?? 0),
                'staff_members_count' => (int) ($school->staff_members_count ?? 0),
                'students_count' => (int) ($school->students_count ?? 0),
            ])
            ->values()
            ->all();
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildRecentStudents(Builder $studentScope): array
    {
        return (clone $studentScope)
            ->with(['school:id,name,level', 'schoolClass:id,name'])
            ->latest('id')
            ->limit(5)
            ->get()
            ->map(fn (Student $student): array => [
                'id' => $student->id,
                'nis' => $student->nis,
                'name' => $student->name,
                'school_name' => $student->school->name ?? '-',
                'class_name' => $student->schoolClass->name ?? 'Belum ditempatkan',
                'status' => $student->status,
            ])
            ->values()
            ->all();
    }

    /**
     * @param  list<int>  $assignedClassIds
     * @return array<string, mixed>
     */
    private function buildMatrix(
        UserRole $role,
        ?int $scopedSchoolId,
        Builder $schoolScope,
        Builder $classScope,
        Builder $studentScope,
        Builder $teacherScope,
        Builder $staffScope,
        bool $isTeacherOnly,
        array $assignedClassIds,
    ): array {
        $totalSchools = (clone $schoolScope)->count();
        $schoolsWithHeadmaster = (clone $schoolScope)->whereNotNull('headmaster_teacher_id')->count();

        $totalClasses = (clone $classScope)->count();
        $classesWithHomeroom = (clone $classScope)->whereNotNull('teacher_id')->count();
        $totalClassCapacity = (int) (clone $classScope)->sum('capacity');

        $totalStudents = (clone $studentScope)->count();
        $studentsWithClass = (clone $studentScope)->whereNotNull('school_class_id')->count();
        $studentsWithParent = (clone $studentScope)->has('studentParents')->count();

        $studentGenderCounts = (clone $studentScope)
            ->selectRaw('gender, count(*) as total')
            ->groupBy('gender')
            ->pluck('total', 'gender');

        $studentStatusCounts = (clone $studentScope)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $teacherGenderCounts = (clone $teacherScope)
            ->selectRaw('gender, count(*) as total')
            ->groupBy('gender')
            ->pluck('total', 'gender');

        $teacherEmploymentCounts = (clone $teacherScope)
            ->selectRaw('employment_status, count(*) as total')
            ->groupBy('employment_status')
            ->pluck('total', 'employment_status');

        $staffEmploymentCounts = (clone $staffScope)
            ->selectRaw('employment_status, count(*) as total')
            ->groupBy('employment_status')
            ->pluck('total', 'employment_status');

        $scheduleScope = Schedule::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($isTeacherOnly, fn ($q) => $assignedClassIds === []
                ? $q->whereRaw('1 = 0')
                : $q->whereIn('school_class_id', $assignedClassIds));

        $scheduleCounts = (clone $scheduleScope)
            ->selectRaw('day_of_week, count(*) as total')
            ->groupBy('day_of_week')
            ->pluck('total', 'day_of_week');

        $scheduleByDay = collect(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'])
            ->map(fn (string $day): array => [
                'label' => mb_substr($day, 0, 3),
                'values' => [[
                    'key' => 'sesi',
                    'label' => 'Sesi Jadwal',
                    'value' => (int) ($scheduleCounts[$day] ?? 0),
                    'color' => '#1e9e44',
                ]],
            ])
            ->values();

        $applicantScope = AdmissionApplicant::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when(
                $role !== UserRole::SUPERADMIN && $scopedSchoolId === null,
                fn ($q) => $q->whereRaw('1 = 0'),
            );

        $totalApplicants = (clone $applicantScope)->count();

        $selectionCounts = (clone $applicantScope)
            ->selectRaw('selection_status, count(*) as total')
            ->groupBy('selection_status')
            ->pluck('total', 'selection_status');

        $acceptedApplicants = (int) ($selectionCounts['Diterima'] ?? 0);
        $verifiedApplicants = (int) ($selectionCounts['Terverifikasi'] ?? 0)
            + $acceptedApplicants
            + (int) ($selectionCounts['Cadangan'] ?? 0);
        $convertedApplicants = (clone $applicantScope)->whereNotNull('converted_student_id')->count();

        $applicantStatus = collect([
            ['label' => 'Diterima', 'color' => '#1e9e44'],
            ['label' => 'Terverifikasi', 'color' => '#0284c7'],
            ['label' => 'Cadangan', 'color' => '#d97706'],
            ['label' => 'Menunggu Verifikasi', 'color' => '#94a3b8'],
            ['label' => 'Ditolak', 'color' => '#e11d48'],
        ])
            ->map(fn (array $segment): array => [
                'label' => $segment['label'],
                'value' => (int) ($selectionCounts[$segment['label']] ?? 0),
                'color' => $segment['color'],
            ])
            ->values();

        $ppdbFunnel = [
            [
                'label' => 'Pendaftar Online',
                'sublabel' => 'semua jalur pendaftaran',
                'value' => $totalApplicants,
                'max' => max($totalApplicants, 1),
                'displayValue' => "{$totalApplicants} calon",
                'barColor' => '#4f46e5',
            ],
            [
                'label' => 'Berkas Terverifikasi',
                'sublabel' => $this->percentOf($verifiedApplicants, $totalApplicants).'% lolos verifikasi berkas',
                'value' => $verifiedApplicants,
                'max' => max($totalApplicants, 1),
                'displayValue' => "{$verifiedApplicants} calon",
                'barColor' => '#0284c7',
            ],
            [
                'label' => 'Diterima Seleksi',
                'sublabel' => $this->percentOf($acceptedApplicants, $totalApplicants).'% diterima',
                'value' => $acceptedApplicants,
                'max' => max($totalApplicants, 1),
                'displayValue' => "{$acceptedApplicants} calon",
                'barColor' => '#0d9488',
            ],
            [
                'label' => 'Daftar Ulang Selesai',
                'sublabel' => $this->percentOf($convertedApplicants, $totalApplicants).'% konversi menjadi murid',
                'value' => $convertedApplicants,
                'max' => max($totalApplicants, 1),
                'displayValue' => "{$convertedApplicants} murid",
                'barColor' => '#1e9e44',
            ],
        ];

        $applicantMonthlyCounts = $this->monthlyCounts($applicantScope);
        $convertedMonthlyCounts = $this->monthlyCounts(
            (clone $applicantScope)->whereNotNull('converted_at'),
            null,
            'converted_at',
        );

        $applicantMonthly = collect($this->recentMonthKeys())
            ->map(fn (string $monthKey, int $idx): array => [
                'label' => $this->monthLabel($monthKey),
                'values' => [
                    [
                        'key' => 'pendaftar',
                        'label' => 'Pendaftar',
                        'value' => (int) $applicantMonthlyCounts['months'][$idx],
                        'color' => '#0284c7',
                    ],
                    [
                        'key' => 'konversi',
                        'label' => 'Konversi Jadi Murid',
                        'value' => (int) $convertedMonthlyCounts['months'][$idx],
                        'color' => '#1e9e44',
                    ],
                ],
            ])
            ->values();

        $cumSchools = $this->cumulativeSeries($this->monthlyCounts($schoolScope));
        $cumSchoolsWithHeadmaster = $this->cumulativeSeries(
            $this->monthlyCounts((clone $schoolScope)->whereNotNull('headmaster_teacher_id')),
        );
        $cumStudents = $this->cumulativeSeries($this->monthlyCounts($studentScope));
        $cumStudentsWithClass = $this->cumulativeSeries(
            $this->monthlyCounts((clone $studentScope)->whereNotNull('school_class_id')),
        );
        $cumStudentsWithParent = $this->cumulativeSeries(
            $this->monthlyCounts((clone $studentScope)->has('studentParents')),
        );
        $cumStudentsActive = $this->cumulativeSeries(
            $this->monthlyCounts((clone $studentScope)->where('status', 'Aktif')),
        );
        $cumTeachersActive = $this->cumulativeSeries(
            $this->monthlyCounts((clone $teacherScope)->where('status', 'Aktif')),
        );
        $cumCapacity = $this->cumulativeSeries($this->monthlyCounts($classScope, 'capacity'));

        $leadershipSeries = [];
        $occupancySeries = [];
        $ratioSeries = [];
        $parentLinkSeries = [];

        for ($i = 0; $i < 6; $i++) {
            $leadershipSeries[] = $this->percentOf($cumSchoolsWithHeadmaster[$i], $cumSchools[$i]);
            $occupancySeries[] = $this->percentOf($cumStudentsWithClass[$i], $cumCapacity[$i]);
            $parentLinkSeries[] = $this->percentOf($cumStudentsWithParent[$i], $cumStudents[$i]);
            $ratioSeries[] = $cumTeachersActive[$i] > 0
                ? round($cumStudentsActive[$i] / $cumTeachersActive[$i], 1)
                : 0.0;
        }

        return [
            'governance' => [
                'schools_total' => $totalSchools,
                'schools_with_headmaster' => $schoolsWithHeadmaster,
                'classes_total' => $totalClasses,
                'classes_with_homeroom' => $classesWithHomeroom,
                'total_capacity' => $totalClassCapacity,
                'students_total' => $totalStudents,
                'students_with_class' => $studentsWithClass,
                'students_with_parent' => $studentsWithParent,
            ],
            'student_gender' => [
                ['label' => 'Laki-laki', 'value' => (int) ($studentGenderCounts['L'] ?? 0)],
                ['label' => 'Perempuan', 'value' => (int) ($studentGenderCounts['P'] ?? 0)],
            ],
            'student_status' => [
                ['label' => 'Aktif', 'value' => (int) ($studentStatusCounts['Aktif'] ?? 0)],
                ['label' => 'Cuti', 'value' => (int) ($studentStatusCounts['Cuti'] ?? 0)],
                ['label' => 'Lulus', 'value' => (int) ($studentStatusCounts['Lulus'] ?? 0)],
                ['label' => 'Pindah', 'value' => (int) ($studentStatusCounts['Pindah'] ?? 0)],
            ],
            'teacher_gender' => [
                ['label' => 'Laki-laki', 'value' => (int) ($teacherGenderCounts['L'] ?? 0)],
                ['label' => 'Perempuan', 'value' => (int) ($teacherGenderCounts['P'] ?? 0)],
            ],
            'employment_breakdown' => collect(['GTY', 'PNS', 'PPPK', 'Honorer'])
                ->map(fn (string $status): array => [
                    'label' => $status,
                    'teachers' => (int) ($teacherEmploymentCounts[$status] ?? 0),
                    'staff' => $role === UserRole::SUPERADMIN ? (int) ($staffEmploymentCounts[$status] ?? 0) : 0,
                ])
                ->values(),
            'schedule_by_day' => $scheduleByDay,
            'applicant_monthly' => $applicantMonthly,
            'applicant_status' => $applicantStatus,
            'ppdb_funnel' => $ppdbFunnel,
            'sparklines' => [
                'leadership' => $leadershipSeries,
                'occupancy' => $occupancySeries,
                'ratio' => $ratioSeries,
                'parent_link' => $parentLinkSeries,
            ],
        ];
    }

    /**
     * @return list<string>
     */
    private function recentMonthKeys(): array
    {
        $start = now()->startOfMonth()->subMonths(5);
        $keys = [];

        for ($i = 0; $i < 6; $i++) {
            $keys[] = $start->copy()->addMonths($i)->format('Y-m');
        }

        return $keys;
    }

    private function monthLabel(string $yearMonth): string
    {
        $labels = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];

        return $labels[(int) substr($yearMonth, 5, 2)] ?? $yearMonth;
    }

    private function percentOf(float $part, float $total): int
    {
        return $total > 0 ? (int) round($part / $total * 100) : 0;
    }

    /**
     * @param  array{baseline: float, months: list<float>}  $series
     * @return list<float>
     */
    private function cumulativeSeries(array $series): array
    {
        $accumulated = (float) $series['baseline'];
        $out = [];

        foreach ($series['months'] as $monthValue) {
            $accumulated += (float) $monthValue;
            $out[] = $accumulated;
        }

        return $out;
    }

    /**
     * @return array{baseline: float, months: list<float>}
     */
    private function monthlyCounts(Builder $scope, ?string $sumColumn = null, string $dateColumn = 'created_at'): array
    {
        $start = now()->startOfMonth()->subMonths(5);
        $aggregate = $sumColumn === null ? 'COUNT(*)' : "COALESCE(SUM({$sumColumn}), 0)";

        $monthExpression = DB::connection()->getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', {$dateColumn})"
            : "DATE_FORMAT({$dateColumn}, '%Y-%m')";

        $rows = (clone $scope)
            ->selectRaw(
                "CASE WHEN {$dateColumn} < ? THEN 'before' ELSE {$monthExpression} END as ym, {$aggregate} as total",
                [$start->toDateTimeString()],
            )
            ->groupBy('ym')
            ->pluck('total', 'ym');

        $months = [];

        foreach ($this->recentMonthKeys() as $monthKey) {
            $months[] = (float) ($rows[$monthKey] ?? 0);
        }

        return [
            'baseline' => (float) ($rows['before'] ?? 0),
            'months' => $months,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function emptyMatrix(): array
    {
        return [
            'governance' => [
                'schools_total' => 0,
                'schools_with_headmaster' => 0,
                'classes_total' => 0,
                'classes_with_homeroom' => 0,
                'total_capacity' => 0,
                'students_total' => 0,
                'students_with_class' => 0,
                'students_with_parent' => 0,
            ],
            'student_gender' => [
                ['label' => 'Laki-laki', 'value' => 0],
                ['label' => 'Perempuan', 'value' => 0],
            ],
            'student_status' => [
                ['label' => 'Aktif', 'value' => 0],
                ['label' => 'Cuti', 'value' => 0],
                ['label' => 'Lulus', 'value' => 0],
                ['label' => 'Pindah', 'value' => 0],
            ],
            'teacher_gender' => [
                ['label' => 'Laki-laki', 'value' => 0],
                ['label' => 'Perempuan', 'value' => 0],
            ],
            'employment_breakdown' => [
                ['label' => 'GTY', 'teachers' => 0, 'staff' => 0],
                ['label' => 'PNS', 'teachers' => 0, 'staff' => 0],
                ['label' => 'PPPK', 'teachers' => 0, 'staff' => 0],
                ['label' => 'Honorer', 'teachers' => 0, 'staff' => 0],
            ],
            'schedule_by_day' => collect(['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'])
                ->map(fn (string $label): array => [
                    'label' => $label,
                    'values' => [['key' => 'sesi', 'label' => 'Sesi Jadwal', 'value' => 0, 'color' => '#1e9e44']],
                ])
                ->values(),
            'applicant_monthly' => collect($this->recentMonthKeys())
                ->map(fn (string $monthKey): array => [
                    'label' => $this->monthLabel($monthKey),
                    'values' => [
                        ['key' => 'pendaftar', 'label' => 'Pendaftar', 'value' => 0, 'color' => '#0284c7'],
                        ['key' => 'konversi', 'label' => 'Konversi Jadi Murid', 'value' => 0, 'color' => '#1e9e44'],
                    ],
                ])
                ->values(),
            'applicant_status' => [
                ['label' => 'Diterima', 'value' => 0, 'color' => '#1e9e44'],
                ['label' => 'Terverifikasi', 'value' => 0, 'color' => '#0284c7'],
                ['label' => 'Cadangan', 'value' => 0, 'color' => '#d97706'],
                ['label' => 'Menunggu Verifikasi', 'value' => 0, 'color' => '#94a3b8'],
                ['label' => 'Ditolak', 'value' => 0, 'color' => '#e11d48'],
            ],
            'ppdb_funnel' => [
                ['label' => 'Pendaftar Online', 'sublabel' => 'semua jalur pendaftaran', 'value' => 0, 'max' => 1, 'displayValue' => '0 calon', 'barColor' => '#4f46e5'],
                ['label' => 'Berkas Terverifikasi', 'sublabel' => '0% lolos verifikasi berkas', 'value' => 0, 'max' => 1, 'displayValue' => '0 calon', 'barColor' => '#0284c7'],
                ['label' => 'Diterima Seleksi', 'sublabel' => '0% diterima', 'value' => 0, 'max' => 1, 'displayValue' => '0 calon', 'barColor' => '#0d9488'],
                ['label' => 'Daftar Ulang Selesai', 'sublabel' => '0% konversi menjadi murid', 'value' => 0, 'max' => 1, 'displayValue' => '0 murid', 'barColor' => '#1e9e44'],
            ],
            'sparklines' => [
                'leadership' => [0, 0, 0, 0, 0, 0],
                'occupancy' => [0, 0, 0, 0, 0, 0],
                'ratio' => [0, 0, 0, 0, 0, 0],
                'parent_link' => [0, 0, 0, 0, 0, 0],
            ],
        ];
    }

    /**
     * @return array{
     *     linked: bool,
     *     student_name: string,
     *     nis: string|null,
     *     nisn: string|null,
     *     status: string|null,
     *     school_name: string|null,
     *     school_level: string|null,
     *     class_name: string|null,
     *     homeroom_teacher: string|null,
     * }
     */
    private function buildStudentOverview(User $user): array
    {
        /** @var Student|null $student */
        $student = $user->student()
            ->with(['school:id,name,level', 'schoolClass.homeroomTeacher:id,name'])
            ->first();

        if ($student === null) {
            return [
                'linked' => false,
                'student_name' => $user->name,
                'nis' => null,
                'nisn' => null,
                'status' => null,
                'school_name' => null,
                'school_level' => null,
                'class_name' => null,
                'homeroom_teacher' => null,
            ];
        }

        return [
            'linked' => true,
            'student_name' => $student->name,
            'nis' => $student->nis,
            'nisn' => $student->nisn,
            'status' => $student->status,
            'school_name' => $student->school->name ?? null,
            'school_level' => $student->school->level ?? null,
            'class_name' => $student->schoolClass->name ?? null,
            'homeroom_teacher' => $student->schoolClass?->homeroomTeacher?->name,
        ];
    }
}
