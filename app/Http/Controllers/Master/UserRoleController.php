<?php

namespace App\Http\Controllers\Master;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\UserRoleRequest;
use App\Models\School;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\ProfileSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class UserRoleController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(
        private readonly AuthorizationService $auth,
        private readonly ProfileSyncService $profileSync,
    ) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permission::USERS_MANAGE->value);

        $search = $this->tableSearch($request);
        $roleFilter = (string) $request->query('role', '');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = User::query()
            ->when($roleFilter !== '', fn ($q) => $q->where('role', $roleFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('teacher', fn ($t) => $t->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('student', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('staffMember', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('studentParent', fn ($p) => $p->where('name', 'like', "%{$search}%"));
            }))
            ->when($sort === 'name', fn ($q) => $q->orderBy('name', $direction), fn ($q) => $q->latest('id'))
            ->with([
                'school:id,name,level',
                'teacher:id,user_id,school_id,name,nip_nuptk',
                'teacher.headmasterSchool:id,headmaster_teacher_id,name',
                'student:id,user_id,school_id,name,nis',
                'staffMember:id,user_id,school_id,name,role_title',
                'studentParent:id,user_id,name,phone',
            ])
            ->paginate($this->tablePerPage($request));

        $users = $paginator->through(function (User $user): array {
            $effectiveRole = $this->auth->effectiveRole($user);
            $resolvedSchoolId = $this->auth->resolvedSchoolId($user);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => ($user->role ?? UserRole::STUDENT)->value,
                'effective_role' => $effectiveRole->value,
                'role_label' => $effectiveRole->label(),
                'school_id' => $resolvedSchoolId,
                'school_name' => $user->school->name ?? (
                    $resolvedSchoolId !== null
                        ? (string) (School::query()->whereKey($resolvedSchoolId)->value('name') ?? '-')
                        : 'Lintas Semua Unit'
                ),
                'teacher_id' => $user->teacher?->id,
                'teacher_name' => $user->teacher?->name,
                'student_id' => $user->student?->id,
                'student_name' => $user->student?->name,
                'staff_member_id' => $user->staffMember?->id,
                'staff_member_name' => $user->staffMember?->name,
                'student_parent_id' => $user->studentParent?->id,
                'student_parent_name' => $user->studentParent?->name,
                'created_at' => $user->created_at?->format('d/m/Y') ?? '-',
            ];
        })->items();

        $schools = School::query()
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        $teachers = Teacher::query()
            ->with('school:id,level')
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'user_id', 'name', 'nip_nuptk'])
            ->map(fn (Teacher $teacher): array => [
                'id' => $teacher->id,
                'school_id' => $teacher->school_id,
                'user_id' => $teacher->user_id,
                'label' => "{$teacher->name} (".($teacher->school->level ?? '-').')',
            ]);

        $students = Student::query()
            ->with('school:id,level')
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'user_id', 'name', 'nis'])
            ->map(fn (Student $student): array => [
                'id' => $student->id,
                'school_id' => $student->school_id,
                'user_id' => $student->user_id,
                'label' => "{$student->name} — {$student->nis} (".($student->school->level ?? '-').')',
            ]);

        $staffMembers = StaffMember::query()
            ->with('school:id,level')
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'school_id', 'user_id', 'name', 'role_title'])
            ->map(fn (StaffMember $staff): array => [
                'id' => $staff->id,
                'school_id' => $staff->school_id,
                'user_id' => $staff->user_id,
                'label' => "{$staff->name} — {$staff->role_title} (".($staff->school->level ?? '-').')',
            ]);

        $studentParents = StudentParent::query()
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'user_id', 'name', 'phone'])
            ->map(fn (StudentParent $parent): array => [
                'id' => $parent->id,
                'school_id' => null,
                'user_id' => $parent->user_id,
                'label' => "{$parent->name} ({$parent->phone})",
            ]);

        return Inertia::render('master/users', [
            'users' => $users,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['role']),
            'roles' => UserRole::options(),
            'schools' => $schools,
            'teachers' => $teachers,
            'students' => $students,
            'staffMembers' => $staffMembers,
            'studentParents' => $studentParents,
        ]);
    }

    public function store(UserRoleRequest $request): RedirectResponse
    {
        Gate::authorize(Permission::USERS_MANAGE->value);

        $validated = $request->validated();
        /** @var string $roleValue */
        $roleValue = $validated['role'];
        $role = UserRole::from($roleValue);

        $managedUser = DB::transaction(function () use ($validated, $role): User {
            /** @var User $user */
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'role' => $role,
                'school_id' => $role === UserRole::SUPERADMIN ? null : ($validated['school_id'] ?? null),
                'password' => $validated['password'],
                'email_verified_at' => now(),
            ]);

            $this->syncLinkedProfile(
                $user,
                $role,
                isset($validated['teacher_id']) ? (int) $validated['teacher_id'] : null,
                isset($validated['student_id']) ? (int) $validated['student_id'] : null,
                isset($validated['staff_member_id']) ? (int) $validated['staff_member_id'] : null,
                isset($validated['student_parent_id']) ? (int) $validated['student_parent_id'] : null,
            );

            $this->profileSync->syncFromUser($user);

            return $user;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Akun \"{$managedUser->name}\" ({$role->label()}) berhasil dibuat.",
        ]);

        return to_route('master.users.index');
    }

    public function update(UserRoleRequest $request, User $managedUser): RedirectResponse
    {
        Gate::authorize(Permission::USERS_MANAGE->value);

        $validated = $request->validated();
        /** @var string $roleValue */
        $roleValue = $validated['role'];
        $role = UserRole::from($roleValue);

        DB::transaction(function () use ($managedUser, $validated, $role): void {
            $payload = [
                'name' => $validated['name'],
                'email' => $validated['email'],
                'role' => $role,
                'school_id' => $role === UserRole::SUPERADMIN ? null : ($validated['school_id'] ?? null),
            ];

            if (! empty($validated['password'])) {
                $payload['password'] = $validated['password'];
            }

            $managedUser->update($payload);

            $this->syncLinkedProfile(
                $managedUser,
                $role,
                isset($validated['teacher_id']) ? (int) $validated['teacher_id'] : null,
                isset($validated['student_id']) ? (int) $validated['student_id'] : null,
                isset($validated['staff_member_id']) ? (int) $validated['staff_member_id'] : null,
                isset($validated['student_parent_id']) ? (int) $validated['student_parent_id'] : null,
            );

            $this->profileSync->syncFromUser($managedUser);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Role & data akun \"{$managedUser->name}\" berhasil diperbarui.",
        ]);

        return to_route('master.users.index');
    }

    public function destroy(Request $request, User $managedUser): RedirectResponse
    {
        Gate::authorize(Permission::USERS_MANAGE->value);

        if ($managedUser->id === $request->user()?->id) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Akun yang sedang dipakai tidak dapat dihapus.',
            ]);

            return to_route('master.users.index');
        }

        $name = $managedUser->name;
        DB::transaction(function () use ($managedUser): void {
            $this->unlinkAllProfiles($managedUser);
            $managedUser->delete();
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Akun \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.users.index');
    }

    private function syncLinkedProfile(
        User $user,
        UserRole $role,
        ?int $teacherId,
        ?int $studentId,
        ?int $staffMemberId,
        ?int $studentParentId,
    ): void {
        $this->unlinkAllProfiles($user);

        if (in_array($role, [UserRole::TEACHER, UserRole::HEADMASTER], true)) {
            if ($teacherId !== null) {
                $teacher = Teacher::query()->find($teacherId);
                if ($teacher !== null) {
                    $teacher->update(['user_id' => $user->id]);
                    if ($user->school_id === null) {
                        $user->update(['school_id' => $teacher->school_id]);
                    }
                }
            }

            return;
        }

        if ($role === UserRole::STUDENT) {
            if ($studentId !== null) {
                $student = Student::query()->find($studentId);
                if ($student !== null) {
                    $student->update(['user_id' => $user->id]);
                    $user->update(['school_id' => $student->school_id]);
                }
            }

            return;
        }

        if ($role === UserRole::STAFF && $staffMemberId !== null) {
            $staffMember = StaffMember::query()->find($staffMemberId);
            if ($staffMember !== null) {
                $staffMember->update(['user_id' => $user->id]);
                if ($user->school_id === null) {
                    $user->update(['school_id' => $staffMember->school_id]);
                }
            }

            return;
        }

        if ($role === UserRole::STUDENT_PARENT && $studentParentId !== null) {
            $studentParent = StudentParent::query()->find($studentParentId);
            if ($studentParent !== null) {
                $studentParent->update(['user_id' => $user->id]);
            }
        }
    }

    private function unlinkAllProfiles(User $user): void
    {
        Teacher::query()->where('user_id', $user->id)->update(['user_id' => null]);
        Student::query()->where('user_id', $user->id)->update(['user_id' => null]);
        StaffMember::query()->where('user_id', $user->id)->update(['user_id' => null]);
        StudentParent::query()->where('user_id', $user->id)->update(['user_id' => null]);
    }
}
