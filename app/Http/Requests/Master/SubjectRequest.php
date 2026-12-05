<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $subjectId = $this->route('subject');
        $schoolId = $this->integer('school_id');

        return [
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('subjects', 'code')
                    ->where(fn ($q) => $q->where('school_id', $schoolId))
                    ->ignore($subjectId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(['Wajib', 'Peminatan', 'Muatan Lokal', 'Keagamaan'])],
            'grade_levels' => ['required', 'string', 'max:100'],
            'kkm' => ['required', 'integer', 'min:0', 'max:100'],
            'hours_per_week' => ['required', 'integer', 'min:1', 'max:40'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ];
    }
}
