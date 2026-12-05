<?php

namespace App\Http\Requests\Administration;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdmissionApplicantRequest extends FormRequest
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
        return [
            'admission_period_id' => ['required', 'integer', Rule::exists('admission_periods', 'id')],
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
            'track' => ['required', 'string', 'max:50'],
            'full_name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'nik' => ['nullable', 'string', 'max:32'],
            'nisn' => ['nullable', 'string', 'max:32'],
            'birth_place' => ['nullable', 'string', 'max:120'],
            'birth_date' => ['nullable', 'date'],
            'previous_school' => ['required', 'string', 'max:255'],
            'average_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'address' => ['nullable', 'string', 'max:1000'],
            'parent_name' => ['required', 'string', 'max:255'],
            'parent_phone' => ['required', 'string', 'max:32'],
            'parent_occupation' => ['nullable', 'string', 'max:100'],
            'selection_status' => [
                'nullable',
                Rule::in(['Menunggu Verifikasi', 'Terverifikasi', 'Diterima', 'Cadangan', 'Ditolak']),
            ],
        ];
    }
}
