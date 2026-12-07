import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUp,
    ChevronRight,
    Copy,
    Eye,
    Inbox,
    Info,
    List,
    Loader2,
    Network,
    Pencil,
    Plus,
    Search,
    Trash2,
    TriangleAlert,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import {
    destroyCategory,
    destroyCluster,
    destroyGroup,
    destroySubCluster,
} from '@/actions/App/Http/Controllers/AssetClassificationController';
import { ClassificationForm } from '@/components/classification/classification-form';
import { ClassificationContextPicker } from '@/components/classification/mobile-context-picker';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import { index } from '@/routes/tenant/asset-classification';
import { index as assetsIndex } from '@/routes/tenant/assets';
import type {
    ClassificationLevel,
    ClassificationNode,
    ClassificationParentOption,
} from '@/types/classification';
import { LEVEL_LABELS } from '@/types/classification';

type ClassificationStats = {
    total_classifications: number;
    total_assets: number;
    classified_assets: number;
    unclassified_assets: number;
};

type PageProps = {
    groups: ClassificationNode[];
    classification_v2: boolean;
    classification_stats?: ClassificationStats;
    tenant?: { code: string | number } | null;
};

type Selection = {
    groupId: string | null;
    categoryId: string | null;
    clusterId: string | null;
    subClusterId: string | null;
};

type StatusFilter = 'all' | 'active' | 'inactive';
type LevelFocus = 'all' | ClassificationLevel;
type MobileMode = 'all' | 'group' | 'category' | 'cluster' | 'subcluster';

type FormState = {
    level: ClassificationLevel;
    item: ClassificationNode | null;
    parentId: string | null;
};

type DeleteState = {
    level: ClassificationLevel;
    item: ClassificationNode;
};

type NodeInfo = {
    node: ClassificationNode;
    parent: ClassificationNode | null;
    depth: number;
    level: ClassificationLevel;
};

type DestroyRouteFn = (
    tenant: string | number,
    id: string,
) => { url: string; method: string };

const DESTROY: Record<ClassificationLevel, DestroyRouteFn> = {
    group: (tenant, id) => destroyGroup({ tenant, group: id }),
    category: (tenant, id) => destroyCategory({ tenant, category: id }),
    cluster: (tenant, id) => destroyCluster({ tenant, cluster: id }),
    'sub-cluster': (tenant, id) =>
        destroySubCluster({ tenant, subCluster: id }),
};

const LEVEL_ORDER: ClassificationLevel[] = [
    'group',
    'category',
    'cluster',
    'sub-cluster',
];

/* Label level khusus halaman ini mengikuti istilah Stitch; label global
   LEVEL_LABELS yang dipakai halaman lain tidak diubah. */
const PAGE_LEVEL_LABELS: Record<ClassificationLevel, string> = {
    group: 'Group',
    category: 'Category',
    cluster: 'Cluster',
    'sub-cluster': 'Sub-cluster',
};

const LEVEL_FOCUS_OPTIONS: { value: LevelFocus; label: string }[] = [
    { value: 'all', label: 'Semua Tingkat' },
    { value: 'group', label: 'Group' },
    { value: 'category', label: 'Category' },
    { value: 'cluster', label: 'Cluster' },
    { value: 'sub-cluster', label: 'Sub-cluster' },
];

const MOBILE_MODE_OPTIONS: { value: MobileMode; label: string }[] = [
    { value: 'all', label: 'Semua Tingkat' },
    { value: 'group', label: 'Group' },
    { value: 'category', label: 'Category' },
    { value: 'cluster', label: 'Cluster' },
    { value: 'subcluster', label: 'Sub-cluster' },
];

const EMPTY_SELECTION: Selection = {
    groupId: null,
    categoryId: null,
    clusterId: null,
    subClusterId: null,
};

function levelAt(depth: number): ClassificationLevel {
    return LEVEL_ORDER[Math.min(depth, LEVEL_ORDER.length - 1)] ?? 'group';
}

function findInfo(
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

function ancestorsOf(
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

function rootTypeOf(nodes: ClassificationNode[], id: string): string | null {
    let current = findInfo(nodes, id);

    while (current?.parent) {
        current = findInfo(nodes, current.parent.id);
    }

    return current?.node.classification_type ?? null;
}

function filterNodes(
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
            (node.code?.toLowerCase().includes(q) ?? false);
        const childNodes = filterNodes(node.children ?? [], q);

        if (selfMatch) {
            result.push(node);
        } else if (childNodes.length > 0) {
            result.push({ ...node, children: childNodes });
        }
    }

    return result;
}

function effectiveActive(
    node: ClassificationNode,
    ancestorsActive: boolean,
): boolean {
    return ancestorsActive && node.is_active;
}

function pruneByEffectiveStatus(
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

        /* Mengikuti semantik filterNodes: node yang cocok lolos dengan
           subtree yang sudah di-prune; node yang tidak cocok tetap
           dipertahankan sebagai leluhur bila ada keturunan yang lolos
           (mis. Category nonaktif di bawah Group aktif pada filter
           Nonaktif) agar tetap bisa dinavigasi. */
        if (matches || prunedChildren.length > 0) {
            result.push({ ...node, children: prunedChildren });
        }
    }

    return result;
}

function descendantBreakdown(item: ClassificationNode) {
    const breakdown: Record<Exclude<ClassificationLevel, 'group'>, number> = {
        category: 0,
        cluster: 0,
        'sub-cluster': 0,
    };

    const walk = (nodes: ClassificationNode[] | undefined, depth: number) => {
        nodes?.forEach((node) => {
            if (depth === 0) {
                breakdown.category += 1;
            } else if (depth === 1) {
                breakdown.cluster += 1;
            } else if (depth === 2) {
                breakdown['sub-cluster'] += 1;
            }

            walk(node.children, depth + 1);
        });
    };

    walk(item.children, 0);

    return breakdown;
}

function segmentLabel(node: ClassificationNode): string {
    return `${node.code ? `${node.code} • ` : ''}${node.name}`;
}

