<?php

namespace App\Http\Controllers;

use App\Actions\GenerateAssetCodeAction;
use App\Actions\GenerateAssetImportTemplateAction;
use App\Actions\ImportAssetsAction;
use App\Actions\RecordAssetHistoryAction;
use App\Enums\AssetStatus;
use App\Http\Requests\AssetReportFilterRequest;
use App\Http\Requests\ImportAssetsRequest;
use App\Http\Requests\StoreAssetRequest;
use App\Http\Requests\UpdateAssetRequest;
use App\Http\Requests\UploadAssetMediaRequest;
use App\Models\Asset;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\AssetTransfer;
use App\Models\Department;
use App\Models\Employee;
use App\Models\Item;
use App\Models\Location;
use App\Models\StockOpnameItem;
use App\Models\Tenant;
use App\Services\AssetReportExporter;
use App\Services\AssetReportQuery;
use App\Services\EmployeeSessionResolver;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use LogicException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * @phpstan-type BrowseNode array{id: string, code: string|null, name: string, description: string|null, notes?: string|null, child_count: int, asset_count: int, level: string, children: array<int, mixed>}
 */
class AssetController extends Controller
{
    public function __construct(
        private GenerateAssetCodeAction $generateAssetCode,
        private RecordAssetHistoryAction $recordHistory,
    ) {}

    /**
     * Pseudo-node id that lists assets without a classification
     * at the requested level, so grouped browsing never hides rows.
     */
    public const UNCLASSIFIED_NODE = 'unclassified';

    /**
     * Roles yang boleh melewati filter department (bypass).
     * Sesuai ketentuan hanya staff asset, super-admin, dan admin-ho
     * (`administrator` adalah padanan admin-ho di database).
     *
     * @var array<int, string>
     */
    private const DEPT_BYPASS_ROLES = [
        'super-admin',
        'super_admin',
        'staff-asset',
        'staff_asset',
        'Asset Staff',
        'administrator',
    ];

    /**
     * Ambil department_id karyawan dari session 'employee'.
     * Jika session kosong/null, user tidak boleh melihat aset apa pun.
     */
    private function getEmployeeDepartmentId(): ?string
    {
        $employee = session(EmployeeSessionResolver::SESSION_KEY);

        if (! is_array($employee) || ! isset($employee['department_id'])) {
            return null;
        }

        return (string) $employee['department_id'];
    }

    /**
     * Cek apakah user login memiliki role yang boleh melewati filter department.
     */
    private function hasDepartmentBypass(): bool
    {
        $user = Auth::user();

        if (! $user) {
            return false;
        }

        return $user->hasAnyRole(self::DEPT_BYPASS_ROLES);
    }

    /**
     * Terapkan filter department_id pada query Asset kecuali role bypass.
     * Data aset tidak boleh bocor antar department (kecuali role pengecualian).
     *
     * @param  Builder<Asset>  $query
     */
    private function applyDepartmentFilter(Builder $query): void
    {
        if ($this->hasDepartmentBypass()) {
            return;
        }

        $deptId = $this->getEmployeeDepartmentId();

        if ($deptId === null) {
            // Tanpa employee session ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ tidak ada aset yang terlihat (fail-closed).
            $query->whereRaw('1 = 0');

            return;
        }

        $query->where('department_id', $deptId);
    }

    /**
     * Status opname terakhir untuk satu aset — dipakai badge
     * "Opname Terverifikasi" pada halaman Detail Aset (frame FigCraft).
     *
     * @return array{status: string, session_title: string|null, verified_at: string|null}|null
     */
    private function assetOpnameStatus(Asset $asset): ?array
    {
        $item = StockOpnameItem::query()
            ->where('asset_id', $asset->id)
            ->latest('updated_at')
            ->first();

        if (! $item) {
            return null;
        }

        return [
            'status' => $item->status->value,
            'session_title' => $item->stockOpname?->title,
            'verified_at' => $item->verified_at?->toIso8601String(),
        ];
    }

    /**
     * Predikat preset cepat chip filter (frame FigCraft "Preset Cepat").
     * Dipakai bersama oleh daftar, ekspor, dan hitungan chip supaya angka
     * pada chip selalu sama dengan baris yang benar-benar ditampilkan.
     *
     * @param  Builder<Asset>  $query
     */
    private function applyBrowsePreset(Builder $query, string $preset): void
    {
        if ($preset === 'needs_repair') {
            $query->where(fn (Builder $inner) => $inner
                ->where('condition', 'Rusak Berat')
                ->orWhere('status', AssetStatus::REPAIR->value));

            return;
        }

        if ($preset === 'loaned') {
            $query->where('status', AssetStatus::LOANED->value);

            return;
        }

        $query->where('asset_type', 'fixed_asset');
    }

    /**
     * Query dasar berfilter department untuk hitungan preset (tanpa pagination).
     *
     * @return Builder<Asset>
     */
    private function browsePresetBase(): Builder
    {
        $query = Asset::query();
        $this->applyDepartmentFilter($query);

        return $query;
    }

    /**
     * Jumlah aset per preset — label chip memakai angka ini.
     *
     * @return array<string, int>
     */
    private function browsePresetCounts(): array
    {
        return [
            'all' => $this->browsePresetBase()->count(),
            'needs_repair' => (clone $this->browsePresetBase())
                ->where(fn (Builder $query) => $query
                    ->where('condition', 'Rusak Berat')
                    ->orWhere('status', AssetStatus::REPAIR->value))
                ->count(),
            'loaned' => (clone $this->browsePresetBase())
                ->where('status', AssetStatus::LOANED->value)
                ->count(),
            'fixed_asset' => (clone $this->browsePresetBase())
                ->where('asset_type', 'fixed_asset')
                ->count(),
        ];
    }

    /**
     * Pastikan aset milik department yang sama dengan employee login.
     * Abort 403 jika aset berada di department lain.
     */
    private function enforceDepartmentOwnership(Asset $asset): void
    {
        if ($this->hasDepartmentBypass()) {
            return;
        }

        $deptId = $this->getEmployeeDepartmentId();

        if ($deptId === null || $asset->department_id !== $deptId) {
            abort(SymfonyResponse::HTTP_FORBIDDEN, 'Aset tidak ada di department Anda.');
        }
    }

