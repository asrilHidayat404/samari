<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;

class TeacherPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::TEACHERS_VIEW);
    }

    public function view(User $user, Teacher $teacher): bool
    {
        if (! $this->auth->can($user, Permission::TEACHERS_VIEW)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $teacher->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::TEACHERS_MANAGE);
    }

    public function update(User $user, Teacher $teacher): bool
    {
        if (! $this->auth->can($user, Permission::TEACHERS_MANAGE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $teacher->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, Teacher $teacher): bool
    {
        return $this->update($user, $teacher);
    }
}
