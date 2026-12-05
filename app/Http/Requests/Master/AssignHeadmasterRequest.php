<?php

namespace App\Http\Requests\Master;

use App\Concerns\ValidatesTeacherAssignment;
use App\Models\School;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignHeadmasterRequest extends FormRequest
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
            'teacher_id' => [
                'nullable',
                'integer',
                Rule::exists('teachers', 'id'),
                function (string $attribute, mixed $value, Closure $fail) use ($schoolId): void {
                    if ($value !== null && $value !== '') {
                        $this->validateTeacherForHeadmaster((int) $value, $schoolId, $fail);
                    }
                },
            ],
        ];
    }
}
