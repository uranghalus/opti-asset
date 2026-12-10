<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBulkAssetTransferRequest extends FormRequest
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
            'asset_ids' => ['required', 'array', 'min:1', 'max:200'],
            'asset_ids.*' => ['required', 'string', 'exists:assets,id'],
            'to_location_id' => ['nullable', 'string', 'exists:locations,id'],
            'to_department_id' => ['nullable', 'string', 'exists:tb_department,id_department'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
