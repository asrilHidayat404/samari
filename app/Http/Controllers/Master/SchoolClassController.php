<?php

namespace App\Http\Controllers\Master;

use App\Enums\UserRole;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\AssignHomeroomTeacherRequest;
use App\Http\Requests\Master\SchoolClassRequest;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchoolClassController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', SchoolClass::class);

        /** @var User $user */
        $user = $request->user();
        $role = $this->auth->effectiveRole($user);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $assignedClassIds = $this->auth->assignedClassIds($user);

        $search = $this->tableSearch($request);
        $schoolIdFilter = $request->integer('school_id');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = SchoolClass::query()
            ->when(
                in_array($role, [UserRole::HEADMASTER, UserRole::STAFF], true) && $scopedSchoolId !== null,
                fn ($q) => $q->where('school_id', $scopedSchoolId),
            )
            ->when(
                $role === UserRole::TEACHER,
                fn ($q) => $assignedClassIds === []
                    ? $q->whereRaw('1 = 0')
                    : $q->whereIn('id', $assignedClassIds),
            )
            ->when($schoolIdFilter > 0, fn ($q) => $q->where('school_id', $schoolIdFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('code', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('academic_year', 'like', "%{$search}%")
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('homeroomTeacher', fn ($t) => $t->where('name', 'like', "%{$search}%"));
            }))
            ->when(in_array($sort, ['code', 'name'], true), fn ($q) => $q->orderBy($sort, $direction), fn ($q) => $q->latest('id'))
            ->with(['school:id,name,level', 'homeroomTeacher:id,name'])
            ->withCount('students')
            ->paginate($this->tablePerPage($request));

        $classes = $paginator->through(fn (SchoolClass $item): array => [
            'id' => $item->id,
            'school_id' => $item->school_id,
            'school_name' => $item->school->name ?? '-',
            'school_level' => $item->school->level ?? '-',
            'teacher_id' => $item->teacher_id,
            'teacher_name' => $item->homeroomTeacher?->name,
            'code' => $item->code,
            'name' => $item->name,
            'grade_level' => $item->grade_level,
            'academic_year' => $item->academic_year,
            'capacity' => $item->capacity,
            'students_count' => (int) ($item->students_count ?? 0),
        ])->items();

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        return Inertia::render('master/classes', [
            'classes' => $classes,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['school_id']),
            'schools' => $schools,
        ]);
    }

    public function store(SchoolClassRequest $request): RedirectResponse
    {
        $this->authorize('create', SchoolClass::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $schoolClass = SchoolClass::create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Kelas \"{$schoolClass->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.kelas.index');
    }

    public function update(SchoolClassRequest $request, SchoolClass $schoolClass): RedirectResponse
    {
        $this->authorize('update', $schoolClass);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $schoolClass->update($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Kelas \"{$schoolClass->name}\" diperbarui.",
        ]);

        return to_route('master.kelas.index');
    }

    public function assignHomeroomTeacher(
        AssignHomeroomTeacherRequest $request,
        SchoolClass $schoolClass,
    ): RedirectResponse {
        $this->authorize('assignHomeroom', $schoolClass);

        /** @var int|null $teacherId */
        $teacherId = $request->validated()['teacher_id'] ?? null;
        $schoolClass->update(['teacher_id' => $teacherId]);

        $teacher = $teacherId !== null ? Teacher::query()->find($teacherId) : null;
        $message = $teacher !== null
            ? "Wali kelas berhasil ditetapkan: {$teacher->name}."
            : "Wali kelas untuk \"{$schoolClass->name}\" telah dilepas.";

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $message,
        ]);

        return to_route('master.kelas.index');
    }

    public function destroy(SchoolClass $schoolClass): RedirectResponse
    {
        $this->authorize('delete', $schoolClass);

        $name = $schoolClass->name;
        $schoolClass->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Kelas \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.kelas.index');
    }
}
