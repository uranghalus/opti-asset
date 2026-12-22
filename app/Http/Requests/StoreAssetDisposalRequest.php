<?php

namespace App\Http\Requests;

use App\Enums\AssetDisposalStatus;
use App\Enums\AssetStatus;
use App\Models\Asset;
use App\Models\AssetDisposal;
use App\Models\Tenant;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAssetDisposalRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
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
            'asset_id' => [
                'required',
                Rule::exists('assets', 'id')->where('tenant_id', Tenant::current()?->id),
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value)) {
                        return;
                    }

                    $asset = Asset::query()->find($value);

                    if ($asset === null) {
                        return;
                    }

                    if ($asset->status !== AssetStatus::ACTIVE) {
                        $fail('Hanya aset berstatus aktif yang dapat diajukan untuk penghapusan.');

                        return;
                    }

                    $duplicateExists = AssetDisposal::query()
                        ->where('asset_id', $asset->id)
                        ->whereIn('status', [
                            AssetDisposalStatus::Pending->value,
                            AssetDisposalStatus::Approved->value,
                        ])
                        ->exists();

                    if ($duplicateExists) {
                        $fail('Aset ini sudah memiliki pengajuan penghapusan yang menunggu atau disetujui.');
                    }
                },
            ],
            'reason' => ['nullable', 'string', 'max:1000'],
            'disposal_date' => ['nullable', 'date'],
        ];
    }
}
