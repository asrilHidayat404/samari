<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\School;
use App\Models\User;
use App\Services\AuthorizationService;

class SchoolPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::SCHOOLS_VIEW);
    }

    public function view(User $user, School $school): bool
    {
        if (! $this->auth->can($user, Permission::SCHOOLS_VIEW)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $school->id === $this->auth->resolvedSchoolId($user);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::SCHOOLS_CREATE);
    }

    public function update(User $user, School $school): bool
    {
        if (! $this->auth->can($user, Permission::SCHOOLS_UPDATE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $school->id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, School $school): bool
    {
        return $this->auth->can($user, Permission::SCHOOLS_DELETE);
    }

    public function assignHeadmaster(User $user, School $school): bool
    {
        return $this->auth->can($user, Permission::SCHOOLS_ASSIGN_HEADMASTER);
    }
}
