<?php

namespace App\Services;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\User;

class AuthorizationService
{
    public function effectiveRole(User $user): UserRole
    {
        $baseRole = $user->role ?? UserRole::STUDENT;

        if ($baseRole === UserRole::SUPERADMIN) {
            return UserRole::SUPERADMIN;
        }

        if ($baseRole === UserRole::TEACHER) {
            $teacher = $user->teacher;
            if ($teacher !== null && School::query()->where('headmaster_teacher_id', $teacher->id)->exists()) {
                return UserRole::HEADMASTER;
            }
        }

        return $baseRole;
    }

    public function resolvedSchoolId(User $user): ?int
    {
        if ($this->effectiveRole($user) === UserRole::SUPERADMIN) {
            return null;
        }

        $teacher = $user->teacher;
        if ($teacher !== null) {
            $headmasterSchoolId = School::query()
                ->where('headmaster_teacher_id', $teacher->id)
                ->value('id');

            if ($headmasterSchoolId !== null) {
                return (int) $headmasterSchoolId;
            }

            return $teacher->school_id;
        }

        $student = $user->student;
        if ($student !== null) {
            return $student->school_id;
        }

        $staff = $user->staffMember;
        if ($staff !== null) {
            return $staff->school_id;
        }

        return $user->school_id;
    }

    /**
     * @return array<int, int>
     */
    public function assignedClassIds(User $user): array
    {
        $teacher = $user->teacher;
        if ($teacher === null) {
            return [];
        }

        return SchoolClass::query()
            ->where('teacher_id', $teacher->id)
            ->pluck('id')
            ->map(fn (mixed $id): int => (int) $id)
            ->values()
            ->all();
    }

    /**
     * @return list<string>
     */
    public function permissions(User $user): array
    {
        $role = $this->effectiveRole($user);

        if ($role === UserRole::SUPERADMIN) {
            return array_map(
                fn (Permission $permission): string => $permission->value,
                Permission::cases(),
            );
        }

        $permissions = match ($role) {
            UserRole::HEADMASTER => [
                Permission::DASHBOARD_VIEW,
                Permission::DASHBOARD_MATRIX,
                Permission::SCHOOLS_VIEW,
                Permission::SCHOOLS_UPDATE,
                Permission::CLASSES_VIEW,
                Permission::CLASSES_MANAGE,
                Permission::CLASSES_ASSIGN_HOMEROOM,
                Permission::TEACHERS_VIEW,
                Permission::TEACHERS_MANAGE,
                Permission::TEACHERS_IMPORT,
                Permission::STUDENTS_VIEW,
                Permission::STUDENTS_MANAGE,
                Permission::STUDENTS_IMPORT,
                Permission::SUBJECTS_VIEW,
                Permission::SUBJECTS_MANAGE,
            ],
            UserRole::TEACHER => [
                Permission::DASHBOARD_VIEW,
                Permission::CLASSES_VIEW,
                Permission::STUDENTS_VIEW,
                Permission::SUBJECTS_VIEW,
                Permission::SCHEDULES_VIEW,
                Permission::ATTENDANCE_VIEW,
                Permission::ATTENDANCE_MANAGE,
            ],
            UserRole::STAFF => [
                Permission::DASHBOARD_VIEW,
                Permission::DASHBOARD_MATRIX,
                Permission::CLASSES_VIEW,
                Permission::CLASSES_MANAGE,
                Permission::CLASSES_ASSIGN_HOMEROOM,
                Permission::TEACHERS_VIEW,
                Permission::TEACHERS_MANAGE,
                Permission::TEACHERS_IMPORT,
                Permission::STAFF_VIEW,
                Permission::STAFF_MANAGE,
                Permission::STAFF_IMPORT,
                Permission::STUDENTS_VIEW,
                Permission::STUDENTS_MANAGE,
                Permission::STUDENTS_IMPORT,
                Permission::PARENTS_VIEW,
                Permission::PARENTS_MANAGE,
                Permission::SUBJECTS_VIEW,
                Permission::SUBJECTS_MANAGE,
                Permission::ROOMS_MANAGE,
                Permission::ADMISSIONS_MANAGE,
                Permission::LETTERS_MANAGE,
                Permission::FINANCE_MANAGE,
                Permission::SCHEDULES_VIEW,
                Permission::SCHEDULES_MANAGE,
                Permission::ATTENDANCE_VIEW,
            ],
            UserRole::STUDENT => [
                Permission::DASHBOARD_VIEW,
                Permission::STUDENT_PORTAL_VIEW,
                Permission::SCHEDULES_VIEW,
            ],
            UserRole::STUDENT_PARENT => [
                Permission::DASHBOARD_VIEW,
                Permission::SCHEDULES_VIEW,
            ],
        };

        // Headmaster who also acts as a homeroom teacher retains teaching module access.
        if ($role === UserRole::HEADMASTER && $this->assignedClassIds($user) !== []) {
            $permissions = [
                ...$permissions,
                Permission::SCHEDULES_VIEW,
                Permission::ATTENDANCE_VIEW,
                Permission::ATTENDANCE_MANAGE,
            ];
        }

        return array_values(array_unique(array_map(
            fn (Permission $permission): string => $permission->value,
            $permissions,
        )));
    }

    public function can(User $user, Permission $permission): bool
    {
        return in_array($permission->value, $this->permissions($user), true);
    }

    /**
     * @return array{
     *     role: string,
     *     base_role: string,
     *     role_label: string,
     *     school_id: int|null,
     *     school_name: string|null,
     *     permissions: list<string>,
     * }
     */
    public function frontendPayload(User $user): array
    {
        $effectiveRole = $this->effectiveRole($user);
        $schoolId = $this->resolvedSchoolId($user);
        $schoolName = $schoolId !== null
            ? School::query()->whereKey($schoolId)->value('name')
            : null;

        return [
            'role' => $effectiveRole->value,
            'base_role' => ($user->role ?? UserRole::STUDENT)->value,
            'role_label' => $effectiveRole->label(),
            'school_id' => $schoolId,
            'school_name' => $schoolName !== null ? (string) $schoolName : null,
            'permissions' => $this->permissions($user),
        ];
    }
}
