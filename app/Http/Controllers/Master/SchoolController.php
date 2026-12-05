<?php

namespace App\Http\Controllers\Master;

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
    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', School::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('id', $scopedSchoolId))
            ->with('headmaster:id,name,nip_nuptk')
            ->withCount(['classes', 'teachers', 'staffMembers', 'students'])
            ->latest('id')
            ->get()
            ->map(fn (School $school): array => [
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
            ]);

        return Inertia::render('master/schools', [
            'schools' => $schools,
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
