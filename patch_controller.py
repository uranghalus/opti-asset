import re

path = 'app/Http/Controllers/AssetController.php'
src = open(path).read()

def method_span(src, name):
    m = re.search(r'(?:private|protected|public)\s+function\s+' + re.escape(name) + r'\s*\(', src)
    assert m, "not found: " + name
    line_start = src.rfind('\n', 0, m.start()) + 1
    brace = src.find('{', m.end())
    depth = 0
    i = brace
    while i < len(src):
        c = src[i]
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                end = i + 1
                break
        i += 1
    return line_start, end

def replace_method(src, name, newtext):
    s, e = method_span(src, name)
    return src[:s] + newtext + src[e:]

new_build = '''private function buildBrowseTree(): array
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
    }'''

src = replace_method(src, 'buildBrowseTree', new_build)

new_levels = '''private function allowedBrowseLevels(): array
    {
        return ['group', 'category', 'cluster', 'sub-cluster'];
    }'''
src = replace_method(src, 'allowedBrowseLevels', new_levels)

new_initial = '''protected function initialFilterLevel(Request $request): string
    {
        // Indeks Klasifikasi selalu berakar di Golongan agar konsisten dengan
        // data klasifikasi aset (Golongan > Kategori > Cluster > Sub-cluster).
        return 'group';
    }'''
src = replace_method(src, 'initialFilterLevel', new_initial)

new_unc = '''private function unclassifiedColumnForRoot(string $initialLevel): string
    {
        return match ($initialLevel) {
            'group' => 'asset_group_id',
            'category' => 'asset_category_id',
            default => 'asset_cluster_id',
        };
    }'''
src = replace_method(src, 'unclassifiedColumnForRoot', new_unc)

new_bc = '''private function buildBreadcrumb(string $level, string $nodeId): array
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
    }'''
src = replace_method(src, 'buildBreadcrumb', new_bc)

# descendantScopeIds: add group handling
new_desc = '''private function descendantScopeIds(string $level, string $nodeId): array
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
    }'''
src = replace_method(src, 'descendantScopeIds', new_desc)

open(path, 'w').write(src)
print("OK, wrote", path)
