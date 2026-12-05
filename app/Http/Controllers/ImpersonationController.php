<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ImpersonationController extends Controller
{
    public const STACK_SESSION_KEY = 'impersonation_stack';

    public function __construct(private readonly AuthorizationService $auth) {}

    public function users(Request $request): JsonResponse
    {
        $currentUser = $this->resolveCurrentImpersonator($request);
        $currentRole = $this->auth->effectiveRole($currentUser);
        $scopedSchoolId = $currentRole === UserRole::SUPERADMIN
            ? null
            : $this->auth->resolvedSchoolId($currentUser);

        $search = trim((string) $request->query('search', ''));
        $excludedIds = [...$this->getStack($request), $currentUser->id];

        $users = User::query()
            ->whereNotIn('id', $excludedIds)
            ->when($search !== '', function ($q) use ($search): void {
                $like = '%'.$search.'%';
                $q->where(function ($sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like);
                });
            })
            ->with([
                'school:id,name',
                'teacher:id,user_id,school_id',
                'teacher.school:id,name',
                'teacher.headmasterSchool:id,headmaster_teacher_id,name',
                'staffMember:id,user_id,school_id',
                'staffMember.school:id,name',
                'student:id,user_id,school_id',
                'student.school:id,name',
            ])
            ->orderBy('name')
            ->limit(100)
            ->get()
            ->filter(function (User $user) use ($currentRole, $scopedSchoolId): bool {
                if ($currentRole === UserRole::SUPERADMIN) {
                    return true;
                }

                if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
                    return false;
                }

                return $scopedSchoolId !== null
                    && $this->auth->resolvedSchoolId($user) === $scopedSchoolId;
            })
            ->take(50)
            ->map(function (User $user): array {
                $effectiveRole = $this->auth->effectiveRole($user);
                $schoolName = $user->teacher->headmasterSchool->name
                    ?? $user->teacher->school->name
                    ?? $user->staffMember->school->name
                    ?? $user->student->school->name
                    ?? $user->school?->name;

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $effectiveRole->value,
                    'role_label' => $effectiveRole->label(),
                    'school_name' => $schoolName,
                ];
            })
            ->values();

        return response()->json([
            'users' => $users,
        ]);
    }

    public function start(Request $request, User $managedUser): RedirectResponse
    {
        $currentUser = $this->resolveCurrentImpersonator($request);
        abort_if($managedUser->id === $currentUser->id, 422, 'Tidak dapat login sebagai akun sendiri.');

        $currentRole = $this->auth->effectiveRole($currentUser);
        if ($currentRole !== UserRole::SUPERADMIN) {
            abort_if(
                $this->auth->effectiveRole($managedUser) === UserRole::SUPERADMIN,
                403,
                'Anda tidak dapat login sebagai Superadmin.',
            );

            $scopedSchoolId = $this->auth->resolvedSchoolId($currentUser);
            abort_if(
                $scopedSchoolId === null || $this->auth->resolvedSchoolId($managedUser) !== $scopedSchoolId,
                403,
                'Anda hanya dapat login sebagai akun pada unit madrasah Anda.',
            );
        }

        $stack = $this->getStack($request);
        $stack[] = $currentUser->id;

        $request->session()->put(self::STACK_SESSION_KEY, $stack);
        Auth::login($managedUser);
        $request->session()->regenerate();

        $effectiveRole = $this->auth->effectiveRole($managedUser);

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => "Sekarang login sebagai {$managedUser->name} ({$effectiveRole->label()}).",
        ]);

        return to_route('dashboard');
    }

    public function leave(Request $request): RedirectResponse
    {
        $stack = $this->getStack($request);
        $previousUserId = array_pop($stack);
        abort_if($previousUserId === null, 403);

        $previousUser = User::query()->find($previousUserId);
        abort_if($previousUser === null, 403);

        if ($stack === []) {
            $request->session()->forget(self::STACK_SESSION_KEY);
        } else {
            $request->session()->put(self::STACK_SESSION_KEY, $stack);
        }

        Auth::login($previousUser);
        $request->session()->regenerate();

        $previousRole = $this->auth->effectiveRole($previousUser);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Kembali ke akun {$previousUser->name} ({$previousRole->label()}).",
        ]);

        if ($stack === [] && $previousRole === UserRole::SUPERADMIN) {
            return to_route('master.users.index');
        }

        return to_route('dashboard');
    }

    private function resolveCurrentImpersonator(Request $request): User
    {
        /** @var User|null $currentUser */
        $currentUser = $request->user();
        abort_if($currentUser === null, 403);

        $role = $this->auth->effectiveRole($currentUser);
        abort_if(! in_array($role, [UserRole::SUPERADMIN, UserRole::STAFF], true), 403);

        return $currentUser;
    }

    /**
     * @return list<int>
     */
    private function getStack(Request $request): array
    {
        $raw = $request->session()->get(self::STACK_SESSION_KEY, []);
        if (! is_array($raw)) {
            return [];
        }

        return array_values(array_map(
            fn (mixed $id): int => (int) $id,
            array_filter($raw, is_numeric(...)),
        ));
    }
}
