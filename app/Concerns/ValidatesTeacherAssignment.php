<?php

namespace App\Concerns;

use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Teacher;
use Closure;

trait ValidatesTeacherAssignment
{
    protected function validateTeacherForHeadmaster(
        int $teacherId,
        ?int $ignoreSchoolId,
        Closure $fail,
    ): void {
        $otherSchool = School::query()
            ->where('headmaster_teacher_id', $teacherId)
            ->when($ignoreSchoolId !== null, fn ($q) => $q->where('id', '!=', $ignoreSchoolId))
            ->first();

        if ($otherSchool !== null) {
            $fail("Guru tersebut sudah menjabat sebagai Kepala {$otherSchool->name}.");
        }
    }

    protected function validateTeacherForHomeroom(
        int $teacherId,
        string $academicYear,
        ?int $ignoreClassId,
        Closure $fail,
    ): void {
        $otherClass = SchoolClass::query()
            ->with('school:id,name')
            ->where('teacher_id', $teacherId)
            ->where('academic_year', $academicYear)
            ->when($ignoreClassId !== null, fn ($q) => $q->where('id', '!=', $ignoreClassId))
            ->first();

        if ($otherClass !== null) {
            $schoolName = $otherClass->school->name ?? '-';
            $fail("Guru tersebut sudah menjabat sebagai Wali Kelas {$otherClass->name} ({$schoolName}).");
        }
    }

    /**
     * Build the filtered teacher list with structural role metadata for Assign dialogs.
     *
     * @return array{
     *     teachers: array<int, array{
     *         id: int,
     *         school_id: int,
     *         school_name: string,
     *         school_level: string,
     *         nip_nuptk: string|null,
     *         name: string,
     *         subject_specialty: string,
     *         headmaster_school_id: int|null,
     *         headmaster_school_name: string|null,
     *         homeroom_class_id: int|null,
     *         homeroom_class_name: string|null,
     *         homeroom_academic_year: string|null,
     *     }>,
     *     total: int,
     * }
     */
    public static function assignableTeachersList(
        ?int $schoolId = null,
        string $search = '',
        ?int $currentTeacherId = null,
        int $limit = 100,
    ): array {
        $baseQuery = Teacher::query()
            ->where('status', 'Aktif')
            ->when($schoolId !== null, fn ($q) => $q->where('school_id', $schoolId))
            ->when($search !== '', function ($q) use ($search): void {
                $like = '%'.$search.'%';
                $q->where(function ($sub) use ($like): void {
                    $sub->where('name', 'like', $like)
                        ->orWhere('nip_nuptk', 'like', $like)
                        ->orWhere('subject_specialty', 'like', $like);
                });
            });

        $total = (clone $baseQuery)->count();

        $teachers = $baseQuery
            ->with([
                'school:id,name,level',
                'headmasterSchool:id,headmaster_teacher_id,name,level',
                'homeroomClasses:id,school_id,teacher_id,name,academic_year',
                'homeroomClasses.school:id,name,level',
            ])
            ->when(
                $currentTeacherId !== null,
                fn ($q) => $q->orderByRaw('CASE WHEN id = ? THEN 0 ELSE 1 END', [$currentTeacherId]),
            )
            ->orderBy('name')
            ->limit($limit)
            ->get()
            ->map(function (Teacher $teacher): array {
                $headmasterSchool = $teacher->headmasterSchool;
                /** @var SchoolClass|null $homeroomClass */
                $homeroomClass = $teacher->homeroomClasses->first();

                return [
                    'id' => $teacher->id,
                    'school_id' => $teacher->school_id,
                    'school_name' => $teacher->school->name ?? '-',
                    'school_level' => $teacher->school->level ?? '-',
                    'nip_nuptk' => $teacher->nip_nuptk,
                    'name' => $teacher->name,
                    'subject_specialty' => $teacher->subject_specialty,
                    'headmaster_school_id' => $headmasterSchool?->id,
                    'headmaster_school_name' => $headmasterSchool?->name,
                    'homeroom_class_id' => $homeroomClass?->id,
                    'homeroom_class_name' => $homeroomClass !== null
                        ? "{$homeroomClass->name} (".($homeroomClass->school->level ?? '-').')'
                        : null,
                    'homeroom_academic_year' => $homeroomClass?->academic_year,
                ];
            })
            ->values()
            ->all();

        return [
            'teachers' => $teachers,
            'total' => $total,
        ];
    }
}
