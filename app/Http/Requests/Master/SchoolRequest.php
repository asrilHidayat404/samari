<?php

namespace App\Http\Requests\Master;

use App\Concerns\ValidatesTeacherAssignment;
use App\Models\School;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SchoolRequest extends FormRequest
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
        $school = $this->route('school');
        $schoolId = $school instanceof School ? $school->id : null;

        return [
            'nsm' => [
                'required',
                'string',
                'max:32',
                Rule::unique('schools', 'nsm')->ignore($schoolId),
            ],
            'npsn' => ['nullable', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'level' => ['required', Rule::in(['RA', 'MI', 'MTs', 'MA', 'Diniyah'])],
            'headmaster_teacher_id' => [
                'nullable',
                'integer',
                Rule::exists('teachers', 'id'),
                function (string $attribute, mixed $value, Closure $fail) use ($schoolId): void {
                    if ($value !== null && $value !== '') {
                        $this->validateTeacherForHeadmaster((int) $value, $schoolId, $fail);
                    }
                },
            ],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['required', 'string', 'max:1000'],
            'status' => ['required', Rule::in(['Aktif', 'Nonaktif'])],
        ];
    }
}
