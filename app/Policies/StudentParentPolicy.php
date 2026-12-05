<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Models\StudentParent;
use App\Models\User;
use App\Services\AuthorizationService;

class StudentParentPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::PARENTS_VIEW);
    }

    public function view(User $user, StudentParent $studentParent): bool
    {
        return $this->auth->can($user, Permission::PARENTS_VIEW);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::PARENTS_MANAGE);
    }

    public function update(User $user, StudentParent $studentParent): bool
    {
        return $this->auth->can($user, Permission::PARENTS_MANAGE);
    }

    public function delete(User $user, StudentParent $studentParent): bool
    {
        return $this->auth->can($user, Permission::PARENTS_MANAGE);
    }
}
