<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $school_id
 * @property int|null $school_class_id
 * @property int|null $user_id
 * @property string $nis
 * @property string|null $nisn
 * @property string|null $nik
 * @property string $name
 * @property string $gender
 * @property string|null $birth_place
 * @property Carbon|null $birth_date
 * @property string $entry_year
 * @property string|null $address
 * @property string $status
 * @property Carbon|null $deleted_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Pivot|null $pivot
 */
#[Fillable([
    'school_id',
    'school_class_id',
    'user_id',
    'nis',
    'nisn',
    'nik',
    'name',
    'gender',
    'birth_place',
    'birth_date',
    'entry_year',
    'address',
    'status',
])]
class Student extends Model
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
        ];
    }

    /**
     * @return BelongsTo<School, $this>
     */
    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    /**
     * @return BelongsTo<SchoolClass, $this>
     */
    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsToMany<StudentParent, $this, Pivot>
     */
    public function studentParents(): BelongsToMany
    {
        return $this->belongsToMany(
            StudentParent::class,
            'student_parent_student',
            'student_id',
            'student_parent_id',
        )
            ->withPivot(['relationship', 'is_primary'])
            ->withTimestamps();
    }
}
