<?php

namespace App\Http\Requests\Master;

use App\Services\MasterImportService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MasterImportRequest extends FormRequest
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
        return [
            'type' => ['required', 'string', Rule::in(MasterImportService::allowedTypes())],
            'file' => ['required', 'file', 'extensions:csv,xlsx', 'max:5120'],
        ];
    }
}
