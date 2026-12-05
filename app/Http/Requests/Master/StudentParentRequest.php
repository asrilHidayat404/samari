<?php

namespace App\Http\Requests\Master;

use App\Models\StudentParent;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StudentParentRequest extends FormRequest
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
        $studentParent = $this->route('studentParent');
        $parentId = $studentParent instanceof StudentParent ? $studentParent->id : null;

        return [
            'nik' => [
                'nullable',
                'string',
                'max:32',
                Rule::unique('student_parents', 'nik')->ignore($parentId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'occupation' => ['nullable', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:1000'],
            'student_links' => ['nullable', 'array'],
            'student_links.*.student_id' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('students', 'id'),
            ],
            'student_links.*.relationship' => ['required', Rule::in(['Ayah', 'Ibu', 'Wali'])],
            'student_links.*.is_primary' => ['boolean'],
        ];
    }
}
