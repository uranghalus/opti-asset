<?php

namespace App\Http\Controllers;

use App\Enums\AssetStatus;
use App\Enums\ClassificationLevel;
use App\Http\Requests\StoreItemRequest;
use App\Http\Requests\UpdateItemRequest;
use App\Models\Asset;
use App\Models\AssetCategory;
use App\Models\AssetCluster;
use App\Models\AssetGroup;
use App\Models\AssetSubCluster;
use App\Models\Category;
use App\Models\Department;
use App\Models\Item;
use App\Models\Tenant;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ItemController extends Controller
{
    /** @var array<int, int> */
    private const ALLOWED_PER_PAGE = [8, 16, 32];

    /** @var array<int, string> */
    private const AGE_FILTERS = ['<=4', '5-8', '>8', 'none'];

    /** @var array<int, string> */
    private const USAGE_FILTERS = ['used', 'unused'];

    /** @var array<int, string> */
    private const SORTS = ['name', '-name', 'code', '-code'];

    public function index(Request $request): Response
    {
        Gate::authorize('asset.item.view');

        $search = $request->string('search')->trim()->toString();
        $sort = $request->string('sort')->toString();
        $sort = in_array($sort, self::SORTS, true) ? $sort : '';
        $category = $request->string('category')->trim()->toString();
        $department = $request->string('department')->trim()->toString();
        $age = $request->string('umur')->trim()->toString();
        $age = in_array($age, self::AGE_FILTERS, true) ? $age : '';
        $usage = $request->string('status')->trim()->toString();
        $usage = in_array($usage, self::USAGE_FILTERS, true) ? $usage : '';
        $perPage = (int) $request->integer('per_page', 8);
        $perPage = in_array($perPage, self::ALLOWED_PER_PAGE, true) ? $perPage : 8;

        $classification = $this->buildClassificationMap();
        $categoryMap = $classification['categories'];
        $categoryIdsByGroup = $classification['category_ids_by_group'];
        $unclassifiedCategoryIds = $classification['unclassified_category_ids'];
        $assetGroups = $classification['asset_groups'];

        $group = $request->string('group')->trim()->toString();
        $validGroupIds = $assetGroups->pluck('id')->all();
        if ($group !== 'none' && ! in_array($group, $validGroupIds, true)) {
            $group = '';
        }

        $searchCategoryIds = $this->matchingCategoryIds($search, $categoryMap);

        $applyCommonFilters = function (Builder $query) use ($search, $searchCategoryIds, $age, $usage, $category, $department): void {
            if ($search !== '') {
                $like = "%{$search}%";

                $query->where(function (Builder $query) use ($like, $searchCategoryIds): void {
                    $query->where('name', 'like', $like)
                        ->orWhere('code', 'like', $like)
                        ->orWhere('brand', 'like', $like)
                        ->orWhere('model', 'like', $like);

                    if ($searchCategoryIds !== []) {
                        $query->orWhereIn('category_id', $searchCategoryIds);
                    }
                });
            }

            match ($age) {
                '<=4' => $query->whereNotNull('useful_life_years')->where('useful_life_years', '<=', 4),
                '5-8' => $query->whereNotNull('useful_life_years')->whereBetween('useful_life_years', [5, 8]),
                '>8' => $query->whereNotNull('useful_life_years')->where('useful_life_years', '>', 8),
                'none' => $query->whereNull('useful_life_years'),
                default => null,
            };

            match ($usage) {
                'used' => $query->whereHas('assets'),
                'unused' => $query->whereDoesntHave('assets'),
                default => null,
            };

            if ($category !== '') {
                $query->where('category_id', $category);
            }

            if ($department !== '') {
                $query->where('department_id', $department);
            }
        };

        $catalogQuery = Item::query();
        $applyCommonFilters($catalogQuery);

        $facetRows = (clone $catalogQuery)
            ->selectRaw('category_id, COUNT(*) as aggregate')
            ->groupBy('category_id')
            ->get();

        $countsByGroup = [];
        $facetTotal = 0;

        foreach ($facetRows as $row) {
            $count = (int) $row->getAttribute('aggregate');
            $facetTotal += $count;
            $categoryId = $row->getAttribute('category_id');
            $groupKey = $categoryId !== null && isset($categoryMap[$categoryId]) && $categoryMap[$categoryId]['group_id'] !== null
                ? $categoryMap[$categoryId]['group_id']
                : 'none';
            $countsByGroup[$groupKey] = ($countsByGroup[$groupKey] ?? 0) + $count;
        }

        $hasUnclassifiedItems = Item::query()
            ->where(function (Builder $query) use ($unclassifiedCategoryIds): void {
                $query->whereNull('category_id');

                if ($unclassifiedCategoryIds !== []) {
                    $query->orWhereIn('category_id', $unclassifiedCategoryIds);
                }
            })
            ->exists();

        $groups = $assetGroups
            ->map(fn (AssetGroup $assetGroup): array => [
                'id' => $assetGroup->id,
                'name' => $assetGroup->name,
                'item_count' => (int) ($countsByGroup[$assetGroup->id] ?? 0),
            ])
            ->values()
            ->all();

        if ($hasUnclassifiedItems || $groups === []) {
            $groups[] = [
                'id' => 'none',
                'name' => 'Tanpa klasifikasi',
                'item_count' => (int) ($countsByGroup['none'] ?? 0),
            ];
        }

        $itemsQuery = clone $catalogQuery;

        if ($group !== '') {
            if ($group === 'none') {
                $itemsQuery->where(function (Builder $query) use ($unclassifiedCategoryIds): void {
                    $query->whereNull('category_id');

                    if ($unclassifiedCategoryIds !== []) {
                        $query->orWhereIn('category_id', $unclassifiedCategoryIds);
                    }
                });
            } else {
                $categoryIds = $categoryIdsByGroup[$group] ?? [];

                if ($categoryIds === []) {
                    $itemsQuery->whereRaw('1 = 0');
                } else {
                    $itemsQuery->whereIn('category_id', $categoryIds);
                }
            }
        }

        [$sortColumn, $sortDirection] = match ($sort) {
            'name' => ['name', 'asc'],
            '-name' => ['name', 'desc'],
            'code' => ['code', 'asc'],
            '-code' => ['code', 'desc'],
            default => ['created_at', 'desc'],
        };

        $items = $itemsQuery
            ->with(['category:id,name', 'department:id_department,nama_department'])
            ->withCount([
                'assets as population_count',
                'assets as active_units_count' => fn (Builder $query) => $query->where('status', '!=', AssetStatus::DISPOSED->value),
            ])
            ->orderBy($sortColumn, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();

        $items->through(fn (Item $item): array => $this->serializeItem($item, $categoryMap));

        $itemCategoryIds = Item::query()
            ->whereNotNull('category_id')
            ->distinct()
            ->pluck('category_id');

        $usedGroupIds = [];
        $classificationNodes = [];

        foreach ($itemCategoryIds as $categoryId) {
            $entry = $categoryMap[$categoryId] ?? null;

            if ($entry === null || $entry['group_id'] === null) {
                continue;
            }

            $usedGroupIds[$entry['group_id']] = true;

            foreach ($entry['nodes'] as $node) {
                $classificationNodes[$node['level'].':'.$node['id']] = true;
            }
        }

        $activeAssetQuery = fn (): Builder => Asset::query()
            ->whereNotNull('item_id')
            ->where('status', '!=', AssetStatus::DISPOSED->value);

        $stats = [
            'total_items' => Item::query()->count(),
            'group_count' => count($usedGroupIds),
            'classification_nodes' => count($classificationNodes),
            'active_units' => $activeAssetQuery()->count(),
            'active_locations' => $activeAssetQuery()->whereNotNull('location_id')->distinct()->count('location_id'),
            'unused_items' => Item::query()->doesntHave('assets')->count(),
        ];

        return Inertia::render('items/Index', [
            'items' => $items,
            'stats' => $stats,
            'groups' => $groups,
            'groups_total' => $facetTotal,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'departments' => Department::query()->orderBy('nama_department')->get(['id_department', 'nama_department']),
            'filters' => [
                'search' => $search,
                'sort' => $sort,
                'category' => $category,
                'department' => $department,
                'group' => $group,
                'umur' => $age,
                'status' => $usage,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function store(StoreItemRequest $request): RedirectResponse
    {
        Gate::authorize('asset.item.create');

        Item::create($request->validated());

        return back();
    }

    /**
     * Assign a category to many items at once.
     */
    public function assignCategoryBatch(Request $request): RedirectResponse
    {
        Gate::authorize('asset.item.edit');

        $tenantId = Tenant::current()?->id;

        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'string'],
            'category_id' => ['nullable', 'string', Rule::exists('categories', 'id')->where('tenant_id', $tenantId)],
        ]);

        Item::query()
            ->whereKey($validated['ids'])
            ->update(['category_id' => $validated['category_id']]);

        return back();
    }

    public function update(string $tenant, UpdateItemRequest $request, string $item): RedirectResponse
    {
        Gate::authorize('asset.item.edit');

        $item = Item::find($item);
        if (! $item) {
            abort(404);
        }

        $item->update($request->validated());

        return back();
    }

    public function destroy(string $tenant, string $item): RedirectResponse
    {
        Gate::authorize('asset.item.delete');

        $item = Item::find($item);
        if (! $item) {
            abort(404);
        }

        $item->delete();

        return back();
    }

    /**
     * Build the classification projection for every category in the current
     * tenant without per-category queries.
     *
     * @return array{
     *     categories: array<string, array{
     *         category_name: string,
     *         group_id: string|null,
     *         group_name: string|null,
     *         path: string|null,
     *         nodes: array<int, array{level: string, id: string, name: string}>
     *     }>,
     *     category_ids_by_group: array<string, array<int, string>>,
     *     unclassified_category_ids: array<int, string>,
     *     asset_groups: Collection<int, AssetGroup>
     * }
     */
    private function buildClassificationMap(): array
    {
        $assetGroups = AssetGroup::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'sort_order']);

        $groupsById = $assetGroups->keyBy('id');
        $assetCategories = AssetCategory::query()
            ->get(['id', 'asset_group_id', 'name'])
            ->keyBy('id');
        $clusters = AssetCluster::query()
            ->get(['id', 'asset_category_id', 'name'])
            ->keyBy('id');
        $subClusters = AssetSubCluster::query()
            ->get(['id', 'asset_cluster_id', 'name'])
            ->keyBy('id');

        $categories = Category::query()
            ->get(['id', 'name', 'code', 'classification_type', 'classification_id']);

        $resolveNodes = function (?ClassificationLevel $level, ?string $id) use ($groupsById, $assetCategories, $clusters, $subClusters): array {
            if ($level === null || $id === null) {
                return [];
            }

            $groupNode = static fn (AssetGroup $group): array => [
                'level' => ClassificationLevel::GROUP->value,
                'id' => $group->id,
                'name' => $group->name,
            ];
            $categoryNode = static fn (AssetCategory $assetCategory): array => [
                'level' => ClassificationLevel::CATEGORY->value,
                'id' => $assetCategory->id,
                'name' => $assetCategory->name,
            ];
            $clusterNode = static fn (AssetCluster $cluster): array => [
                'level' => ClassificationLevel::CLUSTER->value,
                'id' => $cluster->id,
                'name' => $cluster->name,
            ];
            $subClusterNode = static fn (AssetSubCluster $subCluster): array => [
                'level' => ClassificationLevel::SUBCLUSTER->value,
                'id' => $subCluster->id,
                'name' => $subCluster->name,
            ];

            if ($level === ClassificationLevel::GROUP) {
                $group = $groupsById->get($id);

                return $group ? [$groupNode($group)] : [];
            }

            if ($level === ClassificationLevel::CATEGORY) {
                $assetCategory = $assetCategories->get($id);
                $group = $assetCategory ? $groupsById->get($assetCategory->asset_group_id) : null;

                return $assetCategory && $group
                    ? [$groupNode($group), $categoryNode($assetCategory)]
                    : [];
            }

            if ($level === ClassificationLevel::CLUSTER) {
                $cluster = $clusters->get($id);
                $assetCategory = $cluster ? $assetCategories->get($cluster->asset_category_id) : null;
                $group = $assetCategory ? $groupsById->get($assetCategory->asset_group_id) : null;

                return $cluster && $assetCategory && $group
                    ? [$groupNode($group), $categoryNode($assetCategory), $clusterNode($cluster)]
                    : [];
            }

            $subCluster = $subClusters->get($id);
            $cluster = $subCluster ? $clusters->get($subCluster->asset_cluster_id) : null;
            $assetCategory = $cluster ? $assetCategories->get($cluster->asset_category_id) : null;
            $group = $assetCategory ? $groupsById->get($assetCategory->asset_group_id) : null;

            return $subCluster && $cluster && $assetCategory && $group
                ? [$groupNode($group), $categoryNode($assetCategory), $clusterNode($cluster), $subClusterNode($subCluster)]
                : [];
        };

        $categoryMap = [];
        $categoryIdsByGroup = [];
        $unclassifiedCategoryIds = [];

        foreach ($categories as $category) {
            $nodes = $resolveNodes($category->classification_type, $category->classification_id);
            $group = $nodes !== [] && $nodes[0]['level'] === ClassificationLevel::GROUP->value
                ? $nodes[0]
                : null;
            $groupName = $group['name'] ?? null;
            $categoryName = $category->name;
            $path = null;

            if ($group !== null && $groupName !== null) {
                $leafName = trim($categoryName) !== '' ? $categoryName : $groupName;
                $path = $leafName === $groupName ? $groupName : "{$groupName} › {$leafName}";
            }

            $categoryMap[$category->id] = [
                'category_name' => $categoryName,
                'group_id' => $group['id'] ?? null,
                'group_name' => $groupName,
                'path' => $path,
                'nodes' => $nodes,
            ];

            if ($group !== null) {
                $categoryIdsByGroup[$group['id']][] = $category->id;
            } else {
                $unclassifiedCategoryIds[] = $category->id;
            }
        }

        return [
            'categories' => $categoryMap,
            'category_ids_by_group' => $categoryIdsByGroup,
            'unclassified_category_ids' => $unclassifiedCategoryIds,
            'asset_groups' => $assetGroups,
        ];
    }

    /**
     * @param  array<string, array{category_name: string, group_id: string|null, group_name: string|null, path: string|null, nodes: array<int, array{level: string, id: string, name: string}>}>  $categoryMap
     * @return array<int, string>
     */
    private function matchingCategoryIds(string $search, array $categoryMap): array
    {
        if ($search === '') {
            return [];
        }

        $needle = mb_strtolower($search);
        $matching = [];

        foreach ($categoryMap as $categoryId => $entry) {
            $haystacks = [$entry['category_name']];

            if ($entry['group_name'] !== null) {
                $haystacks[] = $entry['group_name'];
            }

            foreach ($entry['nodes'] as $node) {
                $haystacks[] = $node['name'];
            }

            foreach ($haystacks as $haystack) {
                if (mb_stripos($haystack, $needle) !== false) {
                    $matching[] = $categoryId;
                    break;
                }
            }
        }

        return $matching;
    }

    /**
     * @param  array<string, array{category_name: string, group_id: string|null, group_name: string|null, path: string|null, nodes: array<int, array{level: string, id: string, name: string}>}>  $categoryMap
     * @return array<string, mixed>
     */
    private function serializeItem(Item $item, array $categoryMap): array
    {
        $category = $item->category;
        $entry = $category ? ($categoryMap[$category->id] ?? null) : null;
        $populationCount = (int) ($item->population_count ?? 0);

        return [
            'id' => $item->id,
            'code' => $item->code,
            'name' => $item->name,
            'brand' => $item->brand,
            'model' => $item->model,
            'useful_life_years' => $item->useful_life_years,
            'category_id' => $item->category_id,
            'department_id' => $item->department_id,
            'description' => $item->description,
            'category' => $category ? [
                'id' => $category->id,
                'name' => $category->name,
            ] : null,
            'department' => $item->department ? [
                'id_department' => $item->department->id_department,
                'nama_department' => $item->department->nama_department,
            ] : null,
            'classification' => $entry !== null && $entry['group_id'] !== null ? [
                'group_id' => $entry['group_id'],
                'group_name' => $entry['group_name'],
                'category_name' => $category?->name,
                'path' => $entry['path'],
            ] : null,
            'population_count' => $populationCount,
            'active_units_count' => (int) ($item->active_units_count ?? 0),
            'is_used' => $populationCount > 0,
            'created_at' => $item->created_at?->toISOString() ?? '',
        ];
    }
}
