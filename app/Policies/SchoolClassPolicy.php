<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\SchoolClass;
use App\Models\User;
use App\Services\AuthorizationService;

class SchoolClassPolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::CLASSES_VIEW);
    }

    public function view(User $user, SchoolClass $schoolClass): bool
    {
        if (! $this->auth->can($user, Permission::CLASSES_VIEW)) {
            return false;
        }

        $role = $this->auth->effectiveRole($user);
        if ($role === UserRole::SUPERADMIN) {
            return true;
        }

        if (in_array($role, [UserRole::HEADMASTER, UserRole::STAFF], true)) {
            return $schoolClass->school_id === $this->auth->resolvedSchoolId($user);
        }

        if ($role === UserRole::TEACHER) {
            return in_array($schoolClass->id, $this->auth->assignedClassIds($user), true);
        }

        return false;
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::CLASSES_MANAGE);
    }

    public function update(User $user, SchoolClass $schoolClass): bool
    {
        if (! $this->auth->can($user, Permission::CLASSES_MANAGE)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $schoolClass->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, SchoolClass $schoolClass): bool
    {
        return $this->update($user, $schoolClass);
    }

    public function assignHomeroom(User $user, SchoolClass $schoolClass): bool
    {
        if (! $this->auth->can($user, Permission::CLASSES_ASSIGN_HOMEROOM)) {
            return false;
        }

        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return true;
        }

        return $schoolClass->school_id === $this->auth->resolvedSchoolId($user);
    }
}
