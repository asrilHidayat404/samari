<?php

namespace App\Http\Requests\Master;

use App\Concerns\ValidatesTeacherAssignment;
use App\Models\SchoolClass;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SchoolClassRequest extends FormRequest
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
        $schoolId = $this->input('school_id');
        $academicYear = (string) $this->input('academic_year', '2026/2027');

        return [
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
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
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('school_classes', 'code')
                    ->where(fn ($query) => $query
                        ->where('school_id', $schoolId)
                        ->where('academic_year', $academicYear))
                    ->ignore($classId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'grade_level' => ['required', 'string', 'max:16'],
            'academic_year' => ['required', 'string', 'max:20'],
            'capacity' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }
}
