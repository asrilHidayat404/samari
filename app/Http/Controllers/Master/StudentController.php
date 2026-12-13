<?php

namespace App\Http\Controllers\Master;

use App\Enums\UserRole;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\StudentRequest;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\MasterImportService;
use App\Services\ProfileSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Student::class);

        /** @var User $user */
        $user = $request->user();
        $role = $this->auth->effectiveRole($user);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $assignedClassIds = $this->auth->assignedClassIds($user);

        $search = $this->tableSearch($request);
        $classIdFilter = $request->integer('class_id');
        $statusFilter = (string) $request->query('status', '');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = Student::query()
            ->when(
                in_array($role, [UserRole::HEADMASTER, UserRole::STAFF], true) && $scopedSchoolId !== null,
                fn ($q) => $q->where('school_id', $scopedSchoolId),
            )
            ->when(
                $role === UserRole::TEACHER,
                fn ($q) => $assignedClassIds === []
                    ? $q->whereRaw('1 = 0')
                    : $q->whereIn('school_class_id', $assignedClassIds),
            )
            ->when($classIdFilter > 0, fn ($q) => $q->where('school_class_id', $classIdFilter))
            ->when($statusFilter !== '', fn ($q) => $q->where('status', $statusFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('nis', 'like', "%{$search}%")
                    ->orWhere('nisn', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhereHas('schoolClass', fn ($c) => $c->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"));
            }))
            ->when($sort === 'class_name', fn ($q) => $q->leftJoin('school_classes', 'school_classes.id', '=', 'students.school_class_id')->orderBy('school_classes.name', $direction)->select('students.*'))
            ->when(in_array($sort, ['nis', 'name'], true), fn ($q) => $q->orderBy($sort, $direction))
            ->when($sort !== 'class_name' && ! in_array($sort, ['nis', 'name'], true), fn ($q) => $q->latest('id'))
            ->with([
                'school:id,name,level',
                'schoolClass:id,school_id,name,grade_level',
                'studentParents:id,name,phone',
            ])
            ->paginate($this->tablePerPage($request));

        $students = $paginator->through(function (Student $student): array {
            $parentLinks = $student->studentParents
                ->map(fn (StudentParent $parent): array => [
                    'student_parent_id' => $parent->id,
                    'name' => $parent->name,
                    'phone' => $parent->phone,
                    'relationship' => (string) ($parent->pivot?->getAttribute('relationship') ?? 'Ayah'),
                    'is_primary' => (bool) ($parent->pivot?->getAttribute('is_primary') ?? false),
                ])
                ->values()
                ->all();

            return [
                'id' => $student->id,
                'school_id' => $student->school_id,
                'school_name' => $student->school->name ?? '-',
                'school_class_id' => $student->school_class_id,
                'class_name' => $student->schoolClass->name ?? 'Belum ditempatkan',
                'nis' => $student->nis,
                'nisn' => $student->nisn,
                'nik' => $student->nik,
                'name' => $student->name,
                'gender' => $student->gender,
                'birth_place' => $student->birth_place,
                'birth_date' => $student->birth_date?->format('Y-m-d'),
                'entry_year' => $student->entry_year,
                'address' => $student->address,
                'status' => $student->status,
                'parent_links' => $parentLinks,
            ];
        })->items();

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        $classes = SchoolClass::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when(
                $role === UserRole::TEACHER,
                fn ($q) => $assignedClassIds === []
                    ? $q->whereRaw('1 = 0')
                    : $q->whereIn('id', $assignedClassIds),
            )
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'name', 'grade_level']);

        $studentParents = $role === UserRole::SUPERADMIN || $role === UserRole::HEADMASTER
            ? StudentParent::query()
                ->orderBy('name')
                ->limit(250)
                ->get(['id', 'name', 'phone', 'nik'])
            : collect();

        return Inertia::render('master/students', [
            'students' => $students,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['class_id', 'status']),
            'schools' => $schools,
            'classes' => $classes,
            'studentParents' => $studentParents,
            'importLogs' => $role === UserRole::SUPERADMIN || $role === UserRole::HEADMASTER
                ? app(MasterImportService::class)->recentLogs(MasterImportService::TYPE_STUDENTS, $user)
                : [],
        ]);
    }

    public function store(StudentRequest $request): RedirectResponse
    {
        $this->authorize('create', Student::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        /** @var array<int, array{student_parent_id: int, relationship: string, is_primary?: bool}> $parentLinks */
        $parentLinks = $validated['parent_links'] ?? [];
        unset($validated['parent_links']);

        $student = DB::transaction(function () use ($validated, $parentLinks): Student {
            $student = Student::create($validated);
            $this->syncParents($student, $parentLinks);

            return $student;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Murid \"{$student->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.murid.index');
    }

    public function update(StudentRequest $request, Student $student): RedirectResponse
    {
        $this->authorize('update', $student);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        /** @var array<int, array{student_parent_id: int, relationship: string, is_primary?: bool}> $parentLinks */
        $parentLinks = $validated['parent_links'] ?? [];
        unset($validated['parent_links']);

        DB::transaction(function () use ($student, $validated, $parentLinks): void {
            $student->update($validated);
            $this->syncParents($student, $parentLinks);
            app(ProfileSyncService::class)->syncToUser($student);
            app(ProfileSyncService::class)->syncToUser($student);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data murid \"{$student->name}\" diperbarui.",
        ]);

        return to_route('master.murid.index');
    }

    public function destroy(Student $student): RedirectResponse
    {
        $this->authorize('delete', $student);

        $name = $student->name;
        $student->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Murid \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.murid.index');
    }

    /**
     * @param  array<int, array{student_parent_id: int, relationship: string, is_primary?: bool}>  $parentLinks
     */
    private function syncParents(Student $student, array $parentLinks): void
    {
        $syncData = [];
        foreach ($parentLinks as $link) {
            $syncData[$link['student_parent_id']] = [
                'relationship' => $link['relationship'],
                'is_primary' => (bool) ($link['is_primary'] ?? false),
            ];
        }

        $student->studentParents()->sync($syncData);
    }
}