    public function index(Request $request): Response|JsonResponse
    {
        Gate::authorize('asset.view');

        return $this->browseResponse($request, 'assets/Index');
    }

    public function grouped(Request $request): Response|JsonResponse
    {
        Gate::authorize('asset.view');

        return $this->browseResponse($request, 'assets/Index');
    }

    public function browse(Request $request): Response|JsonResponse
    {
        Gate::authorize('asset.view');

        return $this->browseResponse($request, 'assets/Index');
    }

    /**
     * Shared grouped-browsing payload: classification tree, drill-down
     * breadcrumb/selection, and the paginated asset ledger for the
     * selected node (or null when no node is selected yet).
     *
     * @return array<string, mixed>
     */
    private function browsePayload(Request $request): array
    {
        $perPage = min((int) $request->integer('per_page', 15), 100);
        $initialLevel = $this->initialFilterLevel($request);
        $level = $request->string('level')->trim()->toString();
        $nodeId = $request->string('node')->trim()->toString();
        $allowedLevels = $this->allowedBrowseLevels();
        $validLevel = $level !== '' && in_array($level, $allowedLevels, true) && $nodeId !== '';
        $unclassified = $validLevel && $nodeId === self::UNCLASSIFIED_NODE;

        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->trim()->toString();
        $assetType = $request->string('asset_type')->trim()->toString();
        // 'all' dikirim oleh kontrol filter lama ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â treat sebagai tanpa filter,
        // bukan nilai kolom (pernah menolkan seluruh hasil).
        $assetType = in_array($assetType, ['fixed_asset', 'equipment'], true) ? $assetType : '';
        $department = $request->string('department')->trim()->toString();
        $condition = $request->string('condition')->trim()->toString();
        $location = $request->string('location')->trim()->toString();
        $itemId = $request->string('item_id')->trim()->toString();
        $brand = $request->string('brand')->trim()->toString();
        $model = $request->string('model')->trim()->toString();
        $serialNumber = $request->string('serial_number')->trim()->toString();
        $partNumber = $request->string('part_number')->trim()->toString();
        $vendorName = $request->string('vendor_name')->trim()->toString();
        // Preset cepat (chip di panel filter lanjutan) — dipetakan ke predikat
        // OR tersendiri supaya angka chip sama dengan hasil yang ditampilkan.
        $preset = $request->string('preset')->trim()->toString();
        $preset = in_array($preset, ['needs_repair', 'loaned', 'fixed_asset'], true) ? $preset : '';

        $tree = $this->buildBrowseTree();
        $breadcrumb = [];
        $selected = null;
        $descendantFallback = false;

        // Pencarian & filter bekerja juga tanpa memilih node (FR-04.1):
        // daftar tidak lagi null di root, hanya kandidat query yang beda.
        $assetsQuery = Asset::query()
            ->with([
                'item:id,name,code',
                'location:id,name',
                'department:id_department,nama_department',
                'assetGroup:id,code,name',
                'assetCategory:id,code,name',
                'assetCluster:id,code,name',
                'assetSubCluster:id,code,name',
            ]);

        // R6 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â enforcÃƒÂÃ‚Âµ department: aset diluar department login disembunyikan.
        // Role pengecualian (staff-asset, super-admin, administrator/admin-ho) lihat semua.
        $this->applyDepartmentFilter($assetsQuery);

        if ($validLevel) {
            $breadcrumb = $unclassified
                ? [['id' => self::UNCLASSIFIED_NODE, 'level' => $level, 'code' => null, 'name' => 'Tanpa Klasifikasi']]
                : $this->buildBreadcrumb($level, $nodeId);
            $selected = ['level' => $level, 'id' => $nodeId];
            $field = match ($level) {
                'group' => 'asset_group_id',
                'category' => 'asset_category_id',
                'cluster' => 'asset_cluster_id',
                'sub-cluster' => 'asset_sub_cluster_id',
                default => throw new LogicException("Unsupported browse level: {$level}"),
            };

            if ($unclassified) {
                $assetsQuery->whereNull($field);
            } else {
                $directCount = Asset::query()
                    ->where($field, $nodeId)
                    ->tap(fn (Builder $query) => $this->applyDepartmentFilter($query))
                    ->count();

                if ($directCount === 0) {
                    // Fallback turunan: node tanpa aset langsung tidak boleh
                    // menjadi dead-end ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â tampilkan semua aset di bawahnya.
                    $descendantIds = $this->descendantScopeIds($level, $nodeId);
                    $assetsQuery->where(function ($query) use ($field, $nodeId, $descendantIds): void {
                        $query->where($field, $nodeId);

                        foreach ($descendantIds as $descendantField => $ids) {
                            $query->orWhereIn($descendantField, $ids);
                        }
                    });
                    $descendantFallback = true;
                } else {
                    $assetsQuery->where($field, $nodeId);
                }
            }
        }

        $assets = $assetsQuery
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('kode_asset', 'like', "%{$search}%")
                ->orWhere('serial_number', 'like', "%{$search}%")
                ->orWhere('brand', 'like', "%{$search}%")
                ->orWhere('model', 'like', "%{$search}%")
                // FR-04.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pencarian juga mencocokkan nama item.
                ->orWhereHas('item', fn ($item) => $item->where('name', 'like', "%{$search}%"))))
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->when($assetType !== '', fn ($query) => $query->where('asset_type', $assetType))
            ->when($department !== '', fn ($query) => $query->where('department_id', $department))
            ->when($condition !== '', fn ($query) => $query->where('condition', $condition))
            // FR-04.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â filter lokasi pada halaman daftar aset.
            ->when($location !== '', fn ($query) => $query->where('location_id', $location))
            ->when($itemId !== '', fn ($query) => $query->where('item_id', $itemId))
            ->when($brand !== '', fn ($query) => $query->where('brand', 'like', "%{$brand}%"))
            ->when($model !== '', fn ($query) => $query->where('model', 'like', "%{$model}%"))
            ->when($serialNumber !== '', fn ($query) => $query->where('serial_number', 'like', "%{$serialNumber}%"))
            ->when($partNumber !== '', fn ($query) => $query->where('part_number', 'like', "%{$partNumber}%"))
            ->when($vendorName !== '', fn ($query) => $query->where('vendor_name', 'like', "%{$vendorName}%"))
            ->when($preset !== '', fn ($query) => $this->applyBrowsePreset($query, $preset))
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();

        // Ringkasan inventaris untuk strip KPI (total, tipe, siap operasional).
        // Dihitung dari query terfilter yang sama supaya konsisten dengan daftar.
        $summaryBase = Asset::query();
        $this->applyDepartmentFilter($summaryBase);

        $summaryTotal = (clone $summaryBase)->count();
        $summaryFixed = (clone $summaryBase)->where('asset_type', 'fixed_asset')->count();
        $summaryEquipment = (clone $summaryBase)->where('asset_type', 'equipment')->count();
        $summaryActive = (clone $summaryBase)->where('status', AssetStatus::ACTIVE->value)->count();

        $summary = [
            'total' => $summaryTotal,
            'fixed_asset' => $summaryFixed,
            'equipment' => $summaryEquipment,
            'active' => $summaryActive,
            'fixed_asset_pct' => $summaryTotal > 0 ? round($summaryFixed / $summaryTotal * 100, 1) : 0.0,
            'equipment_pct' => $summaryTotal > 0 ? round($summaryEquipment / $summaryTotal * 100, 1) : 0.0,
        ];

        return [
            'tree' => $tree,
            'selected' => $selected,
            'breadcrumb' => $breadcrumb,
            'assets' => $assets,
            'summary' => $summary,
            'presetCounts' => $this->browsePresetCounts(),
            'preset' => $preset,
            'descendantFallback' => $descendantFallback,
            'unclassifiedCount' => Asset::query()
                ->whereNull($this->unclassifiedColumnForRoot($initialLevel))
                ->tap(fn (Builder $query) => $this->applyDepartmentFilter($query))
                ->count(),
            'groups' => AssetGroup::query()->orderBy('sort_order')->get(['id', 'code', 'name']),
            'categories' => AssetCategory::query()->orderBy('sort_order')->get(['id', 'code', 'name', 'asset_group_id']),
            // Daftar item hanya dibutuhkan dialog impor ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â partial reload
            // tidak memintanya, jadi muat optional untuk memangkas payload browse.
            'items' => Inertia::optional(fn () => Item::query()->with('category:id,code')->orderBy('name')->get(['id', 'code', 'name', 'category_id'])),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'locations' => Location::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'asset_type' => $assetType,
                'department' => $department,
                'condition' => $condition,
                'location' => $location,
                'item_id' => $itemId,
                'brand' => $brand,
                'model' => $model,
                'serial_number' => $serialNumber,
                'part_number' => $partNumber,
                'vendor_name' => $vendorName,
                'level' => $validLevel ? $level : '',
                'node' => $validLevel ? $nodeId : '',
                'initialLevel' => $initialLevel,
                'descendantFallback' => $descendantFallback,
            ],
        ];
    }

    private function browseResponse(Request $request, string $component): Response|JsonResponse
    {
        $payload = $this->browsePayload($request);

        if ($request->boolean('json')) {
            return response()->json([
                'tree' => $payload['tree'],
                'selected' => $payload['selected'],
                'breadcrumb' => $payload['breadcrumb'],
                'assets' => $payload['assets'],
                'summary' => $payload['summary'],
                'descendantFallback' => $payload['descendantFallback'],
                'unclassifiedCount' => $payload['unclassifiedCount'],
                'filters' => $payload['filters'],
            ]);
        }

        return Inertia::render($component, $payload);
    }

    /**
     * @return array<int, BrowseNode>
     */
    private function buildBrowseTree(): array
    {
        // Indeks Klasifikasi memakai data klasifikasi aset yang sebenarnya:
        // akar pohon = Golongan (AssetGroup) lalu Kategori > Cluster > Sub-cluster.
        return AssetGroup::query()
            ->withCount(['categories', 'assets' => fn (Builder $query) => $this->applyDepartmentFilter($query)])
            ->with([
                'categories' => fn ($query) => $query
                    ->withCount(['clusters', 'assets' => fn (Builder $query) => $this->applyDepartmentFilter($query)])
                    ->orderBy('sort_order')
                    ->orderBy('code')
                    ->with([
                        'clusters' => fn ($query) => $query
                            ->withCount(['subClusters', 'assets' => fn (Builder $query) => $this->applyDepartmentFilter($query)])
                            ->orderBy('sort_order')
                            ->orderBy('code')
                            ->with([
                                'subClusters' => fn ($query) => $query
                                    ->withCount(['assets' => fn (Builder $query) => $this->applyDepartmentFilter($query)])
                                    ->orderBy('sort_order')
                                    ->orderBy('code'),
                            ]),
                    ]),
            ])
            ->orderBy('sort_order')
            ->orderBy('code')
            ->get()
            ->map(fn (AssetGroup $group) => $this->serializeBrowseGroup($group))
            ->values()
            ->all();
    }

    /** @return BrowseNode */
    private function serializeBrowseGroup(AssetGroup $group): array
    {
        return [
            'id' => $group->id,
            'code' => $group->code,
            'name' => $group->name,
            'description' => $group->description,
            'child_count' => $group->categories_count,
            'asset_count' => $group->assets_count,
            'level' => 'group',
            'children' => $group->categories->map(fn (AssetCategory $category) => $this->serializeBrowseCategory($category))->all(),
        ];
    }

    /** @return BrowseNode */
    private function serializeBrowseCategory(AssetCategory $category): array
    {
        return [
            'id' => $category->id,
            'code' => $category->code,
            'name' => $category->name,
            'description' => $category->description,
            'child_count' => $category->clusters_count,
            'asset_count' => $category->assets_count,
            'level' => 'category',
            'children' => $category->clusters->map(fn (AssetCluster $cluster) => $this->serializeBrowseCluster($cluster))->all(),
        ];
    }

    /** @return BrowseNode */
    private function serializeBrowseCluster(AssetCluster $cluster): array
    {
        return [
            'id' => $cluster->id,
            'code' => $cluster->code,
            'name' => $cluster->name,
            'description' => $cluster->description,
            'child_count' => $cluster->subClusters_count,
            'asset_count' => $cluster->assets_count,
            'level' => 'cluster',
            'children' => $cluster->subClusters->map(fn (AssetSubCluster $subCluster) => $this->serializeBrowseSubCluster($subCluster))->all(),
        ];
    }

    /** @return BrowseNode */
    private function serializeBrowseSubCluster(AssetSubCluster $subCluster): array
    {
        return [
            'id' => $subCluster->id,
            'code' => $subCluster->code,
            'name' => $subCluster->name,
            'description' => $subCluster->description,
            'notes' => $subCluster->notes,
            'child_count' => 0,
            'asset_count' => $subCluster->assets_count,
            'level' => 'sub-cluster',
            'children' => [],
        ];
    }

    /**
     * Browse levels permitted for the current user: staff see the deeper
     * category root; other roles start at cluster. Mirrors the tree root.
     *
     * @return array<int, string>
     */
    private function allowedBrowseLevels(): array
    {
        return ['group', 'category', 'cluster', 'sub-cluster'];
    }

    /**
     * Kolom "Tanpa Klasifikasi" mengikuti akar pohon peran: staf melihat
     * pohon kategori, role lain pohon cluster ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â hitungan orphan harus
     * cocok dengan simpul yang benar-benar dirender.
     */
    private function unclassifiedColumnForRoot(string $initialLevel): string
    {
        return match ($initialLevel) {
            'group' => 'asset_group_id',
            'category' => 'asset_category_id',
            default => 'asset_cluster_id',
        };
    }

    /**
     * Descendant classification ids per asset column, used by the
     * no-dead-end fallback: a scope with zero direct assets lists every
     * asset below it instead of an empty page.
     *
     * @return array<string, array<int, string>>
     */
    private function descendantScopeIds(string $level, string $nodeId): array
    {
        if ($level === 'sub-cluster') {
            return [];
        }

        if ($level === 'cluster') {
            return [
                'asset_sub_cluster_id' => AssetSubCluster::query()
                    ->where('asset_cluster_id', $nodeId)
                    ->pluck('id')
                    ->all(),
            ];
        }

        if ($level === 'group') {
            $categoryIds = AssetCategory::query()
                ->where('asset_group_id', $nodeId)
                ->pluck('id')
                ->all();
            $clusterIds = AssetCluster::query()
                ->whereIn('asset_category_id', $categoryIds)
                ->pluck('id')
                ->all();

            return [
                'asset_category_id' => $categoryIds,
                'asset_cluster_id' => $clusterIds,
                'asset_sub_cluster_id' => AssetSubCluster::query()
                    ->whereIn('asset_cluster_id', $clusterIds)
                    ->pluck('id')
                    ->all(),
            ];
        }

        // category level: ids of descendant clusters + sub-clusters.
        $clusterIds = AssetCluster::query()
            ->where('asset_category_id', $nodeId)
            ->pluck('id')
            ->all();

        return [
            'asset_cluster_id' => $clusterIds,
            'asset_sub_cluster_id' => AssetSubCluster::query()
                ->whereIn('asset_cluster_id', $clusterIds)
                ->pluck('id')
                ->all(),
        ];
    }

    /** @return array<int, array{id: string, level: string, code: string|null, name: string}> */
    private function buildBreadcrumb(string $level, string $nodeId): array
    {
        $levelModels = [
            'group' => AssetGroup::class,
            'category' => AssetCategory::class,
            'cluster' => AssetCluster::class,
            'sub-cluster' => AssetSubCluster::class,
        ];
        $parentLevels = [
            'category' => 'group',
            'cluster' => 'category',
            'sub-cluster' => 'cluster',
        ];

        $crumbs = [];
        $currentLevel = $level;
        $currentId = $nodeId;
        while (true) {
            if (! isset($levelModels[$currentLevel])) {
                break;
            }
            $model = $levelModels[$currentLevel];
            $node = $model::query()->where('id', $currentId)->first();
            if ($node === null) {
                break;
            }
            $crumbs[] = [
                'id' => $node->id,
                'level' => $currentLevel,
                'code' => $node->code,
                'name' => $node->name,
            ];
            $nextLevel = $parentLevels[$currentLevel] ?? null;
            if ($nextLevel === null) {
                break;
            }
            $parentId = match ($currentLevel) {
                'category' => $node instanceof AssetCategory ? $node->asset_group_id : null,
                'cluster' => $node instanceof AssetCluster ? $node->asset_category_id : null,
                'sub-cluster' => $node instanceof AssetSubCluster ? $node->asset_cluster_id : null,
                default => null,
            };
            if ($parentId === null) {
                break;
            }
            $currentLevel = $nextLevel;
            $currentId = $parentId;
        }

        return array_reverse($crumbs);
    }

    public function labels(Request $request): Response
    {
        Gate::authorize('asset.view');

        $validated = $request->validate(['ids' => ['required', 'array', 'min:1'], 'ids.*' => ['required', 'string']]);

        // R4 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cek ownership department: hanya aset di department login
        // yang boleh dicetak label (kecuali role bypass).
        $query = Asset::query()->whereKey($validated['ids']);
        $this->applyDepartmentFilter($query);

        $assets = $query->with($this->labelRelations())->orderBy('kode_asset')->get();

        // Jika user tanpa bypass dan none of requested ids visible ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ 403.
        if (! $this->hasDepartmentBypass() && $assets->isEmpty()) {
            abort(SymfonyResponse::HTTP_FORBIDDEN, 'Aset yang diminta tidak ada di department Anda.');
        }

        return Inertia::render('assets/Labels', ['assets' => $assets]);
    }

    public function labelsBatch(Request $request): Response
    {
        Gate::authorize('asset.view');

        // R1 / A6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â batch print hanya untuk role asset-staff.
        // Non-asset-staff: 403 (tombol disembunyikan di UI, URL langsung juga 403).
        if (! Auth::user()?->hasAnyRole(self::DEPT_BYPASS_ROLES)) {
            abort(SymfonyResponse::HTTP_FORBIDDEN, 'Hanya asset-staff yang boleh mencetak batch barcode.');
        }

        $query = Asset::query()->with($this->labelRelations())->orderBy('kode_asset');

        // R1 / A2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â filter department + tenant (tenant via global scope BelongsToTenant).
        // Role bypass (staff-asset, super-admin, administrator/admin-ho) lihat semua department.
        $this->applyDepartmentFilter($query);

        $assets = $query->get();

        return Inertia::render('assets/LabelsBatch', ['assets' => $assets]);
    }

    public function scan(): Response
    {
        Gate::authorize('asset.view');

        return Inertia::render('assets/Scan');
    }

    public function scanLookup(Request $request): JsonResponse
    {
        Gate::authorize('asset.view');

        $validated = $request->validate(['code' => ['required', 'string', 'max:100']]);
        $query = Asset::query()->where('kode_asset', $validated['code'])->with(['item:id,name,code', 'location:id,name', 'department:id_department,nama_department', 'assetGroup:id,code,name', 'assetCategory:id,code,name', 'assetCluster:id,code,name', 'assetSubCluster:id,code,name']);

        // R5 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â scan lookup cek department: aset di luar department login tidak ditemukan.
        $this->applyDepartmentFilter($query);

        $asset = $query->first();
        if ($asset === null) {
            // Satu pesan untuk dua sebab (kode benar-benar tak ada vs aset di
            // departemen lain). Sengaja TIDAK membedakan keduanya: mengonfirmasi
            // keberadaan aset di luar departemen user akan membocorkan data
            // antar department. Pesan ini tetap memberi jalan keluar (periksa
            // tag fisik / hubungi asset-staff) supaya petugas opname tidak
            // menyimpulkan datanya salah (kritik desain 2026-12-17).
            return response()->json([
                'message' => 'Kode tidak cocok dengan aset mana pun yang dapat Anda akses. Periksa kembali kode pada tag fisik, atau hubungi asset-staff bila unit berasal dari departemen lain.',
            ], 404);
        }

        return response()->json(['asset' => $asset]);
    }

    /**
     * Pencarian global untuk palette header (Ctrl/Cmd+K): aset (terfilter
     * department seperti scan lookup), lokasi, departemen, pegawai, dan item.
     * Master data hanya disertakan bila user memiliki izin view-nya.
     */
    public function globalSearch(Request $request): JsonResponse
    {
        Gate::authorize('asset.view');

        $empty = [
            'assets' => [],
            'locations' => [],
            'departments' => [],
            'employees' => [],
            'items' => [],
        ];

        $queryText = trim((string) $request->query('q', ''));
        if (mb_strlen($queryText) < 2) {
            return response()->json(['query' => $queryText, ...$empty]);
        }

        $like = "%{$queryText}%";

        $assetQuery = Asset::query()
            ->where(function ($query) use ($like) {
                $query->where('kode_asset', 'like', $like)
                    ->orWhere('serial_number', 'like', $like)
                    ->orWhere('brand', 'like', $like)
                    ->orWhere('model', 'like', $like)
                    ->orWhereHas('item', fn ($item) => $item
                        ->where('name', 'like', $like)
                        ->orWhere('code', 'like', $like));
            })
            ->with(['item:id,name,code', 'location:id,name'])
            ->orderBy('kode_asset')
            ->limit(8);

        $this->applyDepartmentFilter($assetQuery);

        $assets = $assetQuery->get()->map(fn (Asset $asset) => [
            'id' => $asset->id,
            'kode_asset' => $asset->kode_asset,
            'title' => $asset->item?->name ?? 'Aset',
            'subtitle' => collect([
                $asset->serial_number ? "SN {$asset->serial_number}" : null,
                $asset->location?->name,
            ])->filter()->implode(' · '),
        ])->values();

        $locations = Gate::allows('asset.location.view')
            ? Location::query()->where('name', 'like', $like)->orderBy('name')->limit(6)->get(['id', 'name'])
                ->map(fn (Location $location) => ['id' => $location->id, 'name' => $location->name, 'subtitle' => null])->values()
            : collect();

        $departments = Gate::allows('department.view')
            ? Department::query()
                ->where(fn ($query) => $query->where('nama_department', 'like', $like)->orWhere('kode_department', 'like', $like))
                ->orderBy('nama_department')->limit(6)->get(['id_department', 'nama_department', 'kode_department'])
                ->map(fn (Department $department) => [
                    'id' => $department->id_department,
                    'name' => $department->nama_department,
                    'subtitle' => $department->kode_department,
                ])->values()
            : collect();

        $employees = Gate::allows('employee.view')
            ? Employee::query()
                ->where(fn ($query) => $query->where('nama_employee', 'like', $like)->orWhere('nik_employee', 'like', $like))
                ->with('department:id_department,nama_department')
                ->orderBy('nama_employee')->limit(6)->get(['id_employee', 'nama_employee', 'nik_employee', 'id_department'])
                ->map(fn (Employee $employee) => [
                    'id' => $employee->id_employee,
                    'name' => $employee->nama_employee,
                    'subtitle' => $employee->department?->nama_department ?? $employee->nik_employee,
                ])->values()
            : collect();

        $items = Gate::allows('asset.item.view')
            ? Item::query()
                ->where(fn ($query) => $query->where('name', 'like', $like)->orWhere('code', 'like', $like))
                ->orderBy('name')->limit(6)->get(['id', 'name', 'code'])
                ->map(fn (Item $item) => ['id' => $item->id, 'name' => $item->name, 'subtitle' => $item->code])->values()
            : collect();

        return response()->json([
            'query' => $queryText,
            'assets' => $assets,
            'locations' => $locations,
            'departments' => $departments,
            'employees' => $employees,
            'items' => $items,
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('asset.create');

        return Inertia::render('assets/Create', $this->formProps());
    }

    public function show(string $tenant, string $asset): Response
    {
        Gate::authorize('asset.view');

        $asset = Asset::find($asset);
        if (! $asset) {
            abort(404);
        }

        // R4 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cek ownership department untuk tampilan detail aset.
        $this->enforceDepartmentOwnership($asset);

        $asset->load([
            'item:id,name,code',
            'location:id,name',
            'department:id_department,nama_department',
            'assetGroup:id,code,name',
            'assetCategory:id,code,name',
            'assetCluster:id,code,name',
            'assetSubCluster:id,code,name',
            'bookValues' => fn ($query) => $query->latest('period_ends_at')->limit(50),
            'histories' => fn ($query) => $query->latest()->limit(50),
        ]);

        return Inertia::render('assets/Show', [
            'asset' => $asset,
            'opname' => $this->assetOpnameStatus($asset),
            'transfers' => AssetTransfer::query()
                ->where('asset_id', $asset->id)
                ->with(['fromLocation:id,name', 'toLocation:id,name', 'requester:id,name'])
                ->latest()
                ->limit(50)
                ->get(),
        ]);
    }

    public function edit(string $tenant, string $asset): Response
    {
        Gate::authorize('asset.edit');

        $asset = Asset::find($asset);
        if (! $asset) {
            abort(404);
        }
        $asset->load(['item:id,name,code', 'location:id,name', 'department:id_department,nama_department', 'assetGroup:id,code,name', 'assetCategory:id,code,name', 'assetCluster:id,code,name', 'assetSubCluster:id,code,name']);

        return Inertia::render('assets/Edit', [...$this->formProps($asset->id), 'asset' => $asset]);
    }

    public function store(StoreAssetRequest $request): RedirectResponse
    {
        Gate::authorize('asset.create');

        $validated = $request->validated();
        $item = Item::query()->with('category')->whereKey($validated['item_id'])->firstOrFail();
        $chain = $item->category !== null ? $this->generateAssetCode->fromCategory($item->category) : $this->emptyChain();
        $asset = Asset::create([...$validated, ...$chain]);
        $this->recordHistory->record($asset, [['created', null, $asset->kode_asset ?? $asset->item_id ?? $asset->id]], $request->user());
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Aset berhasil ditambahkan.']);

        return redirect()->to($this->safeReturnTo($request) ?? route('tenant.assets.index', [
            'tenant' => Tenant::current()?->code,
        ]));
    }

    public function update(string $tenant, UpdateAssetRequest $request, string $asset): RedirectResponse
    {
        Gate::authorize('asset.edit');

        $asset = Asset::find($asset);
        if (! $asset) {
            abort(404);
        }

        // R7 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cek department ownership sebelum memperbarui aset.
        $this->enforceDepartmentOwnership($asset);

        // FR-07.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â aset terhapus tidak boleh diubah (kecuali statusnya sendiri).
        if ($asset->status === AssetStatus::DISPOSED) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Aset yang telah dihapus tidak dapat diperbarui.',
            ]);

            return back();
        }

        $validated = $request->validated();

        $itemId = $validated['item_id'] ?? $asset->item_id;
        $itemChanged = $itemId !== $asset->item_id;
        $data = $validated;
        if ($itemChanged) {
            $item = Item::query()->with('category')->whereKey($itemId)->firstOrFail();
            $chain = $item->category !== null ? $this->generateAssetCode->fromCategory($item->category, $asset->id) : $this->emptyChain();
            $data['kode_asset'] = $chain['kode_asset'] ?? $asset->kode_asset;
            $data['asset_group_id'] = $chain['asset_group_id'];
            $data['asset_category_id'] = $chain['asset_category_id'];
            $data['asset_cluster_id'] = $chain['asset_cluster_id'];
            $data['asset_sub_cluster_id'] = $chain['asset_sub_cluster_id'];
        }

        // FR-13.9 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â riwayat dicatat sebelum mutasi override agar nilai lama terbaca.
        $this->recordHistory->fromUpdate($asset, $validated, $data['kode_asset'] ?? null, $request->user());

        // Handle Manual Override
        if ($request->has('type_override_reason')) {
            $asset->type_override_reason = $request->input('type_override_reason');
            $asset->asset_type = $request->input('asset_type');
        }

        $asset->update($data);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Aset berhasil diperbarui.']);

        return redirect()->to($this->safeReturnTo($request) ?? route('tenant.assets.index', [
            'tenant' => Tenant::current()?->code,
        ]));
    }

    protected function initialFilterLevel(Request $request): string
    {
        // Indeks Klasifikasi selalu berakar di Golongan agar konsisten dengan
        // data klasifikasi aset (Golongan > Kategori > Cluster > Sub-cluster).
        return 'group';
    }

    private function safeReturnTo(Request $request): ?string
    {
        $returnTo = $request->query('return_to');
        if (! is_string($returnTo) || ! str_starts_with($returnTo, '/') || str_starts_with($returnTo, '//') || str_starts_with($returnTo, '/\\')) {
            return null;
        }

        return $returnTo;
    }

    /** @return array{kode_asset: null, asset_group_id: null, asset_category_id: null, asset_cluster_id: null, asset_sub_cluster_id: null} */
    private function emptyChain(): array
    {
        return ['kode_asset' => null, 'asset_group_id' => null, 'asset_category_id' => null, 'asset_cluster_id' => null, 'asset_sub_cluster_id' => null];
    }

    public function destroy(string $tenant, string $asset): RedirectResponse
    {
        Gate::authorize('asset.delete');

        $asset = Asset::find($asset);
        if (! $asset) {
            abort(404);
        }

        // R3 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cek department ownership sebelum menghapus aset.
        $this->enforceDepartmentOwnership($asset);

        // FR-07.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â aset yang telah dihapus tidak boleh dihapus dari sistem;
        // catatan pertahankan untuk keperluan audit.
        if ($asset->status === AssetStatus::DISPOSED) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Aset yang telah dihapus tidak dapat dihapus.',
            ]);

            return back();
        }

        $asset->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Aset berhasil dihapus.']);

        return back(302, [], route('tenant.assets.index', [
            'tenant' => Tenant::current()?->code,
        ]));
    }

    public function destroyBulk(Request $request): RedirectResponse
    {
        Gate::authorize('asset.delete');

        // R2 / A5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â validasi department_id: hanya aset di department login
        // yang boleh dihapus bulk (kecuali role bypass).
        $query = Asset::query()->whereKey($request->input('ids', []));
        $this->applyDepartmentFilter($query);

        $validated = $request->validate(['ids' => ['required', 'array', 'min:1'], 'ids.*' => ['required', 'uuid', Rule::exists('assets', 'id')->where('tenant_id', Tenant::current()?->id)]]);

        $assets = $query->get();
        foreach ($assets as $asset) {
            $asset->delete();
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => "{$assets->count()} aset berhasil dihapus."]);

        return back(302, [], route('tenant.assets.index', [
            'tenant' => Tenant::current()?->code,
        ]));
    }

    public function upload(UploadAssetMediaRequest $request): JsonResponse
    {
        Gate::authorize('asset.create');

        $tenantId = Tenant::current()->id;
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk('public');
        $path = $disk->putFile("assets/{$tenantId}/media", $request->file('file'));
        if (! is_string($path)) {
            return response()->json(['message' => 'Tidak dapat menyimpan file.'], 500);
        }

        return response()->json(['url' => $disk->url($path)]);
    }

    public function importTemplate(GenerateAssetImportTemplateAction $action): BinaryFileResponse
    {
        Gate::authorize('asset.create');

        $path = storage_path('app/'.'temp-import-aset-'.uniqid().'.xlsx');
        $action($path);

        return response()->download($path, 'template-import-aset.xlsx')->deleteFileAfterSend(true);
    }

    public function import(ImportAssetsRequest $request, ImportAssetsAction $action): RedirectResponse
    {
        Gate::authorize('asset.create');

        $file = $request->file('file');
        if (! $file instanceof UploadedFile) {
            throw new \RuntimeException('File upload tidak valid.');
        }
        $tempPath = $file->store('assets/imports', ['disk' => 'local']);
        if (! is_string($tempPath)) {
            throw new \RuntimeException('Tidak dapat menyimpan file sementara.');
        }
        $result = $action(Storage::disk('local')->path($tempPath), $request->string('item_id')->toString() !== '' ? Item::find($request->string('item_id')->toString()) : null);
        Storage::disk('local')->delete($tempPath);

        $message = $result['skipped'] > 0 ? "{$result['imported']} aset diimpor, {$result['skipped']} baris dilewati." : "{$result['imported']} aset berhasil diimpor.";
        $details = collect($result['errors'])->take(3)->pluck('message')->implode(' | ');
        Inertia::flash('toast', ['type' => $details === '' && $result['skipped'] === 0 ? 'success' : 'warning', 'message' => $details === '' ? $message : "{$message} {$details}"]);

        // Full per-row detail for the import result panel; capped to keep the
        // session payload sane on huge spreadsheets (toast carries the summary).
        Inertia::flash('import_report', [
            'imported' => $result['imported'],
            'skipped' => $result['skipped'],
            'total_errors' => count($result['errors']),
            'errors' => collect($result['errors'])->take(250)->all(),
        ]);

        return redirect()->route('tenant.assets.index', [
            'tenant' => Tenant::current()?->code,
        ]);
    }

    /** @return array<int, string> */
    private function labelRelations(): array
    {
        return ['item:id,name,code', 'assetGroup:id,code,name', 'assetCategory:id,code,name', 'assetCluster:id,code,name', 'assetSubCluster:id,code,name'];
    }

    /** @return array<string, mixed> */
    private function formProps(?string $exceptAssetId = null): array
    {
        return [
            'items' => Item::query()
                ->with('category:id,code,name,classification_type')
                ->orderBy('name')
                ->get(['id', 'code', 'name', 'category_id'])
                ->map(fn (Item $item): array => [
                    'id' => $item->id,
                    'code' => $item->code,
                    'name' => $item->name,
                    'category_code' => $item->category?->code,
                    // Metadata klasifikasi untuk memfilter pilihan item di form.
                    'asset_type' => $item->category?->classification_type?->toAssetType(),
                    'classification_label' => $item->category?->name,
                ])
                ->values(),
            'locations' => Location::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'employees' => Employee::query()->orderBy('nama_employee')->get(['id_employee', 'nama_employee']),
            'nextSequences' => $this->generateAssetCode->nextSequenceMap($exceptAssetId),
        ];
    }

    /**
     * Laporan Daftar Aset - halaman utama.
     */
    public function report(AssetReportFilterRequest $request): Response
    {
        Gate::authorize('asset.view');

        $filters = $request->filters();
        $reportQuery = new AssetReportQuery($request->queryFilters(), $request->user());
        $query = $reportQuery->build();

        $assets = $query->paginate($request->perPage())->withQueryString();

        return Inertia::render('assets/Report', [
            'assets' => $assets,
            'filters' => $filters,
            'departmentScoped' => $reportQuery->isDepartmentScoped(),
            'summary' => [
                'total_assets' => $assets->total(),
                'total_purchase_price' => (string) ((clone $query)->sum('purchase_price') ?? 0),
                'total_acquisition_cost' => (string) ((clone $query)->sum('acquisition_cost') ?? 0),
            ],
            'sort' => [
                'column' => $request->sortColumn(),
                'direction' => $request->sortDirection(),
            ],
            'items' => Item::query()->orderBy('name')->get(['id', 'code', 'name']),
            'locations' => Location::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'employees' => Employee::query()->orderBy('nama_employee')->get(['id_employee', 'nama_employee']),
        ]);
    }

    /**
     * Ekspor inventaris Data Aset (filter panel lanjutan) ke XLSX atau PDF.
     * Menghasilkan persis baris yang sedang ditampilkan di halaman browse.
     */
    public function exportBrowse(Request $request, AssetReportExporter $exporter): SymfonyResponse
    {
        Gate::authorize('asset.view');

        $format = $request->string('format')->trim()->toString();
        $format = $format === 'pdf' ? 'pdf' : 'xlsx';

        $columns = $request->array('columns');
        $columns = is_array($columns) ? array_values(array_intersect($columns, array_keys(AssetReportExporter::COLUMNS))) : [];

        if ($columns === []) {
            $columns = AssetReportExporter::DEFAULT_COLUMNS;
        }

        $query = $this->browseExportQuery($request);

        if ($format === 'pdf') {
            return $exporter->pdf($query, $columns, $this->browseExportSummary($request));
        }

        return $exporter->xlsx($query, $columns);
    }

    /**
     * Query inventaris dengan filter browse yang sama seperti halaman Data Aset.
     *
     * @return Builder<Asset>
     */
    private function browseExportQuery(Request $request): Builder
    {
        $query = Asset::query()->with([
            'item:id,name,code',
            'location:id,name',
            'department:id_department,nama_department',
            'assetGroup:id,code,name',
            'assetCategory:id,code,name',
            'assetCluster:id,code,name',
            'assetSubCluster:id,code,name',
        ]);

        $this->applyDepartmentFilter($query);

        $level = $request->string('level')->trim()->toString();
        $nodeId = $request->string('node')->trim()->toString();
        $allowedLevels = $this->allowedBrowseLevels();
        $validLevel = $level !== '' && in_array($level, $allowedLevels, true) && $nodeId !== '' && $nodeId !== self::UNCLASSIFIED_NODE;

        if ($validLevel) {
            $field = match ($level) {
                'group' => 'asset_group_id',
                'category' => 'asset_category_id',
                'cluster' => 'asset_cluster_id',
                'sub-cluster' => 'asset_sub_cluster_id',
                default => 'asset_group_id',
            };

            $descendantIds = $this->descendantScopeIds($level, $nodeId);

            $query->where(function ($inner) use ($field, $nodeId, $descendantIds): void {
                $inner->where($field, $nodeId);

                foreach ($descendantIds as $descendantField => $ids) {
                    $inner->orWhereIn($descendantField, $ids);
                }
            });
        }

        $search = $request->string('search')->trim()->toString();

        if ($search !== '') {
            $query->where(fn ($inner) => $inner
                ->where('kode_asset', 'like', "%{$search}%")
                ->orWhere('serial_number', 'like', "%{$search}%")
                ->orWhere('brand', 'like', "%{$search}%")
                ->orWhere('model', 'like', "%{$search}%")
                ->orWhereHas('item', fn ($item) => $item->where('name', 'like', "%{$search}%")));
        }

        $status = $request->string('status')->trim()->toString();

        if ($status !== '') {
            $query->where('status', $status);
        }

        $assetType = $request->string('asset_type')->trim()->toString();

        if (in_array($assetType, ['fixed_asset', 'equipment'], true)) {
            $query->where('asset_type', $assetType);
        }

        $department = $request->string('department')->trim()->toString();

        if ($department !== '') {
            $query->where('department_id', $department);
        }

        $condition = $request->string('condition')->trim()->toString();

        if ($condition !== '') {
            $query->where('condition', $condition);
        }

        $location = $request->string('location')->trim()->toString();

        if ($location !== '') {
            $query->where('location_id', $location);
        }

        $itemId = $request->string('item_id')->trim()->toString();

        if ($itemId !== '') {
            $query->where('item_id', $itemId);
        }

        $preset = $request->string('preset')->trim()->toString();

        if (in_array($preset, ['needs_repair', 'loaned', 'fixed_asset'], true)) {
            $this->applyBrowsePreset($query, $preset);
        }

        return $query->orderBy('created_at', 'desc');
    }

    /**
     * Ringkasan filter aktif untuk header ekspor (label terbaca manusia).
     *
     * @return array<string, string>
     */
    private function browseExportSummary(Request $request): array
    {
        $labels = [
            'search' => 'Kata Kunci',
            'status' => 'Status',
            'asset_type' => 'Tipe Aset',
            'department' => 'Department',
            'condition' => 'Kondisi',
            'location' => 'Lokasi',
            'item_id' => 'Item',
            'preset' => 'Preset',
        ];

        $presetLabels = [
            'needs_repair' => 'Rusak Berat / Perbaikan',
            'loaned' => 'Sedang Dipinjam',
            'fixed_asset' => 'Aktiva Tetap',
        ];

        $summary = [];

        foreach ($labels as $key => $label) {
            $value = $request->string($key)->trim()->toString();

            if ($value === '') {
                continue;
            }

            if ($key === 'item_id') {
                $value = (string) (Item::query()->whereKey($value)->value('name') ?? $value);
            } elseif ($key === 'location') {
                $value = (string) (Location::query()->whereKey($value)->value('name') ?? $value);
            } elseif ($key === 'department') {
                $value = (string) (Department::query()->where('id_department', $value)->value('nama_department') ?? $value);
            } elseif ($key === 'status') {
                $value = AssetStatus::tryFrom($value)?->label() ?? $value;
            } elseif ($key === 'asset_type') {
                $value = match ($value) {
                    'fixed_asset' => 'Aktiva Tetap',
                    'equipment' => 'Peralatan',
                    default => $value,
                };
            } elseif ($key === 'preset') {
                $value = $presetLabels[$value] ?? $value;
            }

            $summary[$label] = $value;
        }

        return $summary;
    }

    /**
     * Export laporan ke XLSX atau PDF.
     */
    public function exportReport(AssetReportFilterRequest $request, AssetReportExporter $exporter): SymfonyResponse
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
     * Ringkasan filter aktif untuk header PDF (label → nilai terbaca).
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, string>
     */
    private function filterSummary(array $filters): array
    {
        $labels = [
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
}
