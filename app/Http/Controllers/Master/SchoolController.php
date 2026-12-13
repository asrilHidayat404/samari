<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\AssignHeadmasterRequest;
use App\Http\Requests\Master\SchoolRequest;
use App\Models\School;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SchoolController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', School::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $search = $this->tableSearch($request);
        $levelFilter = (string) $request->query('level', '');
        $statusFilter = (string) $request->query('status', '');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->when($levelFilter !== '', fn ($q) => $q->where('level', $levelFilter))
            ->when($statusFilter !== '', fn ($q) => $q->where('status', $statusFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('nsm', 'like', "%{$search}%")
                    ->orWhere('npsn', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhereHas('headmaster', fn ($t) => $t->where('name', 'like', "%{$search}%"));
            }))
            ->when(in_array($sort, ['nsm', 'name'], true), fn ($q) => $q->orderBy($sort, $direction), fn ($q) => $q->latest('id'))
            ->with('headmaster:id,name,nip_nuptk')
            ->withCount(['classes', 'teachers', 'staffMembers', 'students'])
            ->paginate($this->tablePerPage($request));

        $schools = $paginator->through(fn (School $school): array => [
            'id' => $school->id,
            'nsm' => $school->nsm,
            'npsn' => $school->npsn,
            'name' => $school->name,
            'level' => $school->level,
            'headmaster_teacher_id' => $school->headmaster_teacher_id,
            'headmaster_name' => $school->headmaster?->name,
            'phone' => $school->phone,
            'email' => $school->email,
            'address' => $school->address,
            'status' => $school->status,
            'classes_count' => (int) ($school->classes_count ?? 0),
            'teachers_count' => (int) ($school->teachers_count ?? 0),
            'staff_members_count' => (int) ($school->staff_members_count ?? 0),
            'students_count' => (int) ($school->students_count ?? 0),
        ])->items();

        return Inertia::render('master/schools', [
            'schools' => $schools,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['level', 'status']),
        ]);
    }

    public function store(SchoolRequest $request): RedirectResponse
    {
        $this->authorize('create', School::class);

        $school = School::create($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Madrasah \"{$school->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.madrasah.index');
    }

    public function update(SchoolRequest $request, School $school): RedirectResponse
    {
        $this->authorize('update', $school);

        $school->update($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data madrasah \"{$school->name}\" diperbarui.",
        ]);

        return to_route('master.madrasah.index');
    }

    public function assignHeadmaster(AssignHeadmasterRequest $request, School $school): RedirectResponse
    {
        $this->authorize('assignHeadmaster', $school);

        /** @var int|null $teacherId */
        $teacherId = $request->validated()['teacher_id'] ?? null;
        $school->update(['headmaster_teacher_id' => $teacherId]);

        $teacher = $teacherId !== null ? Teacher::query()->find($teacherId) : null;
        $message = $teacher !== null
            ? "Kepala madrasah berhasil ditetapkan: {$teacher->name}."
            : "Kepala madrasah untuk \"{$school->name}\" telah dilepas.";

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $message,
        ]);

        return to_route('master.madrasah.index');
    }

    public function destroy(School $school): RedirectResponse
    {
        $this->authorize('delete', $school);

        $name = $school->name;
        $school->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Madrasah \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.madrasah.index');
    }
}
