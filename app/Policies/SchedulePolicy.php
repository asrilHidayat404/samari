<?php

namespace App\Policies;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Models\Schedule;
use App\Models\User;
use App\Services\AuthorizationService;

class SchedulePolicy
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function viewAny(User $user): bool
    {
        return $this->auth->can($user, Permission::SCHEDULES_VIEW);
    }

    public function create(User $user): bool
    {
        return $this->auth->can($user, Permission::SCHEDULES_MANAGE);
    }

    public function update(User $user, Schedule $schedule): bool
    {
        if (! $this->auth->can($user, Permission::SCHEDULES_MANAGE)) {
            return false;
        }

        $role = $this->auth->effectiveRole($user);
        if ($role === UserRole::SUPERADMIN) {
            return true;
        }

        if ($role === UserRole::TEACHER) {
            $assignedClassIds = $this->auth->assignedClassIds($user);
            $teacherId = $user->teacher?->id;

            return in_array($schedule->school_class_id, $assignedClassIds, true)
                || ($teacherId !== null && $schedule->teacher_id === $teacherId);
        }

        return $schedule->school_id === $this->auth->resolvedSchoolId($user);
    }

    public function delete(User $user, Schedule $schedule): bool
    {
        return $this->update($user, $schedule);
    }
}
