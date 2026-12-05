<?php

namespace App\Http\Requests\Administration;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdmissionPeriodRequest extends FormRequest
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
        $periodId = $this->route('admissionPeriod');

        return [
            'academic_year_id' => ['required', 'integer', Rule::exists('academic_years', 'id')],
            'code' => [
                'required',
                'string',
                'max:40',
                Rule::unique('admission_periods', 'code')->ignore($periodId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'quota' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'tracks' => ['required', 'array', 'min:1'],
            'tracks.*' => ['required', 'string', 'max:50'],
            'required_documents' => ['required', 'array', 'min:1'],
            'required_documents.*' => ['required', 'string', 'max:100'],
            'status' => ['required', Rule::in(['Draft', 'Dibuka', 'Ditutup'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
