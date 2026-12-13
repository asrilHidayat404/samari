<?php

namespace App\Http\Controllers\Master;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MasterOptionsController extends Controller
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function schools(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, false);
        $scopedSchoolId = $this->auth->effectiveRole($user) === UserRole::SUPERADMIN
            ? null
            : $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));

        $options = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->whereKey($scopedSchoolId))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nsm', 'like', "%{$search}%")
                    ->orWhere('npsn', 'like', "%{$search}%")
                    ->orWhere('level', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'level'])
            ->map(fn (School $school): array => [
                'value' => (string) $school->id,
                'label' => "{$school->level} — {$school->name}",
            ]);

        return response()->json($options);
    }

    public function classes(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, false);
        $role = $this->auth->effectiveRole($user);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));
        $schoolFilter = $request->integer('school_id');

        $options = SchoolClass::query()
            ->when($role === UserRole::TEACHER, fn ($q) => $q->whereIn('id', $this->auth->assignedClassIds($user) ?: [0]))
            ->when($role !== UserRole::TEACHER && $scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($schoolFilter > 0, fn ($q) => $q->where('school_id', $schoolFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'grade_level'])
            ->map(fn (SchoolClass $class): array => [
                'value' => (string) $class->id,
                'label' => $class->grade_level ? "{$class->name} ({$class->grade_level})" : $class->name,
            ]);

        return response()->json($options);
    }

    public function teachers(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, false);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));
        $schoolFilter = $request->integer('school_id');

        $options = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($schoolFilter > 0, fn ($q) => $q->where('school_id', $schoolFilter))
            ->when($request->boolean('unlinked'), fn ($q) => $q->whereNull('user_id'))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nip_nuptk', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('subject_specialty', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'subject_specialty'])
            ->map(fn (Teacher $teacher): array => [
                'value' => (string) $teacher->id,
                'label' => $teacher->subject_specialty ? "{$teacher->name} ({$teacher->subject_specialty})" : $teacher->name,
            ]);

        return response()->json($options);
    }

    public function subjects(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, false);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));
        $schoolFilter = $request->integer('school_id');

        $options = Subject::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($schoolFilter > 0, fn ($q) => $q->where('school_id', $schoolFilter))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'code', 'name'])
            ->map(fn (Subject $subject): array => [
                'value' => (string) $subject->id,
                'label' => "{$subject->code} — {$subject->name}",
            ]);

        return response()->json($options);
    }

    public function staff(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, false);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));
        $schoolFilter = $request->integer('school_id');

        $options = StaffMember::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($schoolFilter > 0, fn ($q) => $q->where('school_id', $schoolFilter))
            ->when($request->boolean('unlinked'), fn ($q) => $q->whereNull('user_id'))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_code', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('role_title', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'role_title'])
            ->map(fn (StaffMember $staff): array => [
                'value' => (string) $staff->id,
                'label' => $staff->role_title ? "{$staff->name} ({$staff->role_title})" : $staff->name,
            ]);

        return response()->json($options);
    }

    public function students(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, true);
        $role = $this->auth->effectiveRole($user);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));

        $options = Student::query()
            ->when($role === UserRole::TEACHER, fn ($q) => $q->whereIn('school_class_id', $this->auth->assignedClassIds($user) ?: [0]))
            ->when($role !== UserRole::TEACHER && $scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->when($request->boolean('unlinked'), fn ($q) => $q->whereNull('user_id'))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nis', 'like', "%{$search}%")
                    ->orWhere('nisn', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'nis'])
            ->map(fn (Student $student): array => [
                'value' => (string) $student->id,
                'label' => "{$student->name} — {$student->nis}",
            ]);

        return response()->json($options);
    }

    public function parents(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->authorizeOptionAccess($user, true);
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        $search = trim((string) $request->query('search', ''));

        $options = StudentParent::query()
            ->when($request->boolean('unlinked'), fn ($q) => $q->whereNull('user_id'))
            ->when(
                $scopedSchoolId !== null,
                fn ($q) => $q->where(function ($w) use ($scopedSchoolId): void {
                    $w->whereHas('students', fn ($s) => $s->where('school_id', $scopedSchoolId))
                        ->orWhereDoesntHave('students');
                }),
            )
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nik', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'phone'])
            ->map(fn (StudentParent $parent): array => [
                'value' => (string) $parent->id,
                'label' => "{$parent->name} ({$parent->phone})",
            ]);

        return response()->json($options);
    }

    private function authorizeOptionAccess(User $user, bool $manageOnly): void
    {
        $role = $this->auth->effectiveRole($user);
        $allowed = $manageOnly
            ? [UserRole::SUPERADMIN, UserRole::HEADMASTER, UserRole::STAFF]
            : [UserRole::SUPERADMIN, UserRole::HEADMASTER, UserRole::STAFF, UserRole::TEACHER];

        abort_unless(in_array($role, $allowed, true), 403);
    }
}
