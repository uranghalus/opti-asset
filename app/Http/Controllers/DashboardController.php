<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetDisposal;
use App\Models\AssetGroup;
use App\Models\AssetTransfer;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $assetCounts = Asset::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $totalAssets = array_sum($assetCounts);

        $createdThisMonth = Asset::query()
            ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->count();

        $pendingTransfers = AssetTransfer::query()
            ->where('status', 'pending')
            ->count();

        $pendingDisposals = AssetDisposal::query()
            ->where('status', 'pending')
            ->count();

        // FR-13.8 — ringkasan jumlah & nilai aset per Tipe Aset (Aktiva Tetap / Peralatan).
        /**
         * @var Collection<int, object{asset_type: string|null, total: int|string, total_value: int|string, total_book_value: int|string}> $typeRows
         */
        $typeRows = Asset::query()
            ->selectRaw("asset_type, count(*) as total, coalesce(sum(acquisition_cost), 0) as total_value, coalesce(sum(case when asset_type = 'fixed_asset' then coalesce(acquisition_cost, 0) - coalesce(accumulated_depreciation, 0) else acquisition_cost end), 0) as total_book_value")
            ->groupBy('asset_type')
            ->orderBy('asset_type')
            ->get();

        $assetByType = $typeRows
            ->map(fn ($row): array => [
                'type' => $row->asset_type ?? 'unclassified',
                'label' => match ($row->asset_type) {
                    'fixed_asset' => 'Aktiva Tetap',
                    'equipment' => 'Peralatan',
                    default => 'Tidak ditentukan',
                },
                'count' => (int) $row->total,
                'value' => number_format((float) $row->total_value, 2, '.', ''),
                'book_value' => number_format((float) $row->total_book_value, 2, '.', ''),
            ])
            ->toArray();

        $typeCounts = $typeRows->keyBy('asset_type');
        $fixedAssetCount = (int) ($typeCounts->get('fixed_asset')?->total ?? 0);
        $equipmentCount = (int) ($typeCounts->get('equipment')?->total ?? 0);

        $assetByClassification = AssetGroup::query()
            ->has('assets')
            ->withCount('assets')
            ->orderByDesc('assets_count')
            ->take(4)
            ->get(['id', 'code', 'name', 'assets_count', 'classification_type'])
            ->map(fn (AssetGroup $group): array => [
                'name' => $group->name,
                'count' => $group->assets_count,
                'tipe' => $group->classification_type?->label(),
            ])
            ->toArray();

        // Kondisi fisik aset — hanya tiga nilai yang dipakai form aset; sisa
        // (null/kosong) tetap dihitung sebagai "Tidak dicatat" agar total
        // persentase tidak menyesatkan.
        /**
         * @var array<string, int|string> $conditionCounts
         */
        $conditionCounts = Asset::query()
            ->selectRaw('`condition` as asset_condition, count(*) as total')
            ->groupBy('condition')
            ->pluck('total', 'asset_condition')
            ->toArray();

        $conditionBreakdown = collect(['Baik', 'Rusak Ringan', 'Rusak Berat'])
            ->map(fn (string $condition): array => [
                'condition' => $condition,
                'count' => (int) ($conditionCounts[$condition] ?? 0),
            ]);

        $uncataloguedCondition = (int) ($conditionCounts[''] ?? 0);

        if ($uncataloguedCondition > 0) {
            $conditionBreakdown->push([
                'condition' => 'Tidak dicatat',
                'count' => $uncataloguedCondition,
            ]);
        }

        // Aset berstatus LOAN — tab "Dipinjamkan" pada kartu tindak lanjut.
        $loanedAssets = Asset::query()
            ->where('status', 'LOAN')
            ->with(['item:id,name', 'location:id,name'])
            ->latest('updated_at')
            ->take(5)
            ->get(['id', 'kode_asset', 'item_id', 'location_id', 'brand', 'model', 'pic', 'updated_at'])
            ->map(function (Asset $asset): array {
                $pic = is_array($asset->pic) ? collect($asset->pic)->filter()->first() : $asset->pic;

                return [
                    'id' => $asset->id,
                    'kode_asset' => $asset->kode_asset,
                    'name' => $asset->item?->name ?? trim(($asset->brand ?? '').' '.($asset->model ?? '')) ?: null,
                    'location' => $asset->location?->name,
                    'pic' => $pic ?: null,
                    'since' => $asset->updated_at?->toIso8601String(),
                ];
            })
            ->toArray();

        // Baris persetujuan mutasi untuk panel tindak lanjut.
        $pendingTransferRows = AssetTransfer::query()
            ->where('status', 'pending')
            ->with([
                'asset:id,kode_asset,item_id',
                'asset.item:id,name',
                'fromLocation:id,name',
                'toLocation:id,name',
            ])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn (AssetTransfer $t): array => [
                'id' => $t->id,
                'asset_kode' => $t->asset?->kode_asset ?? '—',
                'asset_name' => $t->asset?->item?->name,
                'from' => $t->fromLocation->name ?? '—',
                'to' => $t->toLocation->name ?? '—',
                'date' => $t->created_at->toIso8601String(),
            ])
            ->toArray();

        $warrantyAlerts = $this->getWarrantyAlerts();

        $rusakBeratCount = (int) ($conditionCounts['Rusak Berat'] ?? 0);

        $needsAction = [
            'rusak_berat' => $rusakBeratCount,
            'warranty_due' => $warrantyAlerts['expiring_30'],
            'total' => $rusakBeratCount + $warrantyAlerts['expiring_30'],
        ];

        // Daftar "Prioritas Hari Ini" (panel mobile): aset rusak berat + garansi
        // yang sudah jatuh tempo, diurutkan dari yang paling mendesak.
        $priorityItems = collect()
            ->concat(
                collect($warrantyAlerts['assets'])
                    ->filter(fn (array $asset): bool => $asset['days_until'] < 0)
                    ->map(fn (array $asset): array => [
                        'id' => $asset['id'],
                        'title' => $asset['name'] ?? $asset['kode_asset'] ?? 'Aset',
                        'subtitle' => collect([$asset['kode_asset'], $asset['location']])->filter()->implode(' · '),
                        'tag' => 'Garansi lewat '.abs($asset['days_until']).' hari',
                        'tone' => 'danger',
                        'sort' => 0,
                    ])
            )
            ->concat(
                Asset::query()
                    ->where('condition', 'Rusak Berat')
                    ->with(['item:id,name', 'location:id,name'])
                    ->latest('updated_at')
                    ->take(3)
                    ->get(['id', 'kode_asset', 'item_id', 'location_id', 'brand', 'model'])
                    ->map(fn (Asset $asset): array => [
                        'id' => $asset->id,
                        'title' => $asset->item?->name ?? trim(($asset->brand ?? '').' '.($asset->model ?? '')) ?: ($asset->kode_asset ?? 'Aset'),
                        'subtitle' => collect([$asset->kode_asset, $asset->location?->name])->filter()->implode(' · '),
                        'tag' => 'Rusak Berat',
                        'tone' => 'danger',
                        'sort' => 1,
                    ])
            )
            ->sortBy('sort')
            ->take(4)
            ->map(fn (array $item): array => collect($item)->except('sort')->all())
            ->values()
            ->all();

        return Inertia::render('dashboard', [
            'stats' => [
                'total_assets' => $totalAssets,
                'created_this_month' => $createdThisMonth,
                'fixed_asset_count' => $fixedAssetCount,
                'equipment_count' => $equipmentCount,
                'asset_by_status' => [
                    'ACT' => $assetCounts['ACT'] ?? 0,
                    'LOAN' => $assetCounts['LOAN'] ?? 0,
                    'RPR' => $assetCounts['RPR'] ?? 0,
                    'MUT' => $assetCounts['MUT'] ?? 0,
                    'DSP' => $assetCounts['DSP'] ?? 0,
                ],
                'pending_transfers' => $pendingTransfers,
                'pending_disposals' => $pendingDisposals,
            ],
            'asset_by_classification' => $assetByClassification,
            'asset_by_type' => $assetByType,
            'condition_breakdown' => $conditionBreakdown->all(),
            'needs_action' => $needsAction,
            'loaned_assets' => $loanedAssets,
            'priority_items' => $priorityItems,
            'pending_transfer_rows' => $pendingTransferRows,
            'warranty_alerts' => $warrantyAlerts,
            // Modul Stock Opname belum punya tabel/model — kirim null secara
            // eksplisit agar kartu menampilkan empty state jujur (bukan angka
            // contoh). Bentuk data sudah disiapkan di kontrak TypeScript.
            'stock_opname' => null,
        ]);
    }

    /**
     * @return array{expired: int, expiring_soon: int, expiring_30: int, assets: array<int, array{id: string, kode_asset: string|null, name: string|null, brand: string|null, model: string|null, asset_type: string|null, asset_type_label: string, location: string|null, condition: string|null, warranty_expire: string, days_until: int}>}
     */
    private function getWarrantyAlerts(): array
    {
        $now = Carbon::now();
        $thirtyDays = Carbon::now()->addDays(30);

        $expired = Asset::query()
            ->whereNotNull('warranty_expire')
            ->where('warranty_expire', '<', $now)
            ->count();

        $expiringSoon = Asset::query()
            ->whereNotNull('warranty_expire')
            ->whereBetween('warranty_expire', [$now, $thirtyDays])
            ->count();

        $assets = Asset::query()
            ->whereNotNull('warranty_expire')
            ->where('warranty_expire', '<=', $thirtyDays)
            ->with(['item:id,name', 'location:id,name'])
            ->orderBy('warranty_expire')
            ->take(10)
            ->get(['id', 'kode_asset', 'item_id', 'brand', 'model', 'asset_type', 'location_id', 'condition', 'warranty_expire'])
            ->map(fn (Asset $asset): array => [
                'id' => $asset->id,
                'kode_asset' => $asset->kode_asset,
                'name' => $asset->item?->name ?? $asset->brand ?? $asset->model,
                'brand' => $asset->brand,
                'model' => $asset->model,
                'asset_type' => $asset->asset_type,
                'asset_type_label' => match ($asset->asset_type) {
                    'fixed_asset' => 'Aktiva Tetap',
                    'equipment' => 'Peralatan',
                    default => 'Tidak ditentukan',
                },
                'location' => $asset->location?->name,
                'condition' => $asset->condition,
                'warranty_expire' => $asset->warranty_expire->toIso8601String(),
                'days_until' => (int) round($now->diffInDays($asset->warranty_expire)),
            ])
            ->toArray();

        return [
            'expired' => $expired,
            'expiring_soon' => $expiringSoon,
            'expiring_30' => $expired + $expiringSoon,
            'assets' => $assets,
        ];
    }
}
