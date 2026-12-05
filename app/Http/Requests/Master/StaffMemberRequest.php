<?php

namespace App\Http\Requests\Master;

use App\Models\StaffMember;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StaffMemberRequest extends FormRequest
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
        $staff = $this->route('staffMember');
        $staffId = $staff instanceof StaffMember ? $staff->id : null;

        return [
            'school_id' => ['required', 'integer', Rule::exists('schools', 'id')],
            'employee_code' => [
                'required',
                'string',
                'max:40',
                Rule::unique('staff_members', 'employee_code')->ignore($staffId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'role_title' => ['required', 'string', 'max:255'],
            'employment_status' => ['required', Rule::in(['PNS', 'PPPK', 'GTY', 'Honorer'])],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', Rule::in(['Aktif', 'Cuti', 'Nonaktif'])],
        ];
    }
}
