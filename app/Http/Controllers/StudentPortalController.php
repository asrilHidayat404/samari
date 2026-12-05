<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class StudentPortalController extends Controller
{
    public function profile(Request $request): Response
    {
        Gate::authorize(Permission::STUDENT_PORTAL_VIEW->value);

        /** @var User $user */
        $user = $request->user();
        /** @var Student|null $student */
        $student = $user->student()
            ->with([
                'school:id,name,level,nsm,npsn,phone,email,address',
                'schoolClass:id,name,code,grade_level,academic_year,teacher_id',
                'schoolClass.homeroomTeacher:id,name,phone',
                'studentParents',
            ])
            ->first();

        return Inertia::render('portal/student-profile', [
            'student' => $student !== null ? [
                'id' => $student->id,
                'nis' => $student->nis,
                'nisn' => $student->nisn,
                'nik' => $student->nik,
                'name' => $student->name,
                'gender' => $student->gender,
                'birth_place' => $student->birth_place,
                'birth_date' => $student->birth_date?->format('d/m/Y'),
                'entry_year' => $student->entry_year,
                'address' => $student->address,
                'status' => $student->status,
                'school_name' => $student->school->name ?? '-',
                'school_level' => $student->school->level ?? '-',
                'class_name' => $student->schoolClass->name ?? 'Belum ditempatkan',
                'homeroom_teacher' => $student->schoolClass?->homeroomTeacher?->name,
                'parents' => $student->studentParents
                    ->map(fn (StudentParent $parent): array => [
                        'id' => $parent->id,
                        'name' => $parent->name,
                        'phone' => $parent->phone,
                        'occupation' => $parent->occupation,
                        'relationship' => (string) ($parent->pivot?->getAttribute('relationship') ?? 'Wali'),
                        'is_primary' => (bool) ($parent->pivot?->getAttribute('is_primary') ?? false),
                    ])
                    ->values()
                    ->all(),
            ] : null,
        ]);
    }

    public function classroom(Request $request): Response
    {
        Gate::authorize(Permission::STUDENT_PORTAL_VIEW->value);

        /** @var User $user */
        $user = $request->user();
        /** @var Student|null $student */
        $student = $user->student()
            ->with([
                'school.headmaster:id,name,phone',
                'schoolClass.homeroomTeacher:id,name,phone,subject_specialty',
            ])
            ->first();

        $school = $student?->school;
        $schoolClass = $student?->schoolClass;
        $classmatesCount = $schoolClass !== null
            ? $schoolClass->students()->where('status', 'Aktif')->count()
            : 0;

        return Inertia::render('portal/student-classroom', [
            'studentName' => $student !== null ? $student->name : $user->name,
            'school' => $school !== null ? [
                'name' => $school->name,
                'level' => $school->level,
                'nsm' => $school->nsm,
                'npsn' => $school->npsn,
                'phone' => $school->phone,
                'email' => $school->email,
                'address' => $school->address,
                'status' => $school->status,
                'headmaster_name' => $school->headmaster?->name,
            ] : null,
            'schoolClass' => $schoolClass !== null ? [
                'code' => $schoolClass->code,
                'name' => $schoolClass->name,
                'grade_level' => $schoolClass->grade_level,
                'academic_year' => $schoolClass->academic_year,
                'capacity' => $schoolClass->capacity,
                'students_count' => $classmatesCount,
                'homeroom_teacher' => $schoolClass->homeroomTeacher?->name,
                'homeroom_phone' => $schoolClass->homeroomTeacher?->phone,
                'homeroom_subject' => $schoolClass->homeroomTeacher?->subject_specialty,
            ] : null,
        ]);
    }
}
