<?php

namespace App\Http\Requests;

use App\Models\Tenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLocationRequest extends FormRequest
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
        $locationId = $this->route('location');

        return [
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('locations', 'code')
                    ->where(fn ($query) => $query->where('tenant_id', $tenantId))
                    ->ignore($locationId),
            ],
            'name' => ['required', 'string', 'max:255'],
            'building' => ['nullable', 'string', 'max:255'],
            'floor_zone' => ['nullable', 'string', 'max:255'],
            'department_id' => [
                'nullable',
                'uuid',
                Rule::exists('tb_department', 'id_department')
                    ->where(fn ($query) => $query->where('tenant_id', $tenantId)),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
