<?php

namespace App\Http\Requests\Master;

use App\Enums\UserRole;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRoleRequest extends FormRequest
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
        $managedUser = $this->route('managedUser');
        $userId = $managedUser instanceof User ? $managedUser->id : null;
        $isCreating = $userId === null;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($userId),
            ],
            'role' => [
                'required',
                Rule::enum(UserRole::class),
                function (string $attribute, mixed $value, Closure $fail) use ($userId): void {
                    if ($userId !== null && $userId === $this->user()?->id && $value !== UserRole::SUPERADMIN->value) {
                        $fail('Anda tidak dapat menurunkan role akun Superadmin yang sedang digunakan.');
                    }
                },
            ],
            'school_id' => ['nullable', 'integer', Rule::exists('schools', 'id')],
            'teacher_id' => ['nullable', 'integer', Rule::exists('teachers', 'id')],
            'student_id' => ['nullable', 'integer', Rule::exists('students', 'id')],
            'staff_member_id' => ['nullable', 'integer', Rule::exists('staff_members', 'id')],
            'student_parent_id' => ['nullable', 'integer', Rule::exists('student_parents', 'id')],
            'password' => [
                $isCreating ? 'required' : 'nullable',
                'string',
                'min:8',
                'max:255',
            ],
        ];
    }
}
