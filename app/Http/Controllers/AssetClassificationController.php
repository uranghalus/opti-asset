<?php

namespace App\Http\Controllers;

use App\Actions\ImportClassificationsAction;
use App\Enums\ClassificationType;
use App\Models\Asset;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * @phpstan-type SerializedSubCluster array{
 *     id: string,
 *     code: string|null,
 *     name: string,
 *     description: string|null,
 *     notes: string|null,
 *     is_active: bool,
 *     asset_code_prefix: string|null,
 *     asset_count: int<0, max>,
 *     item_count: int<0, max>,
 *     level: string,
 * }
 * @phpstan-type SerializedCluster array{
 *     id: string,
 *     code: string|null,
 *     name: string,
 *     description: string|null,
 *     child_count: int<0, max>,
 *     is_active: bool,
 *     asset_code_prefix: string|null,
 *     asset_count: int<0, max>,
 *     level: string,
 *     children: array<int, SerializedSubCluster>,
 * }
 * @phpstan-type SerializedCategory array{
 *     id: string,
 *     code: string|null,
 *     name: string,
 *     description: string|null,
 *     child_count: int<0, max>,
 *     is_active: bool,
 *     asset_code_prefix: string|null,
 *     asset_count: int<0, max>,
 *     level: string,
 *     children: array<int, SerializedCluster>,
 * }
 * @phpstan-type SerializedGroup array{
 *     id: string,
 *     code: string|null,
 *     name: string,
 *     description: string|null,
 *     classification_type: string|null,
 *     child_count: int<0, max>,
 *     is_active: bool,
 *     asset_code_prefix: string|null,
 *     asset_count: int<0, max>,
 *     level: string,
 *     children: array<int, SerializedCategory>,
 * }
 */
