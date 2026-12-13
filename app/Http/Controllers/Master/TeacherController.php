<?php

namespace App\Http\Controllers\Master;

use App\Concerns\ValidatesTeacherAssignment;
use App\Enums\Permission;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\TeacherRequest;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\MasterImportService;
use App\Services\ProfileSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Teacher::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $search = $this->tableSearch($request);
        $schoolIdFilter = $request->integer('school_id');
        $employmentStatus = (string) $request->query('employment_status', '');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($schoolIdFilter > 0, fn ($q) => $q->where('school_id', $schoolIdFilter))
            ->when($employmentStatus !== '', fn ($q) => $q->where('employment_status', $employmentStatus))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nip_nuptk', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('subject_specialty', 'like', "%{$search}%")
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"));
            }))
            ->when($sort === 'name', fn ($q) => $q->orderBy('name', $direction), fn ($q) => $q->latest('id'))
            ->with([
                'school:id,name,level',
                'headmasterSchool:id,headmaster_teacher_id,name,level',
                'homeroomClasses:id,school_id,teacher_id,name,academic_year',
                'homeroomClasses.school:id,name,level',
            ])
            ->paginate($this->tablePerPage($request));

        $teachers = $paginator->through(function (Teacher $teacher): array {
            $headmasterSchool = $teacher->headmasterSchool;
            /** @var SchoolClass|null $homeroomClass */
            $homeroomClass = $teacher->homeroomClasses->first();

            $roles = [];
            if ($headmasterSchool !== null) {
                $roles[] = "Kepala {$headmasterSchool->name}";
            }
            if ($homeroomClass !== null) {
                $roles[] = "Wali Kelas {$homeroomClass->name} (".($homeroomClass->school->level ?? '-').')';
            }
            $structuralRole = $roles !== [] ? implode(' • ', $roles) : null;

            return [
                'id' => $teacher->id,
                'school_id' => $teacher->school_id,
                'school_name' => $teacher->school->name ?? '-',
                'nip_nuptk' => $teacher->nip_nuptk,
                'name' => $teacher->name,
                'gender' => $teacher->gender,
                'subject_specialty' => $teacher->subject_specialty,
                'employment_status' => $teacher->employment_status,
                'phone' => $teacher->phone,
                'email' => $teacher->email,
                'status' => $teacher->status,
                'structural_role' => $structuralRole,
            ];
        })->items();

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        return Inertia::render('master/teachers', [
            'teachers' => $teachers,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['school_id', 'employment_status']),
            'schools' => $schools,
            'importLogs' => app(MasterImportService::class)->recentLogs(MasterImportService::TYPE_TEACHERS, $user),
        ]);
    }

    public function assignable(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_unless(
            $user !== null && (
                $this->auth->can($user, Permission::CLASSES_ASSIGN_HOMEROOM)
                || $this->auth->can($user, Permission::SCHOOLS_ASSIGN_HEADMASTER)
            ),
            403,
        );

        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $requestedSchoolId = $request->integer('school_id');
        $effectiveSchoolId = $scopedSchoolId ?? ($requestedSchoolId > 0 ? $requestedSchoolId : null);

        $currentTeacherId = $request->integer('current_teacher_id');
        $search = trim((string) $request->query('search', ''));

        $result = ValidatesTeacherAssignment::assignableTeachersList(
            schoolId: $effectiveSchoolId,
            search: $search,
            currentTeacherId: $currentTeacherId > 0 ? $currentTeacherId : null,
        );

        return response()->json($result);
    }

    public function store(TeacherRequest $request): RedirectResponse
    {
        $this->authorize('create', Teacher::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $teacher = Teacher::create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Guru \"{$teacher->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.guru.index');
    }

    public function update(TeacherRequest $request, Teacher $teacher): RedirectResponse
    {
        $this->authorize('update', $teacher);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $teacher->update($validated);
        app(ProfileSyncService::class)->syncToUser($teacher);
        app(ProfileSyncService::class)->syncToUser($teacher);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data guru \"{$teacher->name}\" diperbarui.",
        ]);

        return to_route('master.guru.index');
    }

    public function destroy(Teacher $teacher): RedirectResponse
    {
        $this->authorize('delete', $teacher);

        $name = $teacher->name;
        $teacher->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Guru \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.guru.index');
    }
}
