<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Asset;
use App\Models\AssetDisposal;
use App\Models\AssetGroup;
use App\Models\AssetTransfer;
use App\Models\Location;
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

        $assetByClassification = AssetGroup::query()
            ->withCount('assets')
            ->orderByDesc('assets_count')
            ->take(8)
            ->get(['id', 'code', 'name', 'assets_count', 'classification_type'])
            ->map(fn (AssetGroup $group): array => [
                'name' => $group->name,
                'count' => $group->assets_count,
                'tipe' => $group->classification_type?->label(),
            ])
            ->toArray();

        /**
         * @var Collection<int, object{location_id: string, total: int|string}> $locationRows
         */
        $locationRows = Asset::query()
            ->selectRaw('location_id, count(*) as total')
            ->whereNotNull('location_id')
            ->groupBy('location_id')
            ->orderByDesc('total')
            ->take(6)
            ->get();

        $assetByLocation = $locationRows
            ->map(function ($row): array {
                $location = Location::query()->find($row->location_id);

                return [
                    'name' => ($location !== null ? $location->name : null) ?? 'Tidak diketahui',
                    'count' => (int) $row->total,
                ];
            })
            ->toArray();

        $recentTransfers = AssetTransfer::query()
            ->with(['asset:id,kode_asset', 'fromLocation:id,name', 'toLocation:id,name'])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn (AssetTransfer $t): array => [
                'id' => $t->id,
                'asset_kode' => $t->asset->kode_asset ?? '—',
                'from' => $t->fromLocation->name ?? '—',
                'to' => $t->toLocation->name ?? '—',
                'status' => $t->status->value,
                'date' => $t->created_at->toIso8601String(),
            ])
            ->toArray();

        $recentDisposals = AssetDisposal::query()
            ->with(['asset:id,kode_asset'])
            ->latest()
            ->take(5)
            ->get()
            ->map(fn (AssetDisposal $d): array => [
                'id' => $d->id,
                'asset_kode' => $d->asset->kode_asset ?? '—',
                'reason' => $d->reason ?? '—',
                'status' => $d->status->value,
                'date' => ($d->disposal_date ?? $d->created_at)->toIso8601String(),
            ])
            ->toArray();

        $classifiedCount = Asset::query()
            ->whereNotNull('asset_group_id')
            ->count();
        $totalForScore = max($totalAssets, 1);
        $integrityScore = round(($classifiedCount / $totalForScore) * 100);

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

        $recentActivity = ActivityLog::query()
            ->latest()
            ->take(5)
            ->get(['id', 'action', 'subject_type', 'subject_label', 'user_name', 'created_at'])
            ->map(fn (ActivityLog $log): array => [
                'id' => $log->id,
                'action' => $log->action,
                'subject_type' => class_basename($log->subject_type),
                'subject_label' => $log->subject_label,
                'user_name' => $log->user_name,
                'date' => $log->created_at?->toIso8601String(),
            ])
            ->toArray();

        // Baris persetujuan mutasi untuk panel workspace bawah.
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

        return Inertia::render('dashboard', [
            'stats' => [
                'total_assets' => $totalAssets,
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
            'asset_by_location' => $assetByLocation,
            'condition_breakdown' => $conditionBreakdown->all(),
            'recent_transfers' => $recentTransfers,
            'pending_transfer_rows' => $pendingTransferRows,
            'recent_disposals' => $recentDisposals,
            'recent_activity' => $recentActivity,
            'integrity_score' => $integrityScore,
            'warranty_alerts' => $warrantyAlerts,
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
