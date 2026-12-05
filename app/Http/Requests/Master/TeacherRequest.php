<?php

namespace App\Http\Requests\Master;

use App\Models\Teacher;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeacherRequest extends FormRequest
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
        $teacher = $this->route('teacher');
        $teacherId = $teacher instanceof Teacher ? $teacher->id : null;

        return [
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
            'nip_nuptk' => [
                'nullable',
                'string',
                'max:40',
                Rule::unique('teachers', 'nip_nuptk')->ignore($teacherId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'subject_specialty' => ['required', 'string', 'max:255'],
            'employment_status' => ['required', Rule::in(['PNS', 'PPPK', 'GTY', 'Honorer'])],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Nonaktif'])],
        ];
    }
}
