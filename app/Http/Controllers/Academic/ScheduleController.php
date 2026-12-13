<?php

namespace App\Http\Controllers\Academic;

use App\Enums\UserRole;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Academic\ScheduleRequest;
use App\Models\AcademicYear;
use App\Models\Schedule;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Schedule::class);

        /** @var User $user */
        $user = $request->user();
        $role = $this->auth->effectiveRole($user);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $schedulesQuery = Schedule::query()
            ->with([
                'school:id,name,level',
                'academicYear:id,name,semester',
                'schoolClass:id,name,grade_level',
                'subject:id,code,name',
                'teacher:id,name',
            ])
            ->orderByRaw("CASE day_of_week WHEN 'Senin' THEN 1 WHEN 'Selasa' THEN 2 WHEN 'Rabu' THEN 3 WHEN 'Kamis' THEN 4 WHEN 'Jumat' THEN 5 WHEN 'Sabtu' THEN 6 ELSE 7 END")
            ->orderBy('start_time');

        if ($role === UserRole::STUDENT) {
            $classId = $user->student?->school_class_id;
            if ($classId === null) {
                $schedulesQuery->whereRaw('1 = 0');
            } else {
                $schedulesQuery->where('school_class_id', $classId);
            }
        } elseif ($role === UserRole::STUDENT_PARENT) {
            $childClassIds = $user->studentParent !== null
                ? $user->studentParent->students()
                    ->whereNotNull('school_class_id')
                    ->pluck('school_class_id')
                    ->map(fn (mixed $id): int => (int) $id)
                    ->unique()
                    ->values()
                    ->all()
                : [];
            if ($childClassIds === []) {
                $schedulesQuery->whereRaw('1 = 0');
            } else {
                $schedulesQuery->whereIn('school_class_id', $childClassIds);
            }
        } elseif ($role === UserRole::TEACHER) {
            $assignedClassIds = $this->auth->assignedClassIds($user);
            $teacherId = $user->teacher?->id;
            $schedulesQuery->where(function ($q) use ($assignedClassIds, $teacherId): void {
                if ($assignedClassIds !== []) {
                    $q->whereIn('school_class_id', $assignedClassIds);
                }
                if ($teacherId !== null) {
                    $q->orWhere('teacher_id', $teacherId);
                }
                if ($assignedClassIds === [] && $teacherId === null) {
                    $q->whereRaw('1 = 0');
                }
            });
        } elseif ($scopedSchoolId !== null) {
            $schedulesQuery->where('school_id', $scopedSchoolId);
        }

        $search = $this->tableSearch($request);
        $dayFilter = (string) $request->query('day_of_week', '');
        $classIdFilter = $request->integer('class_id');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        if (in_array($dayFilter, ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], true)) {
            $schedulesQuery->where('schedules.day_of_week', $dayFilter);
        }

        if ($classIdFilter > 0) {
            $schedulesQuery->where('schedules.school_class_id', $classIdFilter);
        }

        if ($search !== '') {
            $schedulesQuery->where(function ($w) use ($search): void {
                $w->where('schedules.room_name', 'like', "%{$search}%")
                    ->orWhere('schedules.period_label', 'like', "%{$search}%")
                    ->orWhereHas('subject', fn ($s) => $s->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%"))
                    ->orWhereHas('teacher', fn ($t) => $t->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('schoolClass', fn ($c) => $c->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"));
            });
        }

        if ($sort === 'subject_name') {
            $schedulesQuery->leftJoin('subjects', 'subjects.id', '=', 'schedules.subject_id')
                ->orderBy('subjects.name', $direction)
                ->select('schedules.*');
        } elseif ($sort === 'start_time') {
            $schedulesQuery->orderBy('schedules.start_time', $direction);
        }

        $paginator = $schedulesQuery->paginate($this->tablePerPage($request));

        $schedules = $paginator->through(fn (Schedule $item): array => [
            'id' => $item->id,
            'school_id' => $item->school_id,
            'school_name' => $item->school->name,
            'school_level' => $item->school->level,
            'academic_year_id' => $item->academic_year_id,
            'academic_year_label' => $item->academicYear !== null
                ? "{$item->academicYear->name} ({$item->academicYear->semester})"
                : '-',
            'school_class_id' => $item->school_class_id,
            'class_name' => $item->schoolClass->name,
            'subject_id' => $item->subject_id,
            'subject_name' => $item->subject->name,
            'subject_code' => $item->subject->code,
            'teacher_id' => $item->teacher_id,
            'teacher_name' => $item->teacher->name,
            'day_of_week' => $item->day_of_week,
            'period_label' => $item->period_label,
            'start_time' => substr($item->start_time, 0, 5),
            'end_time' => substr($item->end_time, 0, 5),
            'room_name' => $item->room_name,
        ])->items();

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->whereKey($scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        $classes = SchoolClass::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'name', 'grade_level']);

        $subjects = Subject::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'code', 'name']);

        $teachers = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'name']);

        $academicYears = AcademicYear::query()
            ->orderByDesc('start_date')
            ->limit(250)
            ->get(['id', 'name', 'semester', 'status'])
            ->map(fn (AcademicYear $year): array => [
                'id' => $year->id,
                'label' => "{$year->name} ({$year->semester})",
                'is_active' => $year->status === 'Aktif',
            ]);

        $classIds = $classes->pluck('id')->all();
        $classSubjectTeachers = $classIds === []
            ? []
            : DB::table('class_subject')
                ->whereIn('school_class_id', $classIds)
                ->whereNotNull('teacher_id')
                ->limit(2000)
                ->get(['school_class_id', 'subject_id', 'teacher_id'])
                ->map(fn (object $row): array => [
                    'school_class_id' => (int) $row->school_class_id,
                    'subject_id' => (int) $row->subject_id,
                    'teacher_id' => (int) $row->teacher_id,
                ])
                ->values()
                ->all();

        return Inertia::render('academic/schedules', [
            'schedules' => $schedules,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['day_of_week', 'class_id']),
            'schools' => $schools,
            'classes' => $classes,
            'subjects' => $subjects,
            'teachers' => $teachers,
            'academicYears' => $academicYears,
            'classSubjectTeachers' => $classSubjectTeachers,
        ]);
    }

    public function store(ScheduleRequest $request): RedirectResponse
    {
        $this->authorize('create', Schedule::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $this->ensureScopedSchool($user, (int) $validated['school_id']);
        $this->ensureNoConflicts($validated);

        Schedule::create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Jadwal pelajaran berhasil ditambahkan.',
        ]);

        return to_route('akademik.jadwal.index');
    }

    public function update(ScheduleRequest $request, Schedule $schedule): RedirectResponse
    {
        $this->authorize('update', $schedule);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $this->ensureScopedSchool($user, (int) $validated['school_id']);
        $this->ensureNoConflicts($validated, $schedule->id);

        $schedule->update($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Jadwal pelajaran berhasil diperbarui.',
        ]);

        return to_route('akademik.jadwal.index');
    }

    public function destroy(Schedule $schedule): RedirectResponse
    {
        $this->authorize('delete', $schedule);

        $schedule->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Jadwal pelajaran berhasil dihapus.',
        ]);

        return to_route('akademik.jadwal.index');
    }

    private function ensureScopedSchool(User $user, int $schoolId): void
    {
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        if ($scopedSchoolId !== null && $scopedSchoolId !== $schoolId) {
            abort(403, 'Anda hanya dapat mengelola jadwal pada unit madrasah Anda.');
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function ensureNoConflicts(array $data, ?int $ignoreScheduleId = null): void
    {
        $startTime = $data['start_time'].':00';
        $endTime = $data['end_time'].':00';

        $classConflict = Schedule::query()
            ->where('day_of_week', $data['day_of_week'])
            ->where('school_class_id', $data['school_class_id'])
            ->when($ignoreScheduleId !== null, fn ($q) => $q->whereKeyNot($ignoreScheduleId))
            ->where('start_time', '<', $endTime)
            ->where('end_time', '>', $startTime)
            ->exists();

        if ($classConflict) {
            throw ValidationException::withMessages([
                'start_time' => 'Jadwal kelas pada hari dan rentang waktu ini bertabrakan dengan jadwal lain.',
            ]);
        }

        $teacherConflict = Schedule::query()
            ->where('day_of_week', $data['day_of_week'])
            ->where('teacher_id', $data['teacher_id'])
            ->when($ignoreScheduleId !== null, fn ($q) => $q->whereKeyNot($ignoreScheduleId))
            ->where('start_time', '<', $endTime)
            ->where('end_time', '>', $startTime)
            ->exists();

        if ($teacherConflict) {
            throw ValidationException::withMessages([
                'teacher_id' => 'Guru pengampu sudah memiliki jadwal mengajar lain pada hari dan waktu tersebut.',
            ]);
        }
    }
}
