<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $admission_period_id
 * @property int $school_id
 * @property string $registration_number
 * @property string $track
 * @property string $full_name
 * @property string $gender
 * @property string|null $nik
 * @property string|null $nisn
 * @property string|null $birth_place
 * @property Carbon|null $birth_date
 * @property string $previous_school
 * @property float|null $average_score
 * @property string|null $address
 * @property string $parent_name
 * @property string $parent_phone
 * @property string|null $parent_occupation
 * @property array<string, bool>|null $document_checklist
 * @property bool $documents_complete
 * @property string $administration_status
 * @property Carbon|null $administration_verified_at
 * @property string|null $administration_notes
 * @property string $selection_status
 * @property int|null $converted_student_id
 * @property Carbon|null $converted_at
 * @property string $submitted_via
 * @property int|null $created_by
 * @property Carbon|null $deleted_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read AdmissionPeriod $period
 * @property-read School $school
 * @property-read Student|null $convertedStudent
 */
#[Fillable([
    'admission_period_id',
    'school_id',
    'registration_number',
    'track',
    'full_name',
    'gender',
    'nik',
    'nisn',
    'birth_place',
    'birth_date',
    'previous_school',
    'average_score',
    'address',
    'parent_name',
    'parent_phone',
    'parent_occupation',
    'document_checklist',
    'documents_complete',
    'administration_status',
    'administration_verified_at',
    'administration_notes',
    'selection_status',
    'converted_student_id',
    'converted_at',
    'submitted_via',
    'created_by',
])]
class AdmissionApplicant extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'birth_date' => 'date:Y-m-d',
            'average_score' => 'float',
            'document_checklist' => 'array',
            'documents_complete' => 'boolean',
            'administration_verified_at' => 'datetime',
            'converted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<AdmissionPeriod, $this>
     */
    public function period(): BelongsTo
    {
        return $this->belongsTo(AdmissionPeriod::class, 'admission_period_id');
    }

    /**
     * @return BelongsTo<School, $this>
     */
    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    /**
     * @return BelongsTo<Student, $this>
     */
    public function convertedStudent(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'converted_student_id');
    }

    public static function generateRegistrationNumber(): string
    {
        $year = now()->format('Y');
        $prefix = "PPDB-{$year}-";
        $latest = self::withTrashed()
            ->where('registration_number', 'like', "{$prefix}%")
            ->orderByDesc('id')
            ->value('registration_number');

        $nextNumber = 1;
        if (is_string($latest) && preg_match('/(\d+)$/', $latest, $matches)) {
            $nextNumber = ((int) $matches[1]) + 1;
        }

        return sprintf('%s%04d', $prefix, $nextNumber);
    }
}
