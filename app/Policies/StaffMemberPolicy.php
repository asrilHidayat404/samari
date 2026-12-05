<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\StaffMember;
use App\Models\User;
use App\Services\AuthorizationService;

class StaffMemberPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::STAFF_VIEW);
    }

    public function view(User $user, StaffMember $staffMember): bool
    {
        if (! $this->auth->can($user, Permission::STAFF_VIEW)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $staffMember->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::STAFF_MANAGE);
    }

    public function update(User $user, StaffMember $staffMember): bool
    {
        if (! $this->auth->can($user, Permission::STAFF_MANAGE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $staffMember->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, StaffMember $staffMember): bool
    {
        return $this->update($user, $staffMember);
    }
}
