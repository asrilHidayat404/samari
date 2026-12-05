<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\Subject;
use App\Models\User;
use App\Services\AuthorizationService;

class SubjectPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::SUBJECTS_VIEW);
    }

    public function view(User $user, Subject $subject): bool
    {
        if (! $this->auth->can($user, Permission::SUBJECTS_VIEW)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $subject->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::SUBJECTS_MANAGE);
    }

    public function update(User $user, Subject $subject): bool
    {
        if (! $this->auth->can($user, Permission::SUBJECTS_MANAGE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $subject->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, Subject $subject): bool
    {
        return $this->update($user, $subject);
    }
}
