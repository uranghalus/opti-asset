<?php

namespace App\Http\Controllers;

use App\Enums\AssetStatus;
use App\Http\Requests\AssetReportFilterRequest;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Item;
use App\Models\Location;
use App\Models\Tenant;
use App\Services\AssetReportExporter;
use App\Services\AssetReportQuery;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * Laporan Daftar Aset (tanpa mutasi/penghapusan).
 *
 * Filter mengikuti field form Create; query & export berbagi satu service
 * (AssetReportQuery) sehingga hasil tabel, ringkasan, dan export selalu sama.
 */
class AssetReportController extends Controller
{
    public function index(AssetReportFilterRequest $request): Response
    {
        Gate::authorize('asset.view');

        $filters = $request->filters();
        $reportQuery = new AssetReportQuery($request->queryFilters(), $request->user());
        $query = $reportQuery->build();

        // Ringkasan dihitung sebelum paginate() agar tidak mewarisi
        // limit/offset halaman, dan `condition` di-escape karena reserved
        // word di MySQL.
        $summaryRow = (clone $query)
            ->toBase()
            ->reorder()
            ->selectRaw(
                'COUNT(*) as total_assets,
                COALESCE(SUM(CASE WHEN asset_type = ? THEN 1 ELSE 0 END), 0) as fixed_assets,
                COALESCE(SUM(CASE WHEN asset_type = ? THEN 1 ELSE 0 END), 0) as equipment_assets,
                COALESCE(SUM(CASE WHEN `condition` = ? THEN 1 ELSE 0 END), 0) as good_condition,
                COALESCE(SUM(CASE WHEN `condition` IN (?, ?) THEN 1 ELSE 0 END), 0) as damaged_condition,
                COALESCE(SUM(purchase_price), 0) as total_purchase_price,
                COALESCE(SUM(acquisition_cost), 0) as total_acquisition_cost',
                ['fixed_asset', 'equipment', 'Baik', 'Rusak Ringan', 'Rusak Berat'],
            )
            ->first();

        $assets = $query->paginate($request->perPage())->withQueryString();

        return Inertia::render('reports/Assets', [
            'assets' => $assets,
            'filters' => $filters,
            'departmentScoped' => $reportQuery->isDepartmentScoped(),
            'summary' => [
                'total_assets' => (int) ($summaryRow->total_assets ?? 0),
                'fixed_assets' => (int) ($summaryRow->fixed_assets ?? 0),
                'equipment_assets' => (int) ($summaryRow->equipment_assets ?? 0),
                'good_condition' => (int) ($summaryRow->good_condition ?? 0),
                'damaged_condition' => (int) ($summaryRow->damaged_condition ?? 0),
                'total_purchase_price' => (string) ($summaryRow->total_purchase_price ?? 0),
                'total_acquisition_cost' => (string) ($summaryRow->total_acquisition_cost ?? 0),
            ],
            'sort' => [
                'column' => $request->sortColumn(),
                'direction' => $request->sortDirection(),
            ],
            'items' => Item::query()->orderBy('name')->get(['id', 'code', 'name']),
            'locations' => Location::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'employees' => Employee::query()->orderBy('nama_employee')->get(['id_employee', 'nama_employee']),
            'classifications' => $this->classificationOptions(),
        ]);
    }

    public function export(AssetReportFilterRequest $request, AssetReportExporter $exporter): SymfonyResponse
    {
        Gate::authorize('asset.view');

        $columns = $request->columns();

        if ($columns === []) {
            abort(SymfonyResponse::HTTP_UNPROCESSABLE_ENTITY, 'Pilih minimal satu kolom untuk diekspor.');
        }

        $filters = $request->filters();
        $query = (new AssetReportQuery($request->queryFilters(), $request->user()))->build();

        if ($request->exportFormat() === 'pdf') {
            return $exporter->pdf($query, $columns, $this->filterSummary($filters));
        }

        return $exporter->xlsx($query, $columns);
    }

    /**
     * Halaman print: semua baris hasil filter (tanpa pagination) dalam
     * satu halaman bersih tanpa chrome aplikasi, untuk window.print().
     * Dibuka di tab baru dari halaman laporan.
     */
    public function printReport(AssetReportFilterRequest $request, AssetReportExporter $exporter): View
    {
        Gate::authorize('asset.view');

        $filters = $request->filters();
        $query = (new AssetReportQuery($request->queryFilters(), $request->user()))->build();

        $columns = $request->columns();

        if ($columns === []) {
            $columns = AssetReportExporter::DEFAULT_COLUMNS;
        }

        $rows = $exporter->rows($query, $columns);

        return view('reports.assets_print', [
            'rows' => $rows,
            'columnMeta' => AssetReportExporter::columnMeta($columns),
            'filterSummary' => $this->filterSummary($filters),
            'total' => count($rows),
            'totalPurchasePrice' => (string) ((clone $query)->sum('purchase_price') ?? 0),
            'totalAcquisitionCost' => (string) ((clone $query)->sum('acquisition_cost') ?? 0),
            'printedAt' => now(),
            'tenantName' => Tenant::current()?->name ?? config('app.name'),
        ]);
    }

