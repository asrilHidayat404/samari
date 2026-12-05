<?php

namespace App\Services;

use App\Models\AdmissionApplicant;
use App\Models\Student;
use App\Models\StudentParent;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdmissionConversionService
{
    public function promoteToStudent(
        AdmissionApplicant $applicant,
        ?int $schoolClassId = null,
        ?string $customNis = null,
    ): Student {
        if ($applicant->converted_student_id !== null) {
            throw ValidationException::withMessages([
                'applicant' => 'Pendaftar ini sudah dikonversi menjadi data murid.',
            ]);
        }

        if ($applicant->selection_status !== 'Diterima') {
            throw ValidationException::withMessages([
                'applicant' => 'Hanya pendaftar berstatus Diterima yang dapat dipromosikan menjadi murid.',
            ]);
        }

        if ($applicant->administration_status !== 'Lunas') {
            throw ValidationException::withMessages([
                'applicant' => 'Status administrasi pendaftar harus Lunas sebelum dipromosikan.',
            ]);
        }

        return DB::transaction(function () use ($applicant, $schoolClassId, $customNis): Student {
            $applicant->loadMissing('period.academicYear');
            $entryYear = substr($applicant->period->academicYear->name ?? now()->format('Y'), 0, 4);
            $nis = trim((string) $customNis) !== '' ? trim((string) $customNis) : $this->generateUniqueNis($entryYear);

            if (Student::withTrashed()->where('nis', $nis)->exists()) {
                throw ValidationException::withMessages([
                    'nis' => "NIS \"{$nis}\" sudah terdaftar di Master Murid.",
                ]);
            }

            /** @var Student $student */
            $student = Student::create([
                'school_id' => $applicant->school_id,
                'school_class_id' => $schoolClassId,
                'nis' => $nis,
                'nisn' => $applicant->nisn,
                'nik' => $applicant->nik,
                'name' => $applicant->full_name,
                'gender' => $applicant->gender,
                'birth_place' => $applicant->birth_place,
                'birth_date' => $applicant->birth_date?->format('Y-m-d'),
                'entry_year' => $entryYear,
                'address' => $applicant->address,
                'status' => 'Aktif',
            ]);

            $parent = StudentParent::query()
                ->where('phone', $applicant->parent_phone)
                ->where('name', $applicant->parent_name)
                ->first();

            if ($parent === null) {
                $parent = StudentParent::create([
                    'name' => $applicant->parent_name,
                    'gender' => 'L',
                    'occupation' => $applicant->parent_occupation,
                    'phone' => $applicant->parent_phone,
                    'address' => $applicant->address,
                ]);
            }

            $student->studentParents()->syncWithoutDetaching([
                $parent->id => [
                    'relationship' => 'Wali',
                    'is_primary' => true,
                ],
            ]);

            $applicant->update([
                'converted_student_id' => $student->id,
                'converted_at' => now(),
            ]);

            return $student;
        });
    }

    private function generateUniqueNis(string $entryYear): string
    {
        $sequence = Student::withTrashed()->count() + 1;
        do {
            $candidate = sprintf('%s%04d', $entryYear, $sequence);
            $sequence++;
        } while (Student::withTrashed()->where('nis', $candidate)->exists());

        return $candidate;
    }

    /**
     * @param  list<int>  $applicantIds
     */
    public function promoteBulk(array $applicantIds, ?int $schoolClassId = null): int
    {
        return DB::transaction(function () use ($applicantIds, $schoolClassId): int {
            $applicants = AdmissionApplicant::query()
                ->whereIn('id', $applicantIds)
                ->orderBy('id')
                ->get();

            $count = 0;
            foreach ($applicants as $applicant) {
                $this->promoteToStudent($applicant, $schoolClassId);
                $count++;
            }

            return $count;
        });
    }
}