function buildParentOptions(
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

function pathLabelOf(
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

function formatCount(value: number): string {
    return value.toLocaleString('id-ID');
}

export default function AssetClassification() {
    const page = usePage().props as unknown as PageProps;
    const { groups } = page;
    const tenantCode = page.tenant?.code as string | number;
    const stats: ClassificationStats = page.classification_stats ?? {
        total_classifications: 0,
        total_assets: 0,
        classified_assets: 0,
        unclassified_assets: 0,
    };
    const classifiedPercent = (
        stats.total_assets > 0
            ? (stats.classified_assets / stats.total_assets) * 100
            : 0
    ).toLocaleString('id-ID', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
    const unclassifiedPercent = (
        stats.total_assets > 0
            ? (stats.unclassified_assets / stats.total_assets) * 100
            : 0
    ).toLocaleString('id-ID', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });

    const { can } = useCan();
    const canCreate = can('asset.classification.create');
    const canEdit = can('asset.classification.edit');
    const canDelete = can('asset.classification.delete');

    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [levelFocus, setLevelFocus] = useState<LevelFocus>('all');
    const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION);
    const [formState, setFormState] = useState<FormState | null>(null);
    const [deleteState, setDeleteState] = useState<DeleteState | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [mobileMode, setMobileMode] = useState<MobileMode>('cluster');
    const [pickerOpen, setPickerOpen] = useState(false);
    const [expandedClusterIds, setExpandedClusterIds] = useState<Set<string>>(
        new Set(),
    );
    const hasInitializedSelectionRef = useRef(false);

    const queryActive = query.trim().length > 0;

    const visibleTree = useMemo(
        () => pruneByEffectiveStatus(filterNodes(groups, query), statusFilter),
        [groups, query, statusFilter],
    );

    /* Status efektif per node dari pohon mentah (flag sendiri digabung
       semua leluhur), untuk badge kartu Cluster/Sub-cluster. */
    const effectiveStatusById = useMemo(() => {
        const map = new Map<string, boolean>();

        const walk = (
            nodes: ClassificationNode[],
            ancestorsActive: boolean,
        ) => {
            for (const node of nodes) {
                const active = effectiveActive(node, ancestorsActive);
                map.set(node.id, active);
                walk(node.children ?? [], active);
            }
        };

        walk(groups, true);

        return map;
    }, [groups]);

    const focusDepth =
        levelFocus === 'all' ? 4 : LEVEL_ORDER.indexOf(levelFocus) + 1;

    const groupList = visibleTree;
    const selectedGroup =
        groupList.find((node) => node.id === selection.groupId) ?? null;
    const categoryList = selectedGroup?.children ?? [];
    const selectedCategory =
        categoryList.find((node) => node.id === selection.categoryId) ?? null;
    const clusterList = selectedCategory?.children ?? [];
    const selectedCluster =
        clusterList.find((node) => node.id === selection.clusterId) ?? null;
    const subClusterList = selectedCluster?.children ?? [];

    const showCategoryColumn = focusDepth >= 2;
    const showClusterColumn = focusDepth >= 3;
    const showSubClusterColumn = focusDepth >= 4 && selectedCluster !== null;
    const fourColumnMode = showSubClusterColumn;

    const groupSpan = fourColumnMode
        ? 'lg:col-span-2'
        : focusDepth === 1
          ? 'lg:col-span-12'
          : focusDepth === 2
            ? 'lg:col-span-6'
            : 'lg:col-span-3';
    const categorySpan = fourColumnMode
        ? 'lg:col-span-3'
        : focusDepth === 2
          ? 'lg:col-span-6'
          : 'lg:col-span-3';
    const clusterSpan = fourColumnMode ? 'lg:col-span-3' : 'lg:col-span-6';

    /* Reset seleksi (ruling fix round 1 — spec menang atas brief Step 2):
       - Muat awal: isi hanya Group + Category pertama yang terlihat
         (dibatasi focusDepth), level di bawahnya tetap kosong.
       - Reset berikutnya: bila id terpilih hilang dari daftar terlihat,
         isi HANYA level pertama yang patah itu dengan yang terlihat
         pertama; level di bawahnya dikosongkan (tidak diisi ulang).
       Mempersempit fokus tidak menghapus seleksi level yang lebih dalam
       selama rantainya masih valid. Hanya set bila benar-benar berubah
       untuk menghindari loop. */
    useEffect(() => {
        const isInitialMount = !hasInitializedSelectionRef.current;
        hasInitializedSelectionRef.current = true;

        setSelection((prev) => {
            const currentIds = [
                prev.groupId,
                prev.categoryId,
                prev.clusterId,
                prev.subClusterId,
            ];
            const nextIds: (string | null)[] = [null, null, null, null];
            let parent: ClassificationNode | null = null;
            let stopped = false;

            for (let depth = 0; depth < LEVEL_ORDER.length; depth++) {
                const list: ClassificationNode[] =
                    depth === 0 ? visibleTree : (parent?.children ?? []);
                const currentId = currentIds[depth] ?? null;

                let chosen: string | null = null;

                if (stopped) {
                    chosen = null;
                } else if (
                    currentId &&
                    list.some((node) => node.id === currentId)
                ) {
                    chosen = currentId;
                } else if (currentId) {
                    // Id terpilih hilang: isi hanya level pertama yang
                    // patah ini, level di bawahnya dikosongkan.
                    chosen = depth < focusDepth ? (list[0]?.id ?? null) : null;
                    stopped = true;
                } else if (isInitialMount && depth < Math.min(focusDepth, 2)) {
                    // Muat awal: isi Group lalu Category, lalu berhenti.
                    chosen = list[0]?.id ?? null;

                    if (depth === 1 || chosen === null) {
                        stopped = true;
                    }
                } else {
                    chosen = null;
                    stopped = true;
                }

                nextIds[depth] = chosen;
                parent = chosen
                    ? (list.find((node) => node.id === chosen) ?? null)
                    : null;
            }

            const next: Selection = {
                groupId: nextIds[0] ?? null,
                categoryId: nextIds[1] ?? null,
                clusterId: nextIds[2] ?? null,
                subClusterId: nextIds[3] ?? null,
            };

            if (
                next.groupId === prev.groupId &&
                next.categoryId === prev.categoryId &&
                next.clusterId === prev.clusterId &&
                next.subClusterId === prev.subClusterId
            ) {
                return prev;
            }

            return next;
        });
    }, [visibleTree, focusDepth]);

    const selectGroup = useCallback((id: string) => {
        setSelection({
            groupId: id,
            categoryId: null,
            clusterId: null,
            subClusterId: null,
        });
    }, []);

    const selectCategory = useCallback((id: string) => {
        setSelection((prev) => ({
            ...prev,
            categoryId: id,
            clusterId: null,
            subClusterId: null,
        }));
    }, []);

    const selectCluster = useCallback((id: string) => {
        setSelection((prev) => ({
            ...prev,
            clusterId: id,
            subClusterId: null,
        }));
    }, []);

    const selectSubCluster = useCallback((id: string) => {
        setSelection((prev) => ({ ...prev, subClusterId: id }));
    }, []);

    /* Memilih node hasil pencarian/klik kartu menyetel seluruh rantai
       seleksi dari leluhurnya sampai node itu sendiri. */
    const selectWithAncestors = useCallback(
        (id: string) => {
            const info = findInfo(groups, id);

            if (!info) {
                return;
            }

            const chain = [...ancestorsOf(groups, id), info.node];

            setSelection({
                groupId: chain[0]?.id ?? null,
                categoryId: chain[1]?.id ?? null,
                clusterId: chain[2]?.id ?? null,
                subClusterId: chain[3]?.id ?? null,
            });
        },
        [groups],
    );

    const openCreate = (
        level: ClassificationLevel,
        parentId: string | null,
    ) => {
        setFormState({ level, item: null, parentId });
    };

    const openEdit = (level: ClassificationLevel, item: ClassificationNode) => {
        const parentId = findInfo(groups, item.id)?.parent?.id ?? null;
        setFormState({ level, item, parentId });
    };

    const openCreateFromHeader = () => {
        if (!selection.groupId) {
            openCreate('group', null);
        } else if (!selection.categoryId) {
            openCreate('category', selection.groupId);
        } else if (!selection.clusterId) {
            openCreate('cluster', selection.categoryId);
        } else {
            openCreate('sub-cluster', selection.clusterId);
        }
    };

    const handleDelete = useCallback(() => {
        if (!deleteState) {
            return;
        }

        const { level: levelKey, item } = deleteState;

        setDeletingId(item.id);

        router.delete(DESTROY[levelKey](tenantCode, item.id).url, {
            only: ['groups', 'classification_stats'],
            preserveState: true,
            onSuccess: () => {
                setDeleteState(null);
                setDeletingId(null);
                setSelection((prev) => {
                    const ids = [
                        prev.groupId,
                        prev.categoryId,
                        prev.clusterId,
                        prev.subClusterId,
                    ];
                    const levelIndex = LEVEL_ORDER.indexOf(levelKey);

                    if (ids[levelIndex] !== item.id) {
                        return prev;
                    }

                    const nextIds = ids.map((id, index) =>
                        index >= levelIndex ? null : id,
                    );

                    return {
                        groupId: nextIds[0] ?? null,
                        categoryId: nextIds[1] ?? null,
                        clusterId: nextIds[2] ?? null,
                        subClusterId: nextIds[3] ?? null,
                    };
                });
                toast.success(`"${item.name}" berhasil dihapus.`);
            },
            onError: () => {
                setDeletingId(null);
                toast.error(
                    `Gagal menghapus "${item.name}". Silakan coba lagi.`,
                );
            },
            onHttpException: () => {
                setDeletingId(null);
                toast.error(
                    `"${item.name}" tidak ditemukan atau sudah terhapus.`,
                );
            },
            onNetworkError: () => {
                setDeletingId(null);
                toast.error('Koneksi bermasalah. Silakan coba lagi.');
            },
        });
    }, [deleteState, tenantCode]);

    const parentOptionsByLevel = useMemo(
        () => buildParentOptions(groups),
        [groups],
    );

    const currentParentLabel = useMemo(() => {
        if (!formState?.item || formState.level === 'group') {
            return null;
        }

        const parent = findInfo(groups, formState.item.id)?.parent ?? null;

        return parent ? pathLabelOf(groups, parent.id) : null;
    }, [formState, groups]);

    const deleteBreakdown = deleteState
        ? descendantBreakdown(
              findInfo(groups, deleteState.item.id)?.node ?? deleteState.item,
          )
        : null;
    const affectedParts =
        deleteState && deleteBreakdown
            ? (
                  Object.entries(deleteBreakdown) as [
                      Exclude<ClassificationLevel, 'group'>,
                      number,
                  ][]
              )
                  .filter(([, count]) => count > 0)
                  .map(
                      ([levelKey, count]) =>
                          `${count} ${LEVEL_LABELS[levelKey]}`,
                  )
            : [];
    const deleteParent = deleteState
        ? (findInfo(groups, deleteState.item.id)?.parent ?? null)
        : null;
    const deletePath = deleteParent
        ? pathLabelOf(groups, deleteParent.id)
        : null;

    const rawSelectedGroup = selectedGroup
        ? (groups.find((node) => node.id === selectedGroup.id) ?? null)
        : null;
    const rawSelectedCategory = selectedCategory
        ? (findInfo(groups, selectedCategory.id)?.node ?? null)
        : null;
    const rawSelectedCluster = selectedCluster
        ? (findInfo(groups, selectedCluster.id)?.node ?? null)
        : null;

    const renderEmptyState = ({
        icon: Icon,
        message,
        ctaLabel,
        onCta,
    }: {
        icon: ComponentType<{ className?: string }>;
        message: string;
        ctaLabel?: string;
        onCta?: () => void;
    }) => (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Icon className="size-6" />
            </div>
            <p className="max-w-xs text-sm text-muted-foreground">{message}</p>
            {ctaLabel && onCta && canCreate && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onCta}
                    className="gap-1.5 rounded-lg"
                >
                    <Plus className="size-4" />
                    {ctaLabel}
                </Button>
            )}
        </div>
    );

    const renderDashedAddButton = (label: string, onClick: () => void) => (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:border-primary hover:bg-background hover:text-foreground"
        >
            <Plus className="size-4" />
            <span>{label}</span>
        </button>
    );

    const renderRowNode = (
        node: ClassificationNode,
        level: 'group' | 'category',
        onSelect?: (id: string) => void,
    ) => {
        const isSelected =
            level === 'group'
                ? selection.groupId === node.id
                : selection.categoryId === node.id;

        return (
            <div
                key={node.id}
                className={cn(
                    'flex items-center gap-1 rounded-lg border px-3 py-2.5 transition-colors duration-150',
                    isSelected
                        ? 'border-accent-brand/40 bg-accent-brand/10'
                        : 'border-transparent hover:border-border hover:bg-card',
                )}
            >
                <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`Pilih ${PAGE_LEVEL_LABELS[level]} ${node.name}`}
                    onClick={() =>
                        onSelect
                            ? onSelect(node.id)
                            : level === 'group'
                              ? selectGroup(node.id)
                              : selectCategory(node.id)
                    }
                    className="min-w-0 flex-1 text-left"
                >
                    <span className="block min-w-0">
                        <span className="flex items-center gap-2">
                            {node.code && (
                                <span
                                    className={cn(
                                        'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                        isSelected
                                            ? 'bg-accent-brand text-accent-brand-ink'
                                            : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {node.code}
                                </span>
                            )}
                            <span className="truncate text-sm font-semibold text-foreground">
                                {node.name}
                            </span>
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                            {formatCount(node.asset_count)} unit
                        </span>
                    </span>
                </button>
                <span className="flex shrink-0 items-center gap-0.5">
                    <ChevronRight
                        className={cn(
                            'size-[18px] shrink-0',
                            isSelected
                                ? 'text-accent-brand'
                                : 'text-muted-foreground',
                        )}
                    />
                    {canEdit && (
                        <button
                            type="button"
                            aria-label={`Edit ${node.name}`}
                            title="Edit"
                            onClick={() => openEdit(level, node)}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                        >
                            <Pencil className="size-4" />
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            aria-label={`Hapus ${node.name}`}
                            title="Hapus"
                            onClick={() =>
                                setDeleteState({ level, item: node })
                            }
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="size-4" />
                        </button>
                    )}
                </span>
            </div>
        );
    };

    const renderCardNode = (
        node: ClassificationNode,
        level: 'cluster' | 'sub-cluster',
    ) => {
        const isSelected =
            level === 'cluster'
                ? selection.clusterId === node.id
                : selection.subClusterId === node.id;
        const isEffectivelyActive =
            effectiveStatusById.get(node.id) ?? node.is_active;

        return (
            <div
                key={node.id}
                onClick={() =>
                    level === 'cluster'
                        ? selectCluster(node.id)
                        : selectSubCluster(node.id)
                }
                className={cn(
                    'flex cursor-pointer flex-col justify-between gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors duration-150 sm:flex-row sm:items-start',
                    isSelected
                        ? 'border-accent-brand/40 bg-accent-brand/10'
                        : 'border-border hover:border-accent-brand/50',
                )}
            >
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {node.code && (
                            <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                                {node.code}
                            </span>
                        )}
                        <h3 className="text-sm font-semibold text-foreground">
                            {node.name}
                        </h3>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                            {formatCount(node.asset_count)} Unit
                        </span>
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold',
                                isEffectivelyActive
                                    ? 'border-status-act-border bg-status-act-bg text-status-act-text'
                                    : 'border-border bg-muted text-muted-foreground',
                            )}
                        >
                            <span
                                className={cn(
                                    'size-1.5 rounded-full',
                                    isEffectivelyActive
                                        ? 'bg-success'
                                        : 'bg-muted-foreground/50',
                                )}
                            />
                            {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                    </div>
                    {node.description && (
                        <p className="text-sm text-muted-foreground">
                            {node.description}
                        </p>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    {level === 'cluster' && (
                        <button
                            type="button"
                            aria-label={`Lihat sub-cluster ${node.name}`}
                            title="Lihat sub-cluster"
                            onClick={(event) => {
                                event.stopPropagation();
                                selectWithAncestors(node.id);
                            }}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                        >
                            <Eye className="size-[18px]" />
                        </button>
                    )}
                    {canEdit && (
                        <button
                            type="button"
                            aria-label={`Edit ${node.name}`}
                            title="Edit"
                            onClick={(event) => {
                                event.stopPropagation();
                                openEdit(level, node);
                            }}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                        >
                            <Pencil className="size-[18px]" />
                        </button>
                    )}
                    {canDelete && (
                        <button
                            type="button"
                            aria-label={`Hapus ${node.name}`}
                            title="Hapus"
                            onClick={(event) => {
                                event.stopPropagation();
                                setDeleteState({ level, item: node });
                            }}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="size-[18px]" />
                        </button>
                    )}
                </div>
            </div>
        );
    };

    /* Mode pill mobile lokal; "Semua Tingkat" berperilaku seperti Cluster. */
    const effectiveMobileMode = mobileMode === 'all' ? 'cluster' : mobileMode;

    const handleMobileSelectGroup = (id: string) => {
        selectGroup(id);
        setMobileMode('category');
    };

    const handleMobileSelectCategory = (id: string) => {
        selectCategory(id);
        setMobileMode('cluster');
    };

    const isClusterExpanded = (id: string) =>
        effectiveMobileMode === 'subcluster' || expandedClusterIds.has(id);

    const toggleClusterExpanded = (id: string) => {
        setExpandedClusterIds((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    };

    const handlePickerSelect = (groupId: string, categoryId: string) => {
        setSelection((prev) => ({
            ...prev,
            groupId,
            categoryId,
            clusterId: null,
            subClusterId: null,
        }));
        setMobileMode('cluster');
    };

    const renderMobileSubRow = (node: ClassificationNode) => {
        const isSelected = selection.subClusterId === node.id;
        const isEffectivelyActive =
            effectiveStatusById.get(node.id) ?? node.is_active;

        return (
            <div
                key={node.id}
                className={cn(
                    'flex items-center gap-1 rounded-lg border px-3 py-2.5 transition-colors duration-150',
                    isSelected
                        ? 'border-accent-brand/40 bg-accent-brand/10'
                        : 'border-border bg-background',
                )}
            >
                <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`Pilih Sub-cluster ${node.name}`}
                    onClick={() => selectWithAncestors(node.id)}
                    className="min-w-0 flex-1 text-left"
                >
                    <span className="block min-w-0">
                        <span className="flex items-center gap-2">
                            {node.code && (
                                <span
                                    className={cn(
                                        'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                        isSelected
                                            ? 'bg-accent-brand text-accent-brand-ink'
                                            : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {node.code}
                                </span>
                            )}
                            <span className="truncate text-sm font-semibold text-foreground">
                                {node.name}
                            </span>
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                            {formatCount(node.asset_count)} unit
                        </span>
                    </span>
                </button>
                <span
                    className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold',
                        isEffectivelyActive
                            ? 'border-status-act-border bg-status-act-bg text-status-act-text'
                            : 'border-border bg-muted text-muted-foreground',
                    )}
                >
                    <span
                        className={cn(
                            'size-1.5 rounded-full',
                            isEffectivelyActive
                                ? 'bg-success'
                                : 'bg-muted-foreground/50',
                        )}
                    />
                    {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                </span>
                {canEdit && (
                    <button
                        type="button"
                        aria-label={`Edit ${node.name}`}
                        title="Edit"
                        onClick={() => openEdit('sub-cluster', node)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                    >
                        <Pencil className="size-4" />
                    </button>
                )}
                {canDelete && (
                    <button
                        type="button"
                        aria-label={`Hapus ${node.name}`}
                        title="Hapus"
                        onClick={() =>
                            setDeleteState({ level: 'sub-cluster', item: node })
                        }
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="size-4" />
                    </button>
                )}
            </div>
        );
    };

    const renderMobileClusterCard = (node: ClassificationNode) => {
        const isSelected = selection.clusterId === node.id;
        const isEffectivelyActive =
            effectiveStatusById.get(node.id) ?? node.is_active;
        const isExpanded = isClusterExpanded(node.id);
        const rawNode = findInfo(groups, node.id)?.node;
        const subClusters = node.children ?? [];

        return (
            <article
                key={node.id}
                className={cn(
                    'space-y-2.5 rounded-xl border bg-card p-3.5 shadow-sm transition-colors duration-150',
                    isSelected
                        ? 'border-accent-brand/40 bg-accent-brand/10'
                        : 'border-border',
                )}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        {node.code && (
                            <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                                {node.code}
                            </span>
                        )}
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            Cluster
                        </span>
                    </div>
                    <span
                        className={cn(
                            'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold',
                            isEffectivelyActive
                                ? 'border-status-act-border bg-status-act-bg text-status-act-text'
                                : 'border-border bg-muted text-muted-foreground',
                        )}
                    >
                        <span
                            className={cn(
                                'size-1.5 rounded-full',
                                isEffectivelyActive
                                    ? 'bg-success'
                                    : 'bg-muted-foreground/50',
                            )}
                        />
                        {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                </div>

                <div>
                    <div className="flex items-baseline justify-between gap-2">
                        <h2 className="min-w-0 text-lg font-semibold text-foreground">
                            {node.name}
                        </h2>
                        <span className="shrink-0 text-sm font-medium text-foreground tabular-nums">
                            {formatCount(node.asset_count)} Unit
                        </span>
                    </div>
                    {node.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                            {node.description}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            aria-label={`Lihat sub-cluster ${node.name}`}
                            title="Lihat sub-cluster"
                            onClick={() => {
                                selectCluster(node.id);
                                setExpandedClusterIds((prev) =>
                                    prev.has(node.id)
                                        ? prev
                                        : new Set(prev).add(node.id),
                                );
                            }}
                            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                        >
                            <Eye className="size-[18px]" />
                        </button>
                        {canEdit && (
                            <button
                                type="button"
                                aria-label={`Edit ${node.name}`}
                                title="Edit"
                                onClick={() => openEdit('cluster', node)}
                                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                            >
                                <Pencil className="size-[18px]" />
                            </button>
                        )}
                        {canDelete && (
                            <button
                                type="button"
                                aria-label={`Hapus ${node.name}`}
                                title="Hapus"
                                onClick={() =>
                                    setDeleteState({
                                        level: 'cluster',
                                        item: node,
                                    })
                                }
                                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive"
                            >
                                <Trash2 className="size-[18px]" />
                            </button>
                        )}
                    </div>
                    {effectiveMobileMode === 'subcluster' ? (
                        <span className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1 text-sm font-medium text-accent-brand">
                            <span>Sub-cluster</span>
                            <ChevronRight className="size-[18px] rotate-90" />
                        </span>
                    ) : (
                        <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Tutup' : 'Buka'} sub-cluster ${node.name}`}
                            onClick={() => toggleClusterExpanded(node.id)}
                            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-medium text-accent-brand transition-colors duration-150 hover:bg-accent-brand/10"
                        >
                            <span>Sub-cluster</span>
                            <ChevronRight
                                className={cn(
                                    'size-[18px] transition-transform duration-150',
                                    isExpanded && 'rotate-90',
                                )}
                            />
                        </button>
                    )}
                </div>

                {isExpanded && (
                    <div className="space-y-2 border-t border-border pt-2.5">
                        {subClusters.length > 0 ? (
                            subClusters.map((sub) => renderMobileSubRow(sub))
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {(rawNode?.children?.length ?? 0) > 0
                                    ? 'Tidak ada sub-cluster yang sesuai dengan pencarian atau filter saat ini.'
                                    : 'Belum ada sub-cluster pada cluster ini.'}
                            </p>
                        )}
                        {canCreate &&
                            renderDashedAddButton('Tambah Sub-cluster', () =>
                                openCreate('sub-cluster', node.id),
                            )}
                    </div>
                )}
            </article>
        );
    };

    const columnHeaderClass =
        'flex items-center justify-between border-b border-border bg-card px-4 py-3';
    const columnTitleClass =
        'text-xs font-semibold tracking-wider text-muted-foreground uppercase';

    return (
        <>
            <Head title="Klasifikasi Asset" />

            <div className="mx-auto w-full max-w-[1440px] p-4 md:p-8">
                {/* Mobile (<md) */}
                <div className="space-y-4 md:hidden">
                    {/* Baris judul + Tambah */}
                    <div className="flex items-center justify-between gap-3">
                        <h1 className="text-xl font-bold tracking-tight text-foreground">
                            Klasifikasi Aset
                        </h1>
                        {canCreate && (
                            <button
                                type="button"
                                onClick={openCreateFromHeader}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent-brand px-3 py-1.5 text-sm font-semibold text-accent-brand-ink shadow-sm transition-colors duration-150 hover:bg-accent-brand-hover"
                            >
                                <Plus className="size-4" />
                                Tambah
                            </button>
                        )}
                    </div>

                    {/* Tiga kartu statistik */}
                    <section aria-label="Ringkasan KPI">
                        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1">
                            <div className="flex min-w-[116px] flex-1 snap-start flex-col justify-between rounded-xl border border-border bg-card p-3 shadow-sm">
                                <span className="text-xs text-muted-foreground">
                                    Total Klasifikasi
                                </span>
                                <div className="mt-1.5 flex items-baseline gap-1">
                                    <span className="text-xl font-bold text-foreground tabular-nums">
                                        {formatCount(
                                            stats.total_classifications,
                                        )}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        Item
                                    </span>
                                </div>
                            </div>
                            <div className="flex min-w-[138px] flex-1 snap-start flex-col justify-between rounded-xl border border-border bg-card p-3 shadow-sm">
                                <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs text-muted-foreground">
                                        Terklasifikasi
                                    </span>
                                    <span className="rounded-full bg-success/10 px-1.5 py-0.5 text-xs text-success tabular-nums">
                                        {classifiedPercent}%
                                    </span>
                                </div>
                                <div className="mt-1.5 flex items-baseline gap-1">
                                    <span className="text-xl font-bold text-foreground tabular-nums">
                                        {formatCount(stats.classified_assets)}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        Aset
                                    </span>
                                </div>
                            </div>
                            <div className="flex min-w-[138px] flex-1 snap-start flex-col justify-between rounded-xl border border-border bg-card p-3 shadow-sm">
                                <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs text-muted-foreground">
                                        Belum
                                    </span>
                                    <span className="rounded-full bg-warning/10 px-1.5 py-0.5 text-xs text-warning tabular-nums">
                                        {unclassifiedPercent}%
                                    </span>
                                </div>
                                <div className="mt-1.5 flex items-baseline gap-1">
                                    <span className="text-xl font-bold text-foreground tabular-nums">
                                        {formatCount(stats.unclassified_assets)}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        Aset
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Cari + pill tingkat */}
                    <section
                        aria-label="Pencarian dan Filter"
                        className="space-y-2.5"
                    >
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground" />
                            <label
                                htmlFor="classification-search-mobile"
                                className="sr-only"
                            >
                                Cari kode atau nama klasifikasi
                            </label>
                            <Input
                                id="classification-search-mobile"
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                placeholder="Cari kode atau nama klasifikasi..."
                                className="h-10 w-full rounded-lg border-border bg-card pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground"
                            />
                            {queryActive && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label="Bersihkan pencarian"
                                    className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                        <div
                            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5"
                            role="group"
                            aria-label="Filter tingkat klasifikasi"
                        >
                            {MOBILE_MODE_OPTIONS.map((option) => {
                                const isActive = mobileMode === option.value;

                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() =>
                                            setMobileMode(option.value)
                                        }
                                        className={cn(
                                            'shrink-0 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                                            isActive
                                                ? 'bg-primary text-primary-foreground'
                                                : 'border border-border bg-card text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {option.label}
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Path konteks (mode Cluster/Sub-cluster) */}
                    {(effectiveMobileMode === 'cluster' ||
                        effectiveMobileMode === 'subcluster') && (
                        <button
                            type="button"
                            onClick={() => setPickerOpen(true)}
                            aria-label="Ubah konteks klasifikasi"
                            className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-left"
                        >
                            <span className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap">
                                {selectedGroup ? (
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {segmentLabel(selectedGroup)}
                                    </span>
                                ) : (
                                    <span className="text-xs text-muted-foreground">
                                        Pilih klasifikasi
                                    </span>
                                )}
                                {selectedGroup && selectedCategory && (
                                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                                )}
                                {selectedCategory && (
                                    <span className="text-xs font-semibold text-accent-brand tabular-nums">
                                        {segmentLabel(selectedCategory)}
                                    </span>
                                )}
                            </span>
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
                                <ArrowUp className="size-4" />
                            </span>
                        </button>
                    )}

                    {/* Daftar sesuai mode pill */}
                    {mobileMode === 'group' ? (
                        <section
                            aria-label="Daftar Group"
                            className="space-y-1.5 rounded-xl border border-border bg-card p-2.5 shadow-sm"
                        >
                            {groupList.length > 0
                                ? groupList.map((node) =>
                                      renderRowNode(
                                          node,
                                          'group',
                                          handleMobileSelectGroup,
                                      ),
                                  )
                                : groups.length === 0
                                  ? renderEmptyState({
                                        icon: Inbox,
                                        message:
                                            'Belum ada group. Buat group pertama untuk memulai hierarki klasifikasi.',
                                        ctaLabel: 'Tambah Group',
                                        onCta: () => openCreate('group', null),
                                    })
                                  : renderEmptyState({
                                        icon: Search,
                                        message:
                                            'Tidak ada group yang sesuai dengan pencarian atau filter saat ini.',
                                        ctaLabel: 'Tambah Group',
                                        onCta: () => openCreate('group', null),
                                    })}
                            {canCreate &&
                                renderDashedAddButton('Tambah Group', () =>
                                    openCreate('group', null),
                                )}
                        </section>
                    ) : mobileMode === 'category' ? (
                        <section
                            aria-label="Daftar Category"
                            className="space-y-1.5 rounded-xl border border-border bg-card p-2.5 shadow-sm"
                        >
                            {categoryList.length > 0
                                ? categoryList.map((node) =>
                                      renderRowNode(
                                          node,
                                          'category',
                                          handleMobileSelectCategory,
                                      ),
                                  )
                                : !selectedGroup
                                  ? renderEmptyState({
                                        icon: Inbox,
                                        message:
                                            'Pilih group terlebih dahulu untuk melihat category.',
                                    })
                                  : (rawSelectedGroup?.children?.length ?? 0) >
                                      0
                                    ? renderEmptyState({
                                          icon: Search,
                                          message:
                                              'Tidak ada category yang sesuai dengan pencarian atau filter saat ini.',
                                          ctaLabel: 'Tambah Category',
                                          onCta: () =>
                                              openCreate(
                                                  'category',
                                                  selectedGroup.id,
                                              ),
                                      })
                                    : renderEmptyState({
                                          icon: Inbox,
                                          message:
                                              'Belum ada category pada group ini.',
                                          ctaLabel: 'Tambah Category',
                                          onCta: () =>
                                              openCreate(
                                                  'category',
                                                  selectedGroup.id,
                                              ),
                                      })}
                            {canCreate &&
                                selectedGroup &&
                                renderDashedAddButton('Tambah Category', () =>
                                    openCreate('category', selectedGroup.id),
                                )}
                        </section>
                    ) : (
                        <section
                            aria-label="Daftar Cluster"
                            className="space-y-3"
                        >
                            {clusterList.length > 0
                                ? clusterList.map((node) =>
                                      renderMobileClusterCard(node),
                                  )
                                : !selectedCategory
                                  ? renderEmptyState({
                                        icon: Inbox,
                                        message:
                                            'Pilih category terlebih dahulu untuk melihat cluster.',
                                    })
                                  : (rawSelectedCategory?.children?.length ??
                                          0) > 0
                                    ? renderEmptyState({
                                          icon: Search,
                                          message:
                                              'Tidak ada cluster yang sesuai dengan pencarian atau filter saat ini.',
                                          ctaLabel: 'Tambah Cluster',
                                          onCta: () =>
                                              openCreate(
                                                  'cluster',
                                                  selectedCategory.id,
                                              ),
                                      })
                                    : renderEmptyState({
                                          icon: Inbox,
                                          message:
                                              'Belum ada cluster pada category ini.',
                                          ctaLabel: 'Tambah Cluster',
                                          onCta: () =>
                                              openCreate(
                                                  'cluster',
                                                  selectedCategory.id,
                                              ),
                                      })}
                        </section>
                    )}
                </div>

                {/* Desktop (md+) */}
                <div className="hidden space-y-5 md:block">
                    {/* Header halaman */}
                    <div className="space-y-3">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                                <h1 className="text-[30px] leading-9 font-bold text-foreground">
                                    Klasifikasi Aset
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Kelola struktur pengelompokan aset
                                    bertingkat (Group, Category, Cluster) secara
                                    terstruktur.
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-[42px] rounded-lg bg-card px-4"
                                >
                                    <Link
                                        href={
                                            assetsIndex({ tenant: tenantCode })
                                                .url
                                        }
                                    >
                                        <List className="size-[18px]" />
                                        Kelola Item Aset
                                    </Link>
                                </Button>
                                {canCreate && (
                                    <Button
                                        type="button"
                                        onClick={openCreateFromHeader}
                                        className="h-[42px] rounded-lg px-4 shadow-sm"
                                    >
                                        <Plus className="size-4" />
                                        Tambah Klasifikasi
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Strip statistik */}
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 shadow-sm">
                                <Copy className="size-4 text-muted-foreground" />
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                    {formatCount(stats.total_classifications)}{' '}
                                    Total Klasifikasi
                                </span>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 shadow-sm">
                                <span className="size-2 rounded-full bg-success" />
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                    {formatCount(stats.classified_assets)} Unit
                                    Terklasifikasi{' '}
                                    <span className="text-success">
                                        ({classifiedPercent}%)
                                    </span>
                                </span>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 shadow-sm">
                                <span className="size-2 rounded-full bg-warning" />
                                <span className="text-sm font-semibold text-foreground tabular-nums">
                                    {formatCount(stats.unclassified_assets)}{' '}
                                    Unit Belum Terklasifikasi
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Toolbar pencarian & filter */}
                    <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm lg:flex-row lg:items-center">
                        <div className="relative min-w-[260px] flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-muted-foreground" />
                            <label
                                htmlFor="classification-search"
                                className="sr-only"
                            >
                                Cari kode atau nama klasifikasi
                            </label>
                            <Input
                                id="classification-search"
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                placeholder="Cari kode atau nama klasifikasi..."
                                className="h-10 w-full rounded-lg border-border bg-surface-sunken pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:bg-card"
                            />
                            {queryActive && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label="Bersihkan pencarian"
                                    className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div
                                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-sunken p-1"
                                role="group"
                                aria-label="Filter tingkat klasifikasi"
                            >
                                {LEVEL_FOCUS_OPTIONS.map((option) => {
                                    const isActive =
                                        levelFocus === option.value;

                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() =>
                                                setLevelFocus(option.value)
                                            }
                                            className={cn(
                                                'rounded-md px-3 py-1 text-sm font-medium transition-colors duration-150',
                                                isActive
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                                            )}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <label
                                htmlFor="classification-status-filter"
                                className="sr-only"
                            >
                                Filter status klasifikasi
                            </label>
                            <select
                                id="classification-status-filter"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(
                                        event.target.value as StatusFilter,
                                    )
                                }
                                className="rounded-lg border border-border bg-surface-sunken py-2 pr-8 pl-3 text-sm text-foreground focus:border-primary focus:outline-none"
                            >
                                <option value="all">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Nonaktif</option>
                            </select>
                        </div>
                    </div>

                    {/* Cascading explorer */}
                    <div className="grid min-h-[500px] grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                        {/* Kolom 1 — Group */}
                        <section
                            className={cn(
                                'flex flex-col justify-between bg-surface-sunken/40',
                                groupSpan,
                            )}
                        >
                            <div className="flex min-w-0 flex-col">
                                <div className={columnHeaderClass}>
                                    <span className={columnTitleClass}>
                                        Group (Level 1)
                                    </span>
                                    <span className="text-xs text-muted-foreground tabular-nums">
                                        {groupList.length} Group
                                    </span>
                                </div>
                                <div className="max-h-[calc(100vh-130px)] flex-1 space-y-1.5 overflow-y-auto p-2.5">
                                    {groupList.length > 0
                                        ? groupList.map((node) =>
                                              renderRowNode(node, 'group'),
                                          )
                                        : groups.length === 0
                                          ? renderEmptyState({
                                                icon: Inbox,
                                                message:
                                                    'Belum ada group. Buat group pertama untuk memulai hierarki klasifikasi.',
                                                ctaLabel: 'Tambah Group',
                                                onCta: () =>
                                                    openCreate('group', null),
                                            })
                                          : renderEmptyState({
                                                icon: Search,
                                                message:
                                                    'Tidak ada group yang sesuai dengan pencarian atau filter saat ini.',
                                                ctaLabel: 'Tambah Group',
                                                onCta: () =>
                                                    openCreate('group', null),
                                            })}
                                </div>
                            </div>
                            {canCreate && (
                                <div className="border-t border-border bg-card p-3">
                                    {renderDashedAddButton('Tambah Group', () =>
                                        openCreate('group', null),
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Kolom 2 — Category */}
                        {showCategoryColumn && (
                            <section
                                className={cn(
                                    'flex flex-col justify-between bg-surface-sunken/30',
                                    categorySpan,
                                )}
                            >
                                <div className="flex min-w-0 flex-col">
                                    <div className={columnHeaderClass}>
                                        <span className={columnTitleClass}>
                                            Category (Level 2)
                                        </span>
                                        {selectedGroup?.code ? (
                                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                                                {selectedGroup.code}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {categoryList.length} Category
                                            </span>
                                        )}
                                    </div>
                                    <div className="max-h-[calc(100vh-130px)] flex-1 space-y-1.5 overflow-y-auto p-2.5">
                                        {categoryList.length > 0
                                            ? categoryList.map((node) =>
                                                  renderRowNode(
                                                      node,
                                                      'category',
                                                  ),
                                              )
                                            : !selectedGroup
                                              ? renderEmptyState({
                                                    icon: Inbox,
                                                    message:
                                                        'Pilih group terlebih dahulu untuk melihat category.',
                                                })
                                              : (rawSelectedGroup?.children
                                                      ?.length ?? 0) > 0
                                                ? renderEmptyState({
                                                      icon: Search,
                                                      message:
                                                          'Tidak ada category yang sesuai dengan pencarian atau filter saat ini.',
                                                      ctaLabel:
                                                          'Tambah Category',
                                                      onCta: () =>
                                                          openCreate(
                                                              'category',
                                                              selectedGroup.id,
                                                          ),
                                                  })
                                                : renderEmptyState({
                                                      icon: Inbox,
                                                      message:
                                                          'Belum ada category pada group ini.',
                                                      ctaLabel:
                                                          'Tambah Category',
                                                      onCta: () =>
                                                          openCreate(
                                                              'category',
                                                              selectedGroup.id,
                                                          ),
                                                  })}
                                    </div>
                                </div>
                                {canCreate && selectedGroup && (
                                    <div className="border-t border-border bg-card p-3">
                                        {renderDashedAddButton(
                                            'Tambah Category',
                                            () =>
                                                openCreate(
                                                    'category',
                                                    selectedGroup.id,
                                                ),
                                        )}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* Kolom 3 — Cluster */}
                        {showClusterColumn && (
                            <section
                                className={cn(
                                    'flex flex-col bg-card',
                                    clusterSpan,
                                )}
                            >
                                {selectedCategory ? (
                                    <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-3.5 sm:flex-row sm:items-center">
                                        <div className="flex min-w-0 items-center gap-2">
                                            {selectedCategory.code && (
                                                <>
                                                    <span className="shrink-0 rounded bg-accent-brand/10 px-2 py-0.5 font-mono text-xs font-semibold text-accent-brand">
                                                        {selectedCategory.code}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        •
                                                    </span>
                                                </>
                                            )}
                                            <h2 className="truncate text-base font-semibold text-foreground">
                                                {selectedCategory.name}
                                            </h2>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            {canEdit && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        openEdit(
                                                            'category',
                                                            selectedCategory,
                                                        )
                                                    }
                                                    className="gap-1.5 rounded-lg bg-card"
                                                >
                                                    <Pencil className="size-4" />
                                                    Edit
                                                </Button>
                                            )}
                                            {canCreate && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() =>
                                                        openCreate(
                                                            'cluster',
                                                            selectedCategory.id,
                                                        )
                                                    }
                                                    className="gap-1.5 rounded-lg"
                                                >
                                                    <Plus className="size-4" />
                                                    Tambah Cluster
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className={columnHeaderClass}>
                                        <span className={columnTitleClass}>
                                            Cluster (Level 3)
                                        </span>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            {clusterList.length} Cluster
                                        </span>
                                    </div>
                                )}
                                <div className="max-h-[calc(100vh-130px)] flex-1 space-y-3 overflow-y-auto bg-surface-sunken/40 p-4">
                                    {clusterList.length > 0
                                        ? clusterList.map((node) =>
                                              renderCardNode(node, 'cluster'),
                                          )
                                        : !selectedCategory
                                          ? renderEmptyState({
                                                icon: Inbox,
                                                message:
                                                    'Pilih category terlebih dahulu untuk melihat cluster.',
                                            })
                                          : (rawSelectedCategory?.children
                                                  ?.length ?? 0) > 0
                                            ? renderEmptyState({
                                                  icon: Search,
                                                  message:
                                                      'Tidak ada cluster yang sesuai dengan pencarian atau filter saat ini.',
                                                  ctaLabel: 'Tambah Cluster',
                                                  onCta: () =>
                                                      openCreate(
                                                          'cluster',
                                                          selectedCategory.id,
                                                      ),
                                              })
                                            : renderEmptyState({
                                                  icon: Inbox,
                                                  message:
                                                      'Belum ada cluster pada category ini.',
                                                  ctaLabel: 'Tambah Cluster',
                                                  onCta: () =>
                                                      openCreate(
                                                          'cluster',
                                                          selectedCategory.id,
                                                      ),
                                              })}
                                </div>
                            </section>
                        )}

                        {/* Kolom 4 — Sub-cluster */}
                        {showSubClusterColumn && selectedCluster && (
                            <section className="flex flex-col bg-card lg:col-span-4">
                                <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-3.5 sm:flex-row sm:items-center">
                                    <div className="flex min-w-0 items-center gap-2">
                                        {selectedCluster.code && (
                                            <>
                                                <span className="shrink-0 rounded bg-accent-brand/10 px-2 py-0.5 font-mono text-xs font-semibold text-accent-brand">
                                                    {selectedCluster.code}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    •
                                                </span>
                                            </>
                                        )}
                                        <h2 className="truncate text-base font-semibold text-foreground">
                                            {selectedCluster.name}
                                        </h2>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        {canEdit && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    openEdit(
                                                        'cluster',
                                                        selectedCluster,
                                                    )
                                                }
                                                className="gap-1.5 rounded-lg bg-card"
                                            >
                                                <Pencil className="size-4" />
                                                Edit
                                            </Button>
                                        )}
                                        {canCreate && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() =>
                                                    openCreate(
                                                        'sub-cluster',
                                                        selectedCluster.id,
                                                    )
                                                }
                                                className="gap-1.5 rounded-lg"
                                            >
                                                <Plus className="size-4" />
                                                Tambah Sub-cluster
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                <div className="max-h-[calc(100vh-130px)] flex-1 space-y-3 overflow-y-auto bg-surface-sunken/40 p-4">
                                    {subClusterList.length > 0
                                        ? subClusterList.map((node) =>
                                              renderCardNode(
                                                  node,
                                                  'sub-cluster',
                                              ),
                                          )
                                        : (rawSelectedCluster?.children
                                                ?.length ?? 0) > 0
                                          ? renderEmptyState({
                                                icon: Search,
                                                message:
                                                    'Tidak ada sub-cluster yang sesuai dengan pencarian atau filter saat ini.',
                                                ctaLabel: 'Tambah Sub-cluster',
                                                onCta: () =>
                                                    openCreate(
                                                        'sub-cluster',
                                                        selectedCluster.id,
                                                    ),
                                            })
                                          : renderEmptyState({
                                                icon: Inbox,
                                                message:
                                                    'Belum ada sub-cluster pada cluster ini.',
                                                ctaLabel: 'Tambah Sub-cluster',
                                                onCta: () =>
                                                    openCreate(
                                                        'sub-cluster',
                                                        selectedCluster.id,
                                                    ),
                                            })}
                                </div>
                                {canCreate && (
                                    <div className="border-t border-border bg-card p-3">
                                        {renderDashedAddButton(
                                            'Tambah Sub-cluster',
                                            () =>
                                                openCreate(
                                                    'sub-cluster',
                                                    selectedCluster.id,
                                                ),
                                        )}
                                    </div>
                                )}
                            </section>
                        )}
                    </div>
                </div>

                {/* Info footer */}
                <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-sm">
                    <Info className="size-[18px] shrink-0 text-info" />
                    <p className="text-sm text-muted-foreground">
                        Setiap aset wajib terhubung dengan satu klasifikasi
                        aktif (FR-02.5). Perubahan kode klasifikasi tercatat
                        otomatis di Audit Trail.
                    </p>
                </div>
            </div>

            <ClassificationContextPicker
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                groups={groups}
                groupId={selection.groupId}
                categoryId={selection.categoryId}
                query={query}
                onSelect={handlePickerSelect}
            />

            {formState && (
                <ClassificationForm
                    key={`${formState.level}-${formState.item?.id ?? 'new'}-${formState.parentId ?? 'root'}`}
                    level={formState.level}
                    parentId={formState.parentId}
                    parentOptionsByLevel={parentOptionsByLevel}
                    currentParentLabel={currentParentLabel}
                    parentType={
                        formState.item
                            ? rootTypeOf(groups, formState.item.id)
                            : formState.parentId
                              ? rootTypeOf(groups, formState.parentId)
                              : null
                    }
                    item={formState.item}
                    onClose={() => setFormState(null)}
                />
            )}

            <Dialog
                open={deleteState !== null}
                onOpenChange={(open) => !open && setDeleteState(null)}
            >
                <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
                    {deleteState && (
                        <>
                            <div className="flex items-start gap-3.5 border-b border-border px-6 py-4">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                                    <TriangleAlert className="size-5" />
                                </div>
                                <div className="min-w-0 pr-8">
                                    <DialogTitle>Hapus Klasifikasi</DialogTitle>
                                    <DialogDescription className="mt-0.5">
                                        Tindakan ini akan menghapus klasifikasi
                                        dari struktur hierarki aset.
                                    </DialogDescription>
                                </div>
                            </div>

                            <div className="space-y-4 px-6 py-4">
                                <div className="space-y-2.5 rounded-xl border border-border bg-background p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            {deleteState.item.code && (
                                                <span className="shrink-0 rounded border border-border bg-card px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                                                    {deleteState.item.code}
                                                </span>
                                            )}
                                            <span className="truncate text-sm font-semibold text-foreground">
                                                {deleteState.item.name}
                                            </span>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-accent-brand/10 px-2 py-0.5 text-xs font-semibold text-accent-brand">
                                            {
                                                PAGE_LEVEL_LABELS[
                                                    deleteState.level
                                                ]
                                            }{' '}
                                            (Level{' '}
                                            {LEVEL_ORDER.indexOf(
                                                deleteState.level,
                                            ) + 1}
                                            )
                                        </span>
                                    </div>
                                    {deletePath && (
                                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                            <Network className="size-4 shrink-0 text-muted-foreground" />
                                            <span className="truncate">
                                                {deletePath}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5">
                                    <Info className="mt-0.5 size-[18px] shrink-0 text-destructive" />
                                    <p className="text-sm text-muted-foreground">
                                        Klasifikasi ini saat ini terhubung
                                        dengan{' '}
                                        <strong className="font-semibold text-foreground">
                                            {formatCount(
                                                deleteState.item.asset_count,
                                            )}{' '}
                                            unit aset
                                        </strong>
                                        . Menghapus klasifikasi akan melepas
                                        ruas klasifikasi ini dari aset terkait,
                                        mencatat aktivitas ini di{' '}
                                        <strong className="font-semibold text-foreground">
                                            Audit Trail
                                        </strong>
                                        ,{' '}
                                        {deleteState.level === 'group' ? (
                                            <>
                                                dan memindahkan aset terkait ke
                                                status{' '}
                                                <em className="italic">
                                                    Belum Terklasifikasi
                                                </em>{' '}
                                                (FR-02.5).
                                            </>
                                        ) : (
                                            <>
                                                dan aset tetap terklasifikasi
                                                pada level di atasnya.
                                            </>
                                        )}
                                        {affectedParts.length > 0 && (
                                            <>
                                                {' '}
                                                Menghapus klasifikasi ini juga
                                                ikut menghapus{' '}
                                                {affectedParts.join(', ')}.
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>

                            <DialogFooter className="border-t border-border bg-background px-6 py-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setDeleteState(null)}
                                    disabled={
                                        deletingId === deleteState.item.id
                                    }
                                    className="rounded-lg bg-card"
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    onClick={handleDelete}
                                    disabled={
                                        deletingId === deleteState.item.id
                                    }
                                    className="rounded-lg"
                                >
                                    {deletingId === deleteState.item.id ? (
                                        <>
                                            <Loader2 className="mr-2 size-4 animate-spin" />
                                            Menghapus...
                                        </>
                                    ) : (
                                        'Hapus Klasifikasi'
                                    )}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

AssetClassification.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Klasifikasi Asset',
            href: props.tenant?.code
                ? index({ tenant: props.tenant.code }).url
                : '/',
        },
    ],
});
