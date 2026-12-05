<?php

namespace App\Http\Requests\Master;

use App\Models\Student;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $student = $this->route('student');
        $studentId = $student instanceof Student ? $student->id : null;
        $schoolId = $this->input('school_id');

        return [
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
            'school_class_id' => [
                'nullable',
                'integer',
                Rule::exists('school_classes', 'id')->where(
                    fn ($query) => $query->where('school_id', $schoolId),
                ),
            ],
            'nis' => [
                'required',
                'string',
                'max:32',
                Rule::unique('students', 'nis')->ignore($studentId),
            ],
            'nisn' => [
                'nullable',
                'string',
                'max:32',
                Rule::unique('students', 'nisn')->ignore($studentId),
            ],
            'nik' => ['nullable', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'birth_place' => ['nullable', 'string', 'max:255'],
            'birth_date' => ['nullable', 'date'],
            'entry_year' => ['required', 'string', 'max:10'],
            'address' => ['nullable', 'string', 'max:1000'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Pindah', 'Lulus'])],
            'parent_links' => ['nullable', 'array'],
            'parent_links.*.student_parent_id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('student_parents', 'id'),
            ],
            'parent_links.*.relationship' => ['required', Rule::in(['Ayah', 'Ibu', 'Wali'])],
            'parent_links.*.is_primary' => ['boolean'],
        ];
    }
}
