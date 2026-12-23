<?php

namespace App\Http\Controllers;

use App\Actions\GenerateCategoriesFromClassificationsAction;
use App\Enums\ClassificationLevel;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\Category;
use App\Models\Item;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    /** @var array<int, int> */
    private const ALLOWED_PER_PAGE = [8, 16, 32];

    /** @var array<int, string> */
    private const USAGE_FILTERS = ['used', 'unused'];

    /** @var array<int, string> */
    private const SORTS = ['name', '-name', 'code', '-code'];

    public function index(Request $request): Response
    {
        Gate::authorize('asset.category.view');

        $search = $request->string('search')->trim()->toString();
        $sort = $request->string('sort')->trim()->toString();
        $sort = in_array($sort, self::SORTS, true) ? $sort : '';
        $level = $request->string('level')->trim()->toString();
        $level = ClassificationLevel::tryFrom($level) !== null ? $level : '';
        $status = $request->string('status')->trim()->toString();
        $status = in_array($status, self::USAGE_FILTERS, true) ? $status : '';
        $perPage = (int) $request->integer('per_page', 8);
        $perPage = in_array($perPage, self::ALLOWED_PER_PAGE, true) ? $perPage : 8;

        $maps = $this->buildClassificationMaps();
        $assetGroups = $maps['asset_groups'];

        $group = $request->string('group')->trim()->toString();
        if ($group !== '' && ! in_array($group, $assetGroups->pluck('id')->all(), true)) {
            $group = '';
        }

        $predicateQuery = Category::query()
            ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $sub) => $sub
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")))
            ->when($group !== '', fn (Builder $query) => $query->where(
                fn (Builder $sub) => $this->applyGroupFilter($sub, $group, $maps)
            ))
            ->when($status === 'used', fn (Builder $query) => $query->whereHas('items'))
            ->when($status === 'unused', fn (Builder $query) => $query->whereDoesntHave('items'));

        $levelCounts = [
            'all' => (int) $predicateQuery->count(),
            'GROUP' => 0,
            'CATEGORY' => 0,
            'CLUSTER' => 0,
            'SUBCLUSTER' => 0,
        ];
        $levelRows = $predicateQuery->clone()
            ->toBase()
            ->selectRaw('classification_type, count(*) as aggregate')
            ->groupBy('classification_type')
            ->get();
        foreach ($levelRows as $row) {
            if ($row->classification_type !== null && array_key_exists($row->classification_type, $levelCounts)) {
                $levelCounts[$row->classification_type] = (int) $row->aggregate;
            }
        }

        $catalogQuery = $predicateQuery->when($level !== '', fn (Builder $query) => $query->where('classification_type', $level));

        $stats = [
            'total_categories' => Category::query()->count(),
            'linked_classification' => Category::query()
                ->whereNotNull('classification_type')
                ->whereNotNull('classification_id')
                ->count(),
            'used_categories' => Category::query()->whereHas('items')->count(),
            'unused_categories' => Category::query()->whereDoesntHave('items')->count(),
            'linked_items' => Item::query()->whereNotNull('category_id')->count(),
        ];

        [$sortColumn, $sortDirection] = match ($sort) {
            'name' => ['name', 'asc'],
            '-name' => ['name', 'desc'],
            'code' => ['code', 'asc'],
            '-code' => ['code', 'desc'],
            default => ['created_at', 'desc'],
        };

        $categories = $catalogQuery
            ->withCount('items')
            ->orderBy($sortColumn, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();

        $categories->through(fn (Category $category) => $this->serialize($category, $maps));

        return Inertia::render('categories/Index', [
            'categories' => $categories,
            'stats' => $stats,
            'level_counts' => $levelCounts,
            'groups' => $assetGroups,
            'optionCategories' => AssetCategory::query()->orderBy('sort_order')->get(['id', 'asset_group_id', 'code', 'name']),
            'optionClusters' => AssetCluster::query()->orderBy('sort_order')->get(['id', 'asset_category_id', 'code', 'name']),
            'optionSubClusters' => AssetSubCluster::query()->orderBy('sort_order')->get(['id', 'asset_cluster_id', 'code', 'name']),
            'filters' => [
                'search' => $search,
                'sort' => $sort,
                'level' => $level,
                'group' => $group,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function generate(GenerateCategoriesFromClassificationsAction $action): RedirectResponse
    {
        Gate::authorize('asset.category.create');

        $summary = $action->handle();

        return Inertia::flash([
            'success' => $this->generateSummaryMessage($summary),
            'generate_summary' => $summary,
        ])->back();
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('asset.category.create');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'classification_type' => ['required', Rule::enum(ClassificationLevel::class)],
            'classification_id' => ['required', 'uuid'],
        ]);

        $level = ClassificationLevel::from($validated['classification_type']);

        if (Category::chainFor($level, $validated['classification_id']) === []) {
            abort(404);
        }

        Category::create([
            'name' => $validated['name'],
            'code' => $this->buildCode($level, $validated['classification_id']),
            'classification_id' => $validated['classification_id'],
            'classification_type' => $level,
        ]);

        return back();
    }

    public function update(string $tenant, Request $request, string $category): RedirectResponse
    {
        Gate::authorize('asset.category.edit');

        $category = Category::find($category);
        if (! $category) {
            abort(404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'classification_type' => ['required', Rule::enum(ClassificationLevel::class)],
            'classification_id' => ['required', 'uuid'],
        ]);

        $level = ClassificationLevel::from($validated['classification_type']);

        if (Category::chainFor($level, $validated['classification_id']) === []) {
            abort(404);
        }

        $category->update([
            'name' => $validated['name'],
            'code' => $this->buildCode($level, $validated['classification_id']),
            'classification_id' => $validated['classification_id'],
            'classification_type' => $level,
        ]);

        return back();
    }

    public function destroy(string $tenant, string $category): RedirectResponse
    {
        Gate::authorize('asset.category.delete');

        $category = Category::find($category);
        if (! $category) {
            abort(404);
        }

        $category->delete();

        return back();
    }

    public function destroyBulk(Request $request): RedirectResponse
    {
        Gate::authorize('asset.category.delete');

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string'],
        ]);

        Category::query()->whereKey($validated['ids'])->delete();

        return back();
    }

    /**
     * @param  array{created: int, skipped: int, total: int}  $summary
     */
    private function generateSummaryMessage(array $summary): string
    {
        if ($summary['total'] === 0) {
            return 'Tidak ada klasifikasi aset yang bisa dijadikan kategori. Impor klasifikasi aset terlebih dahulu.';
        }

        $message = "{$summary['created']} kategori dibuat";

        if ($summary['skipped'] > 0) {
            $message .= ", {$summary['skipped']} dilewati karena sudah ada";
        }

        return $message.'.';
    }

    /**
     * Muat keempat tabel klasifikasi sekali per request sebagai peta in-memory
     * (bebas N+1 saat serialisasi chain dan filter golongan).
     *
     * @return array{
     *     asset_groups: Collection<int, AssetGroup>,
     *     groups: Collection<string, AssetGroup>,
     *     categories: Collection<string, AssetCategory>,
     *     clusters: Collection<string, AssetCluster>,
     *     sub_clusters: Collection<string, AssetSubCluster>
     * }
     */
    private function buildClassificationMaps(): array
    {
        $assetGroups = AssetGroup::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'code', 'name']);

        return [
            'asset_groups' => $assetGroups,
            'groups' => $assetGroups->keyBy('id'),
            'categories' => AssetCategory::query()->get(['id', 'asset_group_id', 'code', 'name'])->keyBy('id'),
            'clusters' => AssetCluster::query()->get(['id', 'asset_category_id', 'code', 'name'])->keyBy('id'),
            'sub_clusters' => AssetSubCluster::query()->get(['id', 'asset_cluster_id', 'code', 'name'])->keyBy('id'),
        ];
    }

    /**
     * Saring kategori yang node klasifikasinya (level apa pun) berada di bawah
     * satu golongan, memakai peta in-memory; kategori tanpa klasifikasi tidak ikut.
     *
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     */
    private function applyGroupFilter(Builder $query, string $groupId, array $maps): void
    {
        $categoryIds = $maps['categories']->where('asset_group_id', $groupId)->keys()->all();
        $clusterIds = $maps['clusters']->whereIn('asset_category_id', $categoryIds)->keys()->all();
        $subClusterIds = $maps['sub_clusters']->whereIn('asset_cluster_id', $clusterIds)->keys()->all();

        $idsByLevel = [
            ClassificationLevel::GROUP->value => [$groupId],
            ClassificationLevel::CATEGORY->value => $categoryIds,
            ClassificationLevel::CLUSTER->value => $clusterIds,
            ClassificationLevel::SUBCLUSTER->value => $subClusterIds,
        ];

        $query->where(function (Builder $outer) use ($idsByLevel): void {
            foreach ($idsByLevel as $level => $ids) {
                if ($ids === []) {
                    continue;
                }
                $outer->orWhere(
                    fn (Builder $inner) => $inner->where('classification_type', $level)->whereIn('classification_id', $ids)
                );
            }
        });
    }

    /**
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array{id: string, name: string, code: string|null, classification_type: string|null, classification_id: string|null, chain: array<int, array{level: string, id: string, code: string|null, name: string}>, item_count: int, created_at: string}
     */
    private function serialize(Category $category, array $maps): array
    {
        return [
            'id' => $category->id,
            'name' => $category->name,
            'code' => $category->code,
            'classification_type' => $category->classification_type?->value,
            'classification_id' => $category->classification_id,
            'chain' => $this->chainFromMaps($category->classification_type, $category->classification_id, $maps),
            'item_count' => (int) $category->items_count,
            'created_at' => $category->created_at?->toISOString() ?? '',
        ];
    }

    /**
     * Rantai klasifikasi dari akar sampai node terdalam, dibangun in-memory
     * dengan bentuk output sama persis seperti Category::chainFor().
     *
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array<int, array{level: string, id: string, code: string|null, name: string}>
     */
    private function chainFromMaps(?ClassificationLevel $level, ?string $id, array $maps): array
    {
        if ($level === null || $id === null) {
            return [];
        }

        return match ($level) {
            ClassificationLevel::GROUP => $this->groupChainFromMaps($id, $maps),
            ClassificationLevel::CATEGORY => $this->categoryChainFromMaps($id, $maps),
            ClassificationLevel::CLUSTER => $this->clusterChainFromMaps($id, $maps),
            ClassificationLevel::SUBCLUSTER => $this->subClusterChainFromMaps($id, $maps),
        };
    }

    /**
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array<int, array{level: string, id: string, code: string|null, name: string}>
     */
    private function groupChainFromMaps(?string $id, array $maps): array
    {
        $group = $id !== null ? $maps['groups'][$id] ?? null : null;

        return $group === null ? [] : [$this->chainNode(ClassificationLevel::GROUP, $group)];
    }

    /**
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array<int, array{level: string, id: string, code: string|null, name: string}>
     */
    private function categoryChainFromMaps(?string $id, array $maps): array
    {
        $category = $id !== null ? $maps['categories'][$id] ?? null : null;
        if (! $category) {
            return [];
        }

        return [
            ...$this->groupChainFromMaps($category->asset_group_id, $maps),
            $this->chainNode(ClassificationLevel::CATEGORY, $category),
        ];
    }

    /**
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array<int, array{level: string, id: string, code: string|null, name: string}>
     */
    private function clusterChainFromMaps(?string $id, array $maps): array
    {
        $cluster = $id !== null ? $maps['clusters'][$id] ?? null : null;
        if (! $cluster) {
            return [];
        }

        return [
            ...$this->categoryChainFromMaps($cluster->asset_category_id, $maps),
            $this->chainNode(ClassificationLevel::CLUSTER, $cluster),
        ];
    }

    /**
     * @param  array{groups: Collection<string, AssetGroup>, categories: Collection<string, AssetCategory>, clusters: Collection<string, AssetCluster>, sub_clusters: Collection<string, AssetSubCluster>}  $maps
     * @return array<int, array{level: string, id: string, code: string|null, name: string}>
     */
    private function subClusterChainFromMaps(?string $id, array $maps): array
    {
        $subCluster = $id !== null ? $maps['sub_clusters'][$id] ?? null : null;
        if (! $subCluster) {
            return [];
        }

        return [
            ...$this->clusterChainFromMaps($subCluster->asset_cluster_id, $maps),
            $this->chainNode(ClassificationLevel::SUBCLUSTER, $subCluster),
        ];
    }

    /**
     * @param  AssetGroup|AssetCategory|AssetCluster|AssetSubCluster  $node
     * @return array{level: string, id: string, code: string|null, name: string}
     */
    private function chainNode(ClassificationLevel $level, Model $node): array
    {
        return [
            'level' => $level->value,
            'id' => $node->id,
            'code' => $node->code,
            'name' => $node->name,
        ];
    }

    private function buildCode(ClassificationLevel $level, string $id): ?string
    {
        $codes = array_values(array_filter(
            array_map(fn (array $node): ?string => $node['code'], Category::chainFor($level, $id)),
            static fn (?string $code): bool => $code !== null && $code !== '',
        ));

        return $codes === [] ? null : implode('.', $codes);
    }
}
