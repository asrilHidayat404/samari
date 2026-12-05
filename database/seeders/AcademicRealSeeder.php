<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Schedule;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

class AcademicRealSeeder extends Seeder
{
    public function run(): void
    {
        $academicYear = AcademicYear::query()->where('status', 'Aktif')->first()
            ?? AcademicYear::query()->first();

        $catalogByLevel = [
            'RA' => [
                ['code' => 'NAM', 'name' => 'Nilai Agama & Moral', 'category' => 'Keagamaan', 'grade_levels' => 'Kelompok A, B', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'FM', 'name' => 'Fisik Motorik & Kesehatan', 'category' => 'Wajib', 'grade_levels' => 'Kelompok A, B', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'KOG', 'name' => 'Kognitif & Berhitung Awal', 'category' => 'Wajib', 'grade_levels' => 'Kelompok A, B', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'BHS', 'name' => 'Bahasa & Literasi Dini', 'category' => 'Wajib', 'grade_levels' => 'Kelompok A, B', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'SNI', 'name' => 'Seni & Kreativitas', 'category' => 'Muatan Lokal', 'grade_levels' => 'Kelompok A, B', 'kkm' => 75, 'hours_per_week' => 2],
            ],
            'MI' => [
                ['code' => 'QH', 'name' => 'Al-Qur\'an Hadis', 'category' => 'Keagamaan', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'AA', 'name' => 'Akidah Akhlak', 'category' => 'Keagamaan', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'FQH', 'name' => 'Fiqih', 'category' => 'Keagamaan', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'BAR', 'name' => 'Bahasa Arab', 'category' => 'Keagamaan', 'grade_levels' => '1 - 6', 'kkm' => 72, 'hours_per_week' => 2],
                ['code' => 'BIND', 'name' => 'Bahasa Indonesia', 'category' => 'Wajib', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'MTK', 'name' => 'Matematika', 'category' => 'Wajib', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'IPAS', 'name' => 'Ilmu Pengetahuan Alam & Sosial', 'category' => 'Wajib', 'grade_levels' => '3 - 6', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'PJOK', 'name' => 'Pendidikan Jasmani & Kesehatan', 'category' => 'Wajib', 'grade_levels' => '1 - 6', 'kkm' => 75, 'hours_per_week' => 2],
            ],
            'MTs' => [
                ['code' => 'QH', 'name' => 'Al-Qur\'an Hadis', 'category' => 'Keagamaan', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'AA', 'name' => 'Akidah Akhlak', 'category' => 'Keagamaan', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'FQH', 'name' => 'Fiqih', 'category' => 'Keagamaan', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'SKI', 'name' => 'Sejarah Kebudayaan Islam', 'category' => 'Keagamaan', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 2],
                ['code' => 'BAR', 'name' => 'Bahasa Arab', 'category' => 'Keagamaan', 'grade_levels' => '7, 8, 9', 'kkm' => 74, 'hours_per_week' => 3],
                ['code' => 'BIND', 'name' => 'Bahasa Indonesia', 'category' => 'Wajib', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'BING', 'name' => 'Bahasa Inggris', 'category' => 'Wajib', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'MTK', 'name' => 'Matematika', 'category' => 'Wajib', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'IPA', 'name' => 'Ilmu Pengetahuan Alam', 'category' => 'Wajib', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'IPS', 'name' => 'Ilmu Pengetahuan Sosial', 'category' => 'Wajib', 'grade_levels' => '7, 8, 9', 'kkm' => 75, 'hours_per_week' => 3],
            ],
            'MA' => [
                ['code' => 'QH', 'name' => 'Al-Qur\'an Hadis', 'category' => 'Keagamaan', 'grade_levels' => 'X, XI, XII', 'kkm' => 76, 'hours_per_week' => 2],
                ['code' => 'FQH', 'name' => 'Fiqih & Ushul Fiqih', 'category' => 'Keagamaan', 'grade_levels' => 'X, XI, XII', 'kkm' => 76, 'hours_per_week' => 2],
                ['code' => 'BAR', 'name' => 'Bahasa Arab', 'category' => 'Keagamaan', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'BIND', 'name' => 'Bahasa Indonesia', 'category' => 'Wajib', 'grade_levels' => 'X, XI, XII', 'kkm' => 76, 'hours_per_week' => 4],
                ['code' => 'BING', 'name' => 'Bahasa Inggris', 'category' => 'Wajib', 'grade_levels' => 'X, XI, XII', 'kkm' => 76, 'hours_per_week' => 4],
                ['code' => 'MTK', 'name' => 'Matematika Wajib', 'category' => 'Wajib', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 4],
                ['code' => 'FIS', 'name' => 'Fisika', 'category' => 'Peminatan', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'KIM', 'name' => 'Kimia', 'category' => 'Peminatan', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'BIO', 'name' => 'Biologi', 'category' => 'Peminatan', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 3],
                ['code' => 'EKO', 'name' => 'Ekonomi Syariah', 'category' => 'Peminatan', 'grade_levels' => 'X, XI, XII', 'kkm' => 75, 'hours_per_week' => 3],
            ],
        ];

        $days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
        $slots = [
            ['period' => '1-2', 'start' => '07:00', 'end' => '08:30'],
            ['period' => '3-4', 'start' => '08:30', 'end' => '10:00'],
            ['period' => '5-6', 'start' => '10:15', 'end' => '11:45'],
        ];

        $schools = School::query()->get();

        foreach ($schools as $school) {
            $definitions = $catalogByLevel[$school->level] ?? $catalogByLevel['MI'];
            $subjects = [];

            foreach ($definitions as $def) {
                $subjects[] = Subject::query()->firstOrCreate(
                    ['school_id' => $school->id, 'code' => $def['code']],
                    [
                        'name' => $def['name'],
                        'category' => $def['category'],
                        'grade_levels' => $def['grade_levels'],
                        'kkm' => $def['kkm'],
                        'hours_per_week' => $def['hours_per_week'],
                        'status' => 'Aktif',
                    ],
                );
            }

            $teachers = Teacher::query()
                ->where('school_id', $school->id)
                ->orderBy('id')
                ->get()
                ->values();

            $classes = SchoolClass::query()
                ->where('school_id', $school->id)
                ->orderBy('id')
                ->get()
                ->values();

            if ($teachers->isEmpty() || $classes->isEmpty()) {
                continue;
            }

            // Assign subjects to classes with a matching/round-robin teacher in class_subject
            $classSubjectTeacherMap = [];
            foreach ($classes as $classIndex => $schoolClass) {
                $syncData = [];
                foreach ($subjects as $subjIndex => $subject) {
                    $teacher = $this->findTeacherForSubject($teachers, $subject->name, $classIndex + $subjIndex);
                    $syncData[$subject->id] = ['teacher_id' => $teacher->id];
                    $classSubjectTeacherMap[$schoolClass->id][$subject->id] = $teacher->id;
                }
                $schoolClass->subjects()->syncWithoutDetaching($syncData);
            }

            // Only seed schedules for a school if it has none yet
            if (Schedule::query()->where('school_id', $school->id)->exists()) {
                continue;
            }

            // Track busy teacher slots so no teacher has overlapping classes
            $busyTeacherSlots = [];

            foreach ($classes as $classIndex => $schoolClass) {
                $subjectCount = count($subjects);
                $offset = $classIndex * 2;

                foreach ($days as $dayIndex => $day) {
                    foreach ($slots as $slotIndex => $slot) {
                        $subject = $subjects[($offset + $dayIndex * 3 + $slotIndex) % $subjectCount];
                        $preferredTeacherId = $classSubjectTeacherMap[$schoolClass->id][$subject->id];

                        $slotKey = "{$day}|{$slot['start']}";
                        $chosenTeacherId = $preferredTeacherId;

                        if (isset($busyTeacherSlots[$slotKey][$chosenTeacherId])) {
                            $freeTeacher = $teachers->first(
                                fn (Teacher $t): bool => ! isset($busyTeacherSlots[$slotKey][$t->id]),
                            );
                            if ($freeTeacher === null) {
                                continue;
                            }
                            $chosenTeacherId = $freeTeacher->id;
                        }

                        $busyTeacherSlots[$slotKey][$chosenTeacherId] = true;

                        Schedule::create([
                            'school_id' => $school->id,
                            'academic_year_id' => $academicYear?->id,
                            'school_class_id' => $schoolClass->id,
                            'subject_id' => $subject->id,
                            'teacher_id' => $chosenTeacherId,
                            'day_of_week' => $day,
                            'period_label' => $slot['period'],
                            'start_time' => $slot['start'].':00',
                            'end_time' => $slot['end'].':00',
                            'room_name' => 'R-'.strtoupper($schoolClass->code),
                        ]);
                    }
                }
            }
        }
    }

    /**
     * @param  Collection<int, Teacher>  $teachers
     */
    private function findTeacherForSubject($teachers, string $subjectName, int $fallbackIndex): Teacher
    {
        $matched = $teachers->first(function (Teacher $teacher) use ($subjectName): bool {
            $specialty = strtolower($teacher->subject_specialty);
            $subj = strtolower($subjectName);

            return str_contains($subj, $specialty) || str_contains($specialty, $subj);
        });

        if ($matched !== null) {
            return $matched;
        }

        /** @var Teacher $fallback */
        $fallback = $teachers[$fallbackIndex % $teachers->count()];

        return $fallback;
    }
}
