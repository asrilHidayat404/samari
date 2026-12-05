<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\Request;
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

        $schools = School::query()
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
            ->values();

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

        $recentStudents = (clone $studentScope)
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
            ->values();

        $totalSchools = (clone $schoolScope)->count();
        $activeSchools = (clone $schoolScope)->where('status', 'Aktif')->count();
        $schoolsWithHeadmaster = (clone $schoolScope)->whereNotNull('headmaster_teacher_id')->count();

        $totalClasses = (clone $classScope)->count();
        $classesWithHomeroom = (clone $classScope)->whereNotNull('teacher_id')->count();
        $totalClassCapacity = (int) (clone $classScope)->sum('capacity');

        $totalStudents = (clone $studentScope)->count();
        $activeStudents = (clone $studentScope)->where('status', 'Aktif')->count();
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

        return Inertia::render('dashboard', [
            'stats' => [
                'schools_count' => $activeSchools,
                'classes_count' => $totalClasses,
                'teachers_count' => (clone $teacherScope)->where('status', 'Aktif')->count(),
                'staff_count' => $role === UserRole::SUPERADMIN
                    ? (clone $staffScope)->where('status', 'Aktif')->count()
                    : 0,
                'students_count' => $activeStudents,
                'student_parents_count' => $role === UserRole::SUPERADMIN
                    ? StudentParent::query()->count()
                    : 0,
            ],
            'schools' => $schools,
            'recentStudents' => $recentStudents,
            'studentOverview' => null,
            'matrix' => [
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
            ],
        ]);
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