class AssetClassificationController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('asset.classification.view');

        $tenantId = Tenant::current()?->id;

        $cacheKey = "classification.tree.{$tenantId}";

        $producer = fn (): array => [
            'groups' => $this->buildTree(),
            'stats' => $this->buildStats($tenantId),
        ];

        $payload = Cache::remember($cacheKey, now()->addDay(), $producer);

        // Entri dari kode lama (sebelum payload dibungkus groups+stats)
        // berbentuk groups-list polos; lupakan dan hitung ulang agar tidak
        // membaca kunci yang tidak ada.
        if (! is_array($payload) || ! array_key_exists('groups', $payload) || ! array_key_exists('stats', $payload)) {
            Cache::forget($cacheKey);

            $payload = Cache::remember($cacheKey, now()->addDay(), $producer);
        }

        return Inertia::render('asset-classification', [
            'groups' => $payload['groups'],
            'classification_stats' => $payload['stats'],
            'classification_v2' => (bool) config('features.classification_v2'),
        ]);
    }

    /** @return array<int, SerializedGroup> */
    private function buildTree(): array
    {
        return AssetGroup::query()
            ->withCount('categories')
            ->withCount('assets')
            ->with([
                'categories' => fn ($query) => $query
                    ->withCount('clusters')
                    ->withCount('assets')
                    ->orderBy('sort_order')
                    ->orderBy('code')
                    ->with([
                        'clusters' => fn ($query) => $query
                            ->withCount('subClusters')
                            ->withCount('assets')
                            ->orderBy('sort_order')
                            ->orderBy('code')
                            ->with([
                                'subClusters' => fn ($query) => $query
                                    ->withCount('assets')
                                    ->orderBy('sort_order')
                                    ->orderBy('code'),
                            ]),
                    ]),
            ])
            ->orderBy('sort_order')
            ->orderBy('code')
            ->get()
            ->map(fn (AssetGroup $group) => $this->serializeGroup($group))
            ->values()
            ->all();
    }

    /** @return SerializedGroup */
    private function serializeGroup(AssetGroup $group): array
    {
        return [
            'id' => $group->id,
            'code' => $group->code,
            'name' => $group->name,
            'description' => $group->description,
            'classification_type' => $group->classification_type?->value,
            'child_count' => $group->categories_count,
            'is_active' => (bool) $group->is_active,
            'asset_code_prefix' => $group->asset_code_prefix,
            'asset_count' => $group->assets_count,
            'level' => 'group',
            'children' => $group->categories
                ->map(fn (AssetCategory $category): array => [
                    'id' => $category->id,
                    'code' => $category->code,
                    'name' => $category->name,
                    'description' => $category->description,
                    'child_count' => $category->clusters_count,
                    'is_active' => (bool) $category->is_active,
                    'asset_code_prefix' => $category->asset_code_prefix,
                    'asset_count' => $category->assets_count,
                    'level' => 'category',
                    'children' => $category->clusters
                        ->map(fn (AssetCluster $cluster): array => [
                            'id' => $cluster->id,
                            'code' => $cluster->code,
                            'name' => $cluster->name,
                            'description' => $cluster->description,
                            'child_count' => $cluster->sub_clusters_count,
                            'is_active' => (bool) $cluster->is_active,
                            'asset_code_prefix' => $cluster->asset_code_prefix,
                            'asset_count' => $cluster->assets_count,
                            'level' => 'cluster',
                            'children' => $cluster->subClusters
                                ->map(fn (AssetSubCluster $subCluster): array => [
                                    'id' => $subCluster->id,
                                    'code' => $subCluster->code,
                                    'name' => $subCluster->name,
                                    'description' => $subCluster->description,
                                    'notes' => $subCluster->notes,
                                    'is_active' => (bool) $subCluster->is_active,
                                    'asset_code_prefix' => $subCluster->asset_code_prefix,
                                    'asset_count' => $subCluster->assets_count,
                                    'item_count' => $subCluster->assets_count,
                                    'level' => 'sub-cluster',
                                ])
                                ->values()
                                ->all(),
                        ])
                        ->values()
                        ->all(),
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array{total_classifications: int, total_assets: int, classified_assets: int, unclassified_assets: int}
     */
    private function buildStats(?string $tenantId): array
    {
        $totalAssets = Asset::query()
            ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
            ->count();
        $classifiedAssets = Asset::query()
            ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
            ->whereNotNull('asset_group_id')
            ->count();

        $totalClassifications = AssetGroup::query()
            ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
            ->count()
            + AssetCategory::query()
                ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
                ->count()
            + AssetCluster::query()
                ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
                ->count()
            + AssetSubCluster::query()
                ->when($tenantId !== null, fn ($query) => $query->where('tenant_id', $tenantId))
                ->count();

        return [
            'total_classifications' => $totalClassifications,
            'total_assets' => $totalAssets,
            'classified_assets' => $classifiedAssets,
            'unclassified_assets' => $totalAssets - $classifiedAssets,
        ];
    }

    public function storeGroup(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.create');

        $validated = $request->validate([
            'classification_type' => ['required', Rule::enum(ClassificationType::class)],
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_groups')->where(fn ($query) => $query
                    ->where('tenant_id', Tenant::current()?->id)
                    ->where('classification_type', $request->input('classification_type'))),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        AssetGroup::create($validated);

        return back()->with('success', 'Golongan berhasil ditambahkan.');
    }

    public function updateGroup(string $tenant, Request $request, string $group): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        $group = AssetGroup::find($group);
        if (! $group) {
            abort(404);
        }

        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_groups')->ignore($group->id)->where(fn ($query) => $query
                    ->where('tenant_id', $group->tenant_id)
                    ->where('classification_type', $group->classification_type?->value)),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        $group->update($validated);

        return back()->with('success', 'Golongan berhasil diperbarui.');
    }

    public function destroyGroup(string $tenant, string $group): RedirectResponse
    {
        Gate::authorize('asset.classification.delete');

        $group = AssetGroup::find($group);
        if (! $group) {
            abort(404);
        }

        $group->delete();

        return back()->with('success', 'Golongan berhasil dihapus.');
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.create');

        $validated = $request->validate([
            'asset_group_id' => ['required', 'string'],
            'classification_type' => ['required', Rule::enum(ClassificationType::class)],
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_categories')->where(fn ($query) => $query
                    ->where('asset_group_id', $request->input('asset_group_id'))
                    ->where('classification_type', $request->input('classification_type'))),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        $group = AssetGroup::whereKey($validated['asset_group_id'])->firstOrFail();
        $this->assertChildTypeMatches($group->classification_type, $validated['classification_type'], 'golongan');

        $group->categories()->create($validated);

        return back()->with('success', 'Kategori berhasil ditambahkan.');
    }

    public function updateCategory(string $tenant, Request $request, string $category): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        $category = AssetCategory::find($category);
        if (! $category) {
            abort(404);
        }

        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_categories')->ignore($category->id)->where(fn ($query) => $query
                    ->where('asset_group_id', $category->asset_group_id)
                    ->where('classification_type', $category->classification_type?->value)),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        $category->update($validated);

        return back()->with('success', 'Kategori berhasil diperbarui.');
    }

    public function destroyCategory(string $tenant, string $category): RedirectResponse
    {
        Gate::authorize('asset.classification.delete');

        $category = AssetCategory::find($category);
        if (! $category) {
            abort(404);
        }

        $category->delete();

        return back()->with('success', 'Kategori berhasil dihapus.');
    }

    public function storeCluster(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.create');

        $validated = $request->validate([
            'asset_category_id' => ['required', 'string'],
            'classification_type' => ['required', Rule::enum(ClassificationType::class)],
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_clusters')->where(fn ($query) => $query
                    ->where('asset_category_id', $request->input('asset_category_id'))
                    ->where('classification_type', $request->input('classification_type'))),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        $category = AssetCategory::whereKey($validated['asset_category_id'])->firstOrFail();
        $this->assertChildTypeMatches($category->classification_type, $validated['classification_type'], 'kategori');

        $category->clusters()->create($validated);

        return back()->with('success', 'Cluster berhasil ditambahkan.');
    }

    public function updateCluster(string $tenant, Request $request, string $cluster): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        $cluster = AssetCluster::find($cluster);
        if (! $cluster) {
            abort(404);
        }

        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_clusters')->ignore($cluster->id)->where(fn ($query) => $query
                    ->where('asset_category_id', $cluster->asset_category_id)
                    ->where('classification_type', $cluster->classification_type?->value)),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
        ]);

        $cluster->update($validated);

        return back()->with('success', 'Cluster berhasil diperbarui.');
    }

    public function destroyCluster(string $tenant, string $cluster): RedirectResponse
    {
        Gate::authorize('asset.classification.delete');

        $cluster = AssetCluster::find($cluster);
        if (! $cluster) {
            abort(404);
        }

        $cluster->delete();

        return back()->with('success', 'Cluster berhasil dihapus.');
    }

    public function storeSubCluster(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.create');

        $validated = $request->validate([
            'asset_cluster_id' => ['required', 'string'],
            'classification_type' => ['required', Rule::enum(ClassificationType::class)],
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_sub_clusters')->where(fn ($query) => $query
                    ->where('asset_cluster_id', $request->input('asset_cluster_id'))
                    ->where('classification_type', $request->input('classification_type'))),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
            'notes' => ['nullable', 'string'],
        ]);

        $cluster = AssetCluster::whereKey($validated['asset_cluster_id'])->firstOrFail();
        $this->assertChildTypeMatches($cluster->classification_type, $validated['classification_type'], 'cluster');

        $cluster->subClusters()->create($validated);

        return back()->with('success', 'Sub Cluster berhasil ditambahkan.');
    }

    public function updateSubCluster(string $tenant, Request $request, string $subCluster): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        $subCluster = AssetSubCluster::find($subCluster);
        if (! $subCluster) {
            abort(404);
        }

        $validated = $request->validate([
            'code' => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('asset_sub_clusters')->ignore($subCluster->id)->where(fn ($query) => $query
                    ->where('asset_cluster_id', $subCluster->asset_cluster_id)
                    ->where('classification_type', $subCluster->classification_type?->value)),
            ],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
            'asset_code_prefix' => ['nullable', 'string', 'max:20'],
            'notes' => ['nullable', 'string'],
        ]);

        $subCluster->update($validated);

        return back()->with('success', 'Sub Cluster berhasil diperbarui.');
    }

    public function destroySubCluster(string $tenant, string $subCluster): RedirectResponse
    {
        Gate::authorize('asset.classification.delete');

        $subCluster = AssetSubCluster::find($subCluster);
        if (! $subCluster) {
            abort(404);
        }

        $subCluster->delete();

        return back()->with('success', 'Sub Cluster berhasil dihapus.');
    }

    public function reorder(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        $validated = $request->validate([
            'level' => ['required', Rule::in(['group', 'category', 'cluster', 'sub-cluster'])],
            'parent_id' => ['nullable', 'string'],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string'],
        ]);

        $level = $validated['level'];
        $model = $this->modelForLevel($level);

        if ($model === null) {
            throw ValidationException::withMessages(['level' => 'Level klasifikasi tidak valid.']);
        }

        if ($level === 'group' && $validated['parent_id'] !== null) {
            throw ValidationException::withMessages(['parent_id' => 'Golongan tidak memiliki induk.']);
        }

        // Tenant-scoped ownership: every id must belong to the current tenant.
        if ($model::whereKey($validated['ids'])->count() !== count($validated['ids'])) {
            throw ValidationException::withMessages(['ids' => 'Item tidak ditemukan.']);
        }

        $parentId = $validated['parent_id'];

        if ($parentId !== null) {
            $parent = $this->resolveParent($level, $parentId);
            $this->assertReparentTypeMatches($model, $validated['ids'], $parent);
        }

        $this->applyOrder(
            level: $level,
            ids: $validated['ids'],
            parentId: $parentId,
        );

        return back();
    }

    public function destroyBulk(Request $request): RedirectResponse
    {
        Gate::authorize('asset.classification.delete');

        $validated = $request->validate([
            'level' => ['required', Rule::in(['group', 'category', 'cluster', 'sub-cluster'])],
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string'],
        ]);

        $model = $this->modelForLevel($validated['level']);

        if ($model === null) {
            throw ValidationException::withMessages(['level' => 'Level klasifikasi tidak valid.']);
        }

        // Tenant-scoped ownership: every id must belong to the current tenant.
        if ($model::whereKey($validated['ids'])->count() !== count($validated['ids'])) {
            throw ValidationException::withMessages(['ids' => 'Item tidak ditemukan.']);
        }

        DB::transaction(function () use ($model, $validated): void {
            $model::whereKey($validated['ids'])->get()->each->delete();
        });

        return back()->with('success', count($validated['ids']).' item berhasil dihapus.');
    }

    /**
     * The child's type must match its parent's: the composite FK would reject
     * the insert, so reject it here with a clear message. A parent without a
     * type (unbackfilled) cannot take typed children.
     */
    private function assertChildTypeMatches(?ClassificationType $parentType, string $childType, string $parentLabel): void
    {
        $type = ClassificationType::from($childType);

        if ($parentType === null) {
            throw ValidationException::withMessages([
                'classification_type' => ucfirst($parentLabel).' induk belum memiliki tipe klasifikasi. Pilih induk yang sudah bertipe.',
            ]);
        }

        if ($parentType !== $type) {
            throw ValidationException::withMessages([
                'classification_type' => "Tipe klasifikasi harus sama dengan {$parentLabel} induk ({$parentType->label()}).",
            ]);
        }
    }

    /**
     * Resolve the reparent target through the tenant scope (404 on
     * cross-tenant or missing parents instead of silent reassignment).
     */
    private function resolveParent(string $level, string $parentId): AssetGroup|AssetCategory|AssetCluster
    {
        $parent = match ($level) {
            'category' => AssetGroup::whereKey($parentId)->first(),
            'cluster' => AssetCategory::whereKey($parentId)->first(),
            'sub-cluster' => AssetCluster::whereKey($parentId)->first(),
            default => null,
        };

        if ($parent === null) {
            throw ValidationException::withMessages(['parent_id' => 'Induk tidak ditemukan.']);
        }

        return $parent;
    }

    /**
     * Every moved node must share the reparent target's type — the composite
     * FK would reject the move, so reject it here with a clear message.
     *
     * @param  class-string<AssetGroup|AssetCategory|AssetCluster|AssetSubCluster>  $model
     * @param  array<int, string>  $ids
     */
    private function assertReparentTypeMatches(string $model, array $ids, AssetGroup|AssetCategory|AssetCluster $parent): void
    {
        $nodes = $model::whereKey($ids)->get();

        foreach ($nodes as $node) {
            if ($parent->classification_type === null) {
                throw ValidationException::withMessages([
                    'parent_id' => 'Induk belum memiliki tipe klasifikasi. Pilih induk yang sudah bertipe.',
                ]);
            }

            if ($node->classification_type !== $parent->classification_type) {
                throw ValidationException::withMessages([
                    'parent_id' => 'Tipe klasifikasi item harus sama dengan induknya.',
                ]);
            }
        }
    }

    public function import(Request $request, ImportClassificationsAction $action): RedirectResponse
    {
        Gate::authorize('asset.classification.edit');

        if ($request->hasFile('file')) {
            $validated = $request->validate([
                'file' => ['required', 'file', 'mimes:xlsx,csv,xls,ods', 'max:5120'],
            ]);

            /** @var UploadedFile $file */
            $file = $validated['file'];
            $tempPath = $file->store('classification/imports', ['disk' => 'local']);

            if (! is_string($tempPath)) {
                throw new \RuntimeException('Tidak dapat menyimpan file sementara.');
            }

            try {
                $summary = $action->fromFile(Storage::disk('local')->path($tempPath));
            } finally {
                Storage::disk('local')->delete($tempPath);
            }

            return $this->flashedImportSummary($summary);
        }

        $validated = $request->validate([
            'rows' => ['required', 'array', 'min:1'],
            'rows.*.level' => ['required', Rule::in(['group', 'category', 'cluster', 'sub-cluster'])],
            'rows.*.name' => ['required', 'string', 'max:255'],
            'rows.*.tipe' => ['required', Rule::in(['peralatan', 'aktiva_tetap'])],
            'rows.*.code' => ['nullable', 'string', 'max:20'],
            'rows.*.description' => ['nullable', 'string'],
            'rows.*.parent_code' => ['nullable', 'string', 'max:20'],
        ]);

        $summary = $action->fromRows($validated['rows']);

        return $this->flashedImportSummary($summary);
    }

    /**
     * Send both the human message and the machine-readable counts so the
     * client can render an honest success/warning toast. Skipped reasons are
     * capped so a mostly-invalid sheet cannot bloat the redirect payload.
     *
     * @param  array{created: int, updated: int, skipped: array<int, string>}  $summary
     */
    private function flashedImportSummary(array $summary): RedirectResponse
    {
        return Inertia::flash([
            'success' => $this->importSummaryMessage($summary),
            'import_summary' => [
                'created' => $summary['created'],
                'updated' => $summary['updated'],
                'skipped' => array_slice($summary['skipped'], 0, 3),
                'skipped_count' => count($summary['skipped']),
            ],
        ])->back();
    }

    /**
     * @param  array{created: int, updated: int, skipped: array<int, string>}  $summary
     */
    private function importSummaryMessage(array $summary): string
    {
        $message = "{$summary['created']} dibuat, {$summary['updated']} diperbarui.";

        if ($summary['skipped'] !== []) {
            $message .= ' Dilewati: '.implode('; ', array_slice($summary['skipped'], 0, 3));

            if (count($summary['skipped']) > 3) {
                $message .= sprintf(' (+%d lainnya)', count($summary['skipped']) - 3);
            }
        }

        return $message;
    }

    /** @param non-empty-array<int, string> $ids */
    private function applyOrder(string $level, array $ids, ?string $parentId): void
    {
        $parentField = match ($level) {
            'category' => 'asset_group_id',
            'cluster' => 'asset_category_id',
            'sub-cluster' => 'asset_cluster_id',
            default => null,
        };

        $model = $this->modelForLevel($level);

        if ($model === null) {
            throw new \LogicException('Unsupported classification level.');
        }

        DB::transaction(function () use ($model, $ids, $parentField, $parentId): void {
            $models = $model::whereKey($ids)->get()->keyBy('id');

            foreach ($ids as $index => $id) {
                $record = $models->get($id);

                // Ids and parents are ownership-checked before this point.
                if (! $record) {
                    continue;
                }

                if ($parentField !== null && $parentId !== null) {
                    $record->setAttribute($parentField, $parentId);
                }

                $record->sort_order = $index;
                $record->save();
            }
        });
    }

    /**
     * @return class-string<AssetGroup|AssetCategory|AssetCluster|AssetSubCluster>|null
     */
    private function modelForLevel(string $level): ?string
    {
        return match ($level) {
            'group' => AssetGroup::class,
            'category' => AssetCategory::class,
            'cluster' => AssetCluster::class,
            'sub-cluster' => AssetSubCluster::class,
            default => null,
        };
    }
}
