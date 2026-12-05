<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\Student;
use App\Models\User;
use App\Services\AuthorizationService;

class StudentPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::STUDENTS_VIEW);
    }

    public function view(User $user, Student $student): bool
    {
        $role = $this->auth->effectiveRole($user);

        if ($role === UserRole::SUPERADMIN) {
            return true;
        }

        if ($role === UserRole::HEADMASTER || $role === UserRole::STAFF) {
            return $this->auth->can($user, Permission::STUDENTS_VIEW)
                && $student->school_id === $this->auth->resolvedSchoolId($user);
        }

        if ($role === UserRole::TEACHER) {
            return $this->auth->can($user, Permission::STUDENTS_VIEW)
                && $student->school_class_id !== null
                && in_array($student->school_class_id, $this->auth->assignedClassIds($user), true);
        }

        return $student->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::STUDENTS_MANAGE);
    }

    public function update(User $user, Student $student): bool
    {
        if (! $this->auth->can($user, Permission::STUDENTS_MANAGE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $student->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, Student $student): bool
    {
        return $this->update($user, $student);
    }
}
