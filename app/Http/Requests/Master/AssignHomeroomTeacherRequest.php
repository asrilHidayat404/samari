<?php

namespace App\Http\Requests\Master;

use App\Concerns\ValidatesTeacherAssignment;
use App\Models\SchoolClass;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignHomeroomTeacherRequest extends FormRequest
{
    use ValidatesTeacherAssignment;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $schoolClass = $this->route('schoolClass');
        $classId = $schoolClass instanceof SchoolClass ? $schoolClass->id : null;
        $academicYear = $schoolClass instanceof SchoolClass ? $schoolClass->academic_year : '2026/2027';

        return [
            'teacher_id' => [
                'nullable',
                'integer',
                Rule::exists('teachers', 'id'),
                function (string $attribute, mixed $value, Closure $fail) use ($academicYear, $classId): void {
                    if ($value !== null && $value !== '') {
                        $this->validateTeacherForHomeroom((int) $value, $academicYear, $classId, $fail);
                    }
                },
            ],
        ];
    }
}
