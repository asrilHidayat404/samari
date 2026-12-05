<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AcademicYearRequest extends FormRequest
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
        $academicYearId = $this->route('academicYear');

        return [
            'code' => [
                'required',
                'string',
                'max:32',
                Rule::unique('academic_years', 'code')->ignore($academicYearId),
            ],
            'name' => ['required', 'string', 'max:32'],
            'semester' => ['required', Rule::in(['Ganjil', 'Genap'])],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'curriculum' => ['required', 'string', 'max:100'],
            'status' => ['required', Rule::in(['Akan Datang', 'Aktif', 'Selesai'])],
        ];
    }
}
