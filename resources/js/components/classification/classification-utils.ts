import type { ToneName } from '@/pages/assets/components/figma-tokens';
import type {
    ClassificationLevel,
    ClassificationNode,
    ClassificationParentOption,
} from '@/types/classification';

export type ClassificationStats = {
    total_classifications: number;
    total_assets: number;
    classified_assets: number;
    unclassified_assets: number;
};

export type StatusFilter = 'all' | 'active' | 'inactive';
export type LevelFocus = 'all' | ClassificationLevel;
export type MobileMode = 'all' | 'group' | 'category' | 'cluster' | 'subcluster';

export type Selection = {
    groupId: string | null;
    categoryId: string | null;
    clusterId: string | null;
    subClusterId: string | null;
};

export type NodeInfo = {
    node: ClassificationNode;
    parent: ClassificationNode | null;
    depth: number;
    level: ClassificationLevel;
};

export type TreeMetrics = {
    groupCount: number;
    categoryCount: number;
    clusterCount: number;
    subClusterCount: number;
    activeCount: number;
    inactiveCount: number;
};

export const EMPTY_SELECTION: Selection = {
    groupId: null,
    categoryId: null,
    clusterId: null,
    subClusterId: null,
};

export const LEVEL_ORDER: ClassificationLevel[] = [
    'group',
    'category',
    'cluster',
    'sub-cluster',
];

export const PAGE_LEVEL_LABELS: Record<ClassificationLevel, string> = {
    group: 'Group',
    category: 'Category',
    cluster: 'Cluster',
    'sub-cluster': 'Sub-cluster',
};

export const LEVEL_BADGE_TONES: Record<ClassificationLevel, ToneName> = {
    group: 'teal',
    category: 'indigo',
    cluster: 'sky',
    'sub-cluster': 'violet',
};

export const LEVEL_FOCUS_OPTIONS: { value: LevelFocus; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'group', label: 'Group' },
    { value: 'category', label: 'Category' },
    { value: 'cluster', label: 'Cluster' },
    { value: 'sub-cluster', label: 'Sub-cluster' },
];

export const MOBILE_MODE_OPTIONS: { value: MobileMode; label: string }[] = [
    { value: 'all', label: 'Semua Tingkat' },
    { value: 'group', label: 'Group' },
    { value: 'category', label: 'Category' },
    { value: 'cluster', label: 'Cluster' },
    { value: 'subcluster', label: 'Sub-cluster' },
];

export function levelAt(depth: number): ClassificationLevel {
    return LEVEL_ORDER[Math.min(depth, LEVEL_ORDER.length - 1)] ?? 'group';
}

export function findInfo(
    nodes: ClassificationNode[],
    id: string,
    depth = 0,
    parent: ClassificationNode | null = null,
): NodeInfo | null {
    for (const node of nodes) {
        if (node.id === id) {
            return { node, parent, depth, level: levelAt(depth) };
        }

        const found = findInfo(node.children ?? [], id, depth + 1, node);

        if (found) {
            return found;
        }
    }

    return null;
}

export function ancestorsOf(
    nodes: ClassificationNode[],
    id: string,
): ClassificationNode[] {
    const walk = (
        list: ClassificationNode[],
        trail: ClassificationNode[],
    ): ClassificationNode[] | null => {
        for (const node of list) {
            if (node.id === id) {
                return trail;
            }

            const found = walk(node.children ?? [], [...trail, node]);

            if (found) {
                return found;
            }
        }

        return null;
    };

    return walk(nodes, []) ?? [];
}

export function rootTypeOf(
    nodes: ClassificationNode[],
    id: string,
): string | null {
    let current = findInfo(nodes, id);

    while (current?.parent) {
        current = findInfo(nodes, current.parent.id);
    }

    return current?.node.classification_type ?? null;
}

export function filterNodes(
    nodes: ClassificationNode[],
    query: string,
): ClassificationNode[] {
    const q = query.trim().toLowerCase();

    if (!q) {
        return nodes;
    }

    const result: ClassificationNode[] = [];

    for (const node of nodes) {
        const selfMatch =
            node.name.toLowerCase().includes(q) ||
            (node.code?.toLowerCase().includes(q) ?? false) ||
            (node.asset_code_prefix?.toLowerCase().includes(q) ?? false);
        const childNodes = filterNodes(node.children ?? [], q);

        if (selfMatch) {
            result.push(node);
        } else if (childNodes.length > 0) {
            result.push({ ...node, children: childNodes });
        }
    }

    return result;
}

