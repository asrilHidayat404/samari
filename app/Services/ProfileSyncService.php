<?php

namespace App\Services;

use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use App\Models\User;

class ProfileSyncService
{
    public function syncFromUser(User $user): void
    {
        $user->loadMissing(['teacher', 'staffMember', 'student', 'studentParent']);

        if ($user->teacher !== null) {
            $user->teacher->update([
                'name' => $user->name,
                'email' => $user->email,
            ]);
        }

        if ($user->staffMember !== null) {
            $user->staffMember->update([
                'name' => $user->name,
                'email' => $user->email,
            ]);
        }

        if ($user->studentParent !== null) {
            $user->studentParent->update([
                'name' => $user->name,
                'email' => $user->email,
            ]);
        }

        if ($user->student !== null) {
            $user->student->update([
                'name' => $user->name,
            ]);
        }
    }

    public function syncToUser(Teacher|StaffMember|Student|StudentParent $profile): void
    {
        if ($profile->user_id === null) {
            return;
        }

        $user = User::query()->find($profile->user_id);
        if ($user === null) {
            return;
        }

        $payload = ['name' => $profile->name];

        if (! $profile instanceof Student) {
            $email = trim((string) ($profile->email ?? ''));
            if (
                $email !== ''
                && User::query()
                    ->where('email', $email)
                    ->where('id', '!=', $user->id)
                    ->doesntExist()
            ) {
                $payload['email'] = $email;
            }
        }

        $user->update($payload);
    }
}