    /**
     * Ringkasan filter aktif untuk header PDF (label → nilai terbaca).
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, string>
     */
    private function filterSummary(array $filters): array
    {
        $labels = [
            'search' => 'Pencarian',
            'classification' => 'Klasifikasi',
            'kode_asset' => 'Kode Aset',
            'item_id' => 'Item',
            'brand' => 'Brand',
            'model' => 'Model',
            'serial_number' => 'Serial Number',
            'part_number' => 'Part Number',
            'has_photo' => 'Foto',
            'has_document' => 'Dokumen',
            'purchase_date_from' => 'Pembelian dari',
            'purchase_date_to' => 'Pembelian sampai',
            'purchase_price_min' => 'Harga min',
            'purchase_price_max' => 'Harga maks',
            'vendor_name' => 'Vendor',
            'location_id' => 'Lokasi',
            'department_id' => 'Department',
            'asset_type' => 'Tipe Aset',
            'acquisition_cost_min' => 'Nilai perolehan min',
            'acquisition_cost_max' => 'Nilai perolehan maks',
            'useful_life_years_min' => 'Masa manfaat min',
            'useful_life_years_max' => 'Masa manfaat maks',
            'depreciation_method' => 'Metode Penyusutan',
            'accumulated_depreciation_min' => 'Akumulasi min',
            'accumulated_depreciation_max' => 'Akumulasi maks',
            'has_type_override' => 'Override Tipe',
            'type_override_reason' => 'Alasan override',
            'in_come_date_from' => 'Masuk dari',
            'in_come_date_to' => 'Masuk sampai',
            'warranty_expire_from' => 'Garansi dari',
            'warranty_expire_to' => 'Garansi sampai',
            'garansi_exp_from' => 'Garansi vendor dari',
            'garansi_exp_to' => 'Garansi vendor sampai',
            'broken_date_from' => 'Rusak dari',
            'broken_date_to' => 'Rusak sampai',
            'status' => 'Status',
            'condition' => 'Kondisi',
            'no_spb' => 'No. SPB',
            'document_number' => 'Nomor Dokumen',
            'pic' => 'PIC',
            'notes' => 'Catatan',
        ];

        $summary = [];

        foreach ($filters as $key => $value) {
            if (! isset($labels[$key]) || $value === null || $value === '') {
                continue;
            }

            $summary[$labels[$key]] = $this->readableValue($key, $value);
        }

        return $summary;
    }

    private function readableValue(string $key, mixed $value): string
    {
        return match ($key) {
            'classification' => $this->classificationLabel((string) $value),
            'item_id' => (string) (Item::query()->whereKey($value)->value('name') ?? $value),
            'location_id' => (string) (Location::query()->whereKey($value)->value('name') ?? $value),
            'department_id' => (string) (Department::query()->whereKey($value)->value('nama_department') ?? $value),
            'asset_type' => match ($value) {
                'fixed_asset' => 'Aktiva Tetap',
                'equipment' => 'Peralatan',
                default => (string) $value,
            },
            'depreciation_method' => match ($value) {
                'straight_line' => 'Garis Lurus',
                'declining_balance' => 'Saldo Menurun',
                'none' => 'Tidak Disusutkan',
                default => (string) $value,
            },
            'status' => AssetStatus::tryFrom((string) $value)?->label() ?? (string) $value,
            'has_photo', 'has_document', 'has_type_override' => $value === 'yes' ? 'Ada' : 'Tidak ada',
            'pic' => is_array($value) ? implode(', ', $value) : (string) $value,
            default => (string) $value,
        };
    }

    /**
     * Opsi filter klasifikasi berurutan hierarki (group › category › cluster ›
     * sub-cluster) dengan value `level:id` yang dipahami AssetReportQuery.
     *
     * @return array<int, array{value: string, label: string, level: string}>
     */
    private function classificationOptions(): array
    {
        $groups = AssetGroup::query()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'code', 'name']);

        $categories = AssetCategory::query()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'asset_group_id', 'code', 'name']);

        $clusters = AssetCluster::query()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'asset_category_id', 'code', 'name']);

        $subClusters = AssetSubCluster::query()
            ->orderBy('sort_order')
            ->orderBy('code')
            ->orderBy('name')
            ->get(['id', 'asset_cluster_id', 'code', 'name']);

        $categoriesByGroup = $categories->groupBy('asset_group_id');
        $clustersByCategory = $clusters->groupBy('asset_category_id');
        $subClustersByCluster = $subClusters->groupBy('asset_cluster_id');

        $options = [];

        foreach ($groups as $group) {
            $groupLabel = $this->classificationNodeLabel($group->code, $group->name);
            $options[] = [
                'value' => "group:{$group->id}",
                'label' => $groupLabel,
                'level' => 'group',
            ];

            foreach ($categoriesByGroup->get($group->id, collect()) as $category) {
                $categoryLabel = $groupLabel.' › '.$this->classificationNodeLabel($category->code, $category->name);
                $options[] = [
                    'value' => "category:{$category->id}",
                    'label' => $categoryLabel,
                    'level' => 'category',
                ];

                foreach ($clustersByCategory->get($category->id, collect()) as $cluster) {
                    $clusterLabel = $categoryLabel.' › '.$this->classificationNodeLabel($cluster->code, $cluster->name);
                    $options[] = [
                        'value' => "cluster:{$cluster->id}",
                        'label' => $clusterLabel,
                        'level' => 'cluster',
                    ];

                    foreach ($subClustersByCluster->get($cluster->id, collect()) as $subCluster) {
                        $options[] = [
                            'value' => "sub-cluster:{$subCluster->id}",
                            'label' => $clusterLabel.' › '.$this->classificationNodeLabel($subCluster->code, $subCluster->name),
                            'level' => 'sub-cluster',
                        ];
                    }
                }
            }
        }

        return $options;
    }

    private function classificationNodeLabel(?string $code, string $name): string
    {
        return trim(($code ? $code.' ' : '').$name);
    }

    private function classificationLabel(string $value): string
    {
        foreach ($this->classificationOptions() as $option) {
            if ($option['value'] === $value) {
                return $option['label'];
            }
        }

        return $value;
    }
}