export function effectiveActive(
    node: ClassificationNode,
    ancestorsActive: boolean,
): boolean {
    return ancestorsActive && node.is_active;
}

export function pruneByEffectiveStatus(
    nodes: ClassificationNode[],
    filter: StatusFilter,
    ancestorsActive = true,
): ClassificationNode[] {
    if (filter === 'all') {
        return nodes;
    }

    const result: ClassificationNode[] = [];

    for (const node of nodes) {
        const nodeEffectiveActive = effectiveActive(node, ancestorsActive);
        const matches =
            filter === 'active' ? nodeEffectiveActive : !nodeEffectiveActive;
        const prunedChildren = pruneByEffectiveStatus(
            node.children ?? [],
            filter,
            nodeEffectiveActive,
        );

        if (matches || prunedChildren.length > 0) {
            result.push({ ...node, children: prunedChildren });
        }
    }

    return result;
}

export function descendantBreakdown(item: ClassificationNode) {
    const breakdown: Record<Exclude<ClassificationLevel, 'group'>, number> = {
        category: 0,
        cluster: 0,
        'sub-cluster': 0,
    };

    const walk = (nodes: ClassificationNode[] | undefined) => {
        nodes?.forEach((node) => {
            if (node.level !== 'group') {
                breakdown[node.level] += 1;
            }

            walk(node.children);
        });
    };

    walk(item.children);

    return breakdown;
}

export function collectTreeMetrics(groups: ClassificationNode[]): TreeMetrics {
    const metrics: TreeMetrics = {
        groupCount: 0,
        categoryCount: 0,
        clusterCount: 0,
        subClusterCount: 0,
        activeCount: 0,
        inactiveCount: 0,
    };

    const walk = (nodes: ClassificationNode[], ancestorsActive: boolean) => {
        for (const node of nodes) {
            const active = effectiveActive(node, ancestorsActive);

            if (active) {
                metrics.activeCount += 1;
            } else {
                metrics.inactiveCount += 1;
            }

            switch (node.level) {
                case 'group':
                    metrics.groupCount += 1;
                    break;
                case 'category':
                    metrics.categoryCount += 1;
                    break;
                case 'cluster':
                    metrics.clusterCount += 1;
                    break;
                case 'sub-cluster':
                    metrics.subClusterCount += 1;
                    break;
            }

            walk(node.children ?? [], active);
        }
    };

    walk(groups, true);

    return metrics;
}

export function segmentLabel(node: ClassificationNode): string {
    return `${node.code ? `${node.code} • ` : ''}${node.name}`;
}

export function buildParentOptions(
    groups: ClassificationNode[],
): Record<ClassificationLevel, ClassificationParentOption[]> {
    const byLevel: Record<ClassificationLevel, ClassificationParentOption[]> = {
        group: [],
        category: [],
        cluster: [],
        'sub-cluster': [],
    };

    const walk = (
        nodes: ClassificationNode[],
        depth: number,
        ancestorsActive: boolean,
        trail: ClassificationNode[],
        rootType: string | null,
    ) => {
        for (const node of nodes) {
            const effectivelyActive = ancestorsActive && node.is_active;
            const path = [...trail, node];
            const currentRootType =
                depth === 0 ? (node.classification_type ?? null) : rootType;

            if (effectivelyActive) {
                const candidateLevel = LEVEL_ORDER[depth + 1];

                if (candidateLevel) {
                    byLevel[candidateLevel].push({
                        id: node.id,
                        label: path.map(segmentLabel).join(' > '),
                        classificationType: currentRootType,
                    });
                }
            }

            walk(
                node.children ?? [],
                depth + 1,
                effectivelyActive,
                path,
                currentRootType,
            );
        }
    };

    walk(groups, 0, true, [], null);

    return byLevel;
}

export function pathLabelOf(
    groups: ClassificationNode[],
    nodeId: string,
): string | null {
    const info = findInfo(groups, nodeId);

    if (!info) {
        return null;
    }

    return [...ancestorsOf(groups, nodeId), info.node]
        .map(segmentLabel)
        .join(' > ');
}
