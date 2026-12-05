<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\StaffMemberRequest;
use App\Models\School;
use App\Models\StaffMember;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\MasterImportService;
use App\Services\ProfileSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffMemberController extends Controller
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', StaffMember::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $staffMembers = StaffMember::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->with('school:id,name,level')
            ->latest('id')
            ->get()
            ->map(fn (StaffMember $staff): array => [
                'id' => $staff->id,
                'school_id' => $staff->school_id,
                'school_name' => $staff->school->name ?? '-',
                'employee_code' => $staff->employee_code,
                'name' => $staff->name,
                'gender' => $staff->gender,
                'role_title' => $staff->role_title,
                'employment_status' => $staff->employment_status,
                'phone' => $staff->phone,
                'email' => $staff->email,
                'status' => $staff->status,
            ]);

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->whereKey($scopedSchoolId))
            ->orderBy('name')
            ->get(['id', 'name', 'level']);

        return Inertia::render('master/staff', [
            'staffMembers' => $staffMembers,
            'schools' => $schools,
            'importLogs' => app(MasterImportService::class)->recentLogs(MasterImportService::TYPE_STAFF, $user),
        ]);
    }

    public function store(StaffMemberRequest $request): RedirectResponse
    {
        $this->authorize('create', StaffMember::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $staff = StaffMember::create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Staff \"{$staff->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.staff.index');
    }

    public function update(StaffMemberRequest $request, StaffMember $staffMember): RedirectResponse
    {
        $this->authorize('update', $staffMember);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $staffMember->update($validated);
        app(ProfileSyncService::class)->syncToUser($staffMember);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data staff \"{$staffMember->name}\" diperbarui.",
        ]);

        return to_route('master.staff.index');
    }

    public function destroy(StaffMember $staffMember): RedirectResponse
    {
        $this->authorize('delete', $staffMember);

        $name = $staffMember->name;
        $staffMember->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Staff \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.staff.index');
    }
}
