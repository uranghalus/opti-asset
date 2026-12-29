<?php

namespace App\Http\Requests;

use App\Models\Tenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateItemRequest extends FormRequest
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
        $tenantId = Tenant::current()?->id;

        return [
            'code' => ['required', 'string', 'max:255', Rule::unique('items', 'code')->where('tenant_id', $tenantId)->ignore($this->route('item'))],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'model' => ['nullable', 'string', 'max:255'],
            'useful_life_years' => ['nullable', 'integer', 'min:1', 'max:100'],
            'category_id' => ['nullable', 'string', Rule::exists('categories', 'id')->where('tenant_id', $tenantId)],
            'department_id' => ['nullable', 'string', Rule::exists('tb_department', 'id_department')->where('tenant_id', $tenantId)],
            'description' => ['nullable', 'string'],
        ];
    }
}
