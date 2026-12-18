import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUp,
    CheckSquare,
    ChevronRight,
    ExternalLink,
    FileSpreadsheet,
    Inbox,
    Info,
    List,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
    destroyBulk,
    destroyCategory,
    destroyCluster,
    destroyGroup,
    destroySubCluster,
    reorder,
} from '@/actions/App/Http/Controllers/AssetClassificationController';
import {
    ClassificationBulkDeleteDialog,
    ClassificationDeleteDialog,
} from '@/components/classification/classification-delete-dialogs';
import type { DeleteState } from '@/components/classification/classification-delete-dialogs';
import { ClassificationForm } from '@/components/classification/classification-form';
import { ClassificationImportDialog } from '@/components/classification/classification-import-dialog';
import { ClassificationKpiStrip } from '@/components/classification/classification-kpi-strip';
import {
    ClassificationDetailCard,
    ClassificationEmptyState,
    ClassificationListRow,
    DashedAddButton,
    NodeActions,
} from '@/components/classification/classification-nodes';
import type {
    BulkSelectProps,
    NodeActionHandlers,
} from '@/components/classification/classification-nodes';
import {
    EMPTY_SELECTION,
    LEVEL_BADGE_TONES,
    LEVEL_FOCUS_OPTIONS,
    LEVEL_ORDER,
    MOBILE_MODE_OPTIONS,
    PAGE_LEVEL_LABELS,
    ancestorsOf,
    buildParentOptions,
    collectTreeMetrics,
    effectiveActive,
    filterNodes,
    findInfo,
    pruneByEffectiveStatus,
    rootTypeOf,
    segmentLabel,
} from '@/components/classification/classification-utils';
import type {
    ClassificationStats,
    LevelFocus,
    MobileMode,
    Selection,
    StatusFilter,
} from '@/components/classification/classification-utils';
import { ClassificationContextPicker } from '@/components/classification/mobile-context-picker';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import { numId, summaryTones } from '@/pages/assets/components/figma-tokens';
import { index } from '@/routes/tenant/asset-classification';
import { index as assetsIndex } from '@/routes/tenant/assets';
import type {
    ClassificationLevel,
    ClassificationNode,
} from '@/types/classification';

type PageProps = {
    groups: ClassificationNode[];
    classification_v2: boolean;
    classification_stats?: ClassificationStats;
    tenant?: { code: string | number } | null;
};

type FormState = {
    level: ClassificationLevel;
    item: ClassificationNode | null;
    parentId: string | null;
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

const LEVEL_DOT_CLASS: Record<ClassificationLevel, string> = {
    group: 'bg-fc-teal',
    category: 'bg-fc-primary',
    cluster: 'bg-fc-sky',
    'sub-cluster': 'bg-fc-violet',
};

export default function AssetClassification() {
    const page = usePage().props as unknown as PageProps;
    const { groups } = page;
    const tenantCode = (page.tenant?.code ?? '') as string | number;
    const stats: ClassificationStats = page.classification_stats ?? {
        total_classifications: 0,
        total_assets: 0,
        classified_assets: 0,
        unclassified_assets: 0,
    };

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
    const [importOpen, setImportOpen] = useState(false);

    const [bulkMode, setBulkMode] = useState(false);
    const [bulkLevel, setBulkLevel] = useState<ClassificationLevel | null>(
        null,
    );
    const [bulkSelectedIds, setBulkSelectedIds] = useState<Set<string>>(
        new Set(),
    );
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);

    const [reordering, setReordering] = useState(false);
    const [mobileMode, setMobileMode] = useState<MobileMode>('cluster');
    const [pickerOpen, setPickerOpen] = useState(false);
    const [expandedClusterIds, setExpandedClusterIds] = useState<Set<string>>(
        new Set(),
    );
    const hasInitializedSelectionRef = useRef(false);

    const queryActive = query.trim().length > 0;
    const canReorder = !queryActive && statusFilter === 'all';

    const treeMetrics = useMemo(() => collectTreeMetrics(groups), [groups]);

    const visibleTree = useMemo(
        () => pruneByEffectiveStatus(filterNodes(groups, query), statusFilter),
        [groups, query, statusFilter],
    );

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
    const selectedSubCluster =
        subClusterList.find((node) => node.id === selection.subClusterId) ??
        null;

    const showCategoryColumn = focusDepth >= 2;
    const showClusterColumn = focusDepth >= 3;
    const showSubClusterColumn = focusDepth >= 4 && selectedCluster !== null;
    const fourColumnMode = showSubClusterColumn;

    const groupColClass =
        focusDepth === 1
            ? 'w-full'
            : focusDepth === 2
              ? 'md:w-1/2'
              : fourColumnMode
                ? 'md:w-[220px] xl:w-[230px] 2xl:w-[260px] shrink-0'
                : 'md:w-[235px] xl:w-[260px] 2xl:w-[290px] shrink-0';
    const categoryColClass =
        focusDepth === 2
            ? 'md:w-1/2'
            : fourColumnMode
              ? 'md:w-[220px] xl:w-[240px] 2xl:w-[270px] shrink-0'
              : 'md:w-[245px] xl:w-[275px] 2xl:w-[300px] shrink-0';
    const clusterColClass = fourColumnMode
        ? 'min-w-[250px] flex-1'
        : 'min-w-[280px] flex-1';
    const subClusterColClass = 'min-w-[250px] flex-1';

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
                    chosen = depth < focusDepth ? (list[0]?.id ?? null) : null;
                    stopped = true;
                } else if (isInitialMount && depth < Math.min(focusDepth, 2)) {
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

    const openCreate = useCallback(
        (level: ClassificationLevel, parentId: string | null) => {
            setFormState({ level, item: null, parentId });
        },
        [],
    );

    const openEdit = useCallback(
        (level: ClassificationLevel, item: ClassificationNode) => {
            const parentId = findInfo(groups, item.id)?.parent?.id ?? null;
            setFormState({ level, item, parentId });
        },
        [groups],
    );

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
        if (!deleteState || !tenantCode) {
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

                    const nextIds = ids.map((idx, pos) =>
                        pos >= levelIndex ? null : idx,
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

    const handleMoveNode = useCallback(
        (
            level: ClassificationLevel,
            parentId: string | null,
            siblings: ClassificationNode[],
            currentIndex: number,
            direction: 'up' | 'down',
        ) => {
            if (!tenantCode || reordering) {
                return;
            }

            const targetIndex =
                direction === 'up' ? currentIndex - 1 : currentIndex + 1;

            if (targetIndex < 0 || targetIndex >= siblings.length) {
                return;
            }

            const reordered = [...siblings];
            const [moved] = reordered.splice(currentIndex, 1);
            reordered.splice(targetIndex, 0, moved);
            const ids = reordered.map((node) => node.id);

            setReordering(true);

            router.post(
                reorder.url({ tenant: tenantCode }),
                {
                    level,
                    parent_id: level === 'group' ? null : parentId,
                    ids,
                },
                {
                    only: ['groups', 'classification_stats'],
                    preserveState: true,
                    preserveScroll: true,
                    onSuccess: () => {
                        setReordering(false);
                        toast.success(
                            `Urutan ${PAGE_LEVEL_LABELS[level]} diperbarui.`,
                        );
                    },
                    onError: (errors) => {
                        setReordering(false);
                        toast.error(
                            errors.parent_id ??
                                errors.ids ??
                                'Gagal mengubah urutan klasifikasi.',
                        );
                    },
                    onFinish: () => {
                        setReordering(false);
                    },
                },
            );
        },
        [tenantCode, reordering],
    );

    const clearBulkSelection = useCallback(() => {
        setBulkLevel(null);
        setBulkSelectedIds(new Set());
    }, []);

    const toggleBulkMode = () => {
        setBulkMode((prev) => {
            if (prev) {
                clearBulkSelection();
            }

            return !prev;
        });
    };

    const handleBulkToggle = useCallback(
        (level: ClassificationLevel, id: string) => {
            setBulkSelectedIds((prev) => {
                const next = new Set(prev);

                if (next.has(id)) {
                    next.delete(id);

                    if (next.size === 0) {
                        setBulkLevel(null);
                    }
                } else {
                    if (bulkLevel !== null && bulkLevel !== level) {
                        return prev;
                    }

                    setBulkLevel(level);
                    next.add(id);
                }

                return next;
            });
        },
        [bulkLevel],
    );

    const bulkSelectedNodes = useMemo(() => {
        if (bulkSelectedIds.size === 0) {
            return [];
        }

        const collected: ClassificationNode[] = [];

        for (const id of bulkSelectedIds) {
            const info = findInfo(groups, id);

            if (info) {
                collected.push(info.node);
            }
        }

        return collected;
    }, [bulkSelectedIds, groups]);

    const handleBulkDestroy = useCallback(() => {
        if (!tenantCode || !bulkLevel || bulkSelectedIds.size === 0) {
            return;
        }

        const ids = Array.from(bulkSelectedIds);
        setBulkDeleting(true);

        router.post(
            destroyBulk.url({ tenant: tenantCode }),
            { level: bulkLevel, ids },
            {
                only: ['groups', 'classification_stats'],
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    setBulkDeleting(false);
                    setBulkDeleteOpen(false);
                    clearBulkSelection();
                    toast.success(`${ids.length} klasifikasi berhasil dihapus.`);
                },
                onError: (errors) => {
                    setBulkDeleting(false);
                    toast.error(
                        errors.ids ??
                            'Gagal menghapus klasifikasi terpilih. Silakan coba lagi.',
                    );
                },
            },
        );
    }, [tenantCode, bulkLevel, bulkSelectedIds, clearBulkSelection]);

    const parentOptionsByLevel = useMemo(
        () => buildParentOptions(groups),
        [groups],
    );

    const currentParentLabel = useMemo(() => {
        if (!formState?.item || formState.level === 'group') {
            return null;
        }

        const parent = findInfo(groups, formState.item.id)?.parent ?? null;

        if (!parent) {
            return null;
        }

        return [...ancestorsOf(groups, parent.id), parent]
            .map(segmentLabel)
            .join(' > ');
    }, [formState, groups]);

    const rawSelectedGroup = selectedGroup
        ? (groups.find((node) => node.id === selectedGroup.id) ?? null)
        : null;
    const rawSelectedCategory = selectedCategory
        ? (findInfo(groups, selectedCategory.id)?.node ?? null)
        : null;
    const rawSelectedCluster = selectedCluster
        ? (findInfo(groups, selectedCluster.id)?.node ?? null)
        : null;

    const actionHandlers: NodeActionHandlers = useMemo(
        () => ({
            tenantCode,
            canEdit,
            canDelete,
            canReorder,
            reordering,
            onEdit: openEdit,
            onDelete: (level, item) => setDeleteState({ level, item }),
            onMove: handleMoveNode,
        }),
        [
            tenantCode,
            canEdit,
            canDelete,
            canReorder,
            reordering,
            openEdit,
            handleMoveNode,
        ],
    );

    const bulkProps: BulkSelectProps = useMemo(
        () => ({
            active: bulkMode,
            lockedLevel: bulkLevel,
            selectedIds: bulkSelectedIds,
            onToggle: handleBulkToggle,
        }),
        [bulkMode, bulkLevel, bulkSelectedIds, handleBulkToggle],
    );

    const activeBreadcrumbNodes: {
        level: ClassificationLevel;
        node: ClassificationNode;
    }[] = [];

    if (selectedGroup) {
        activeBreadcrumbNodes.push({ level: 'group', node: selectedGroup });
    }

    if (selectedCategory) {
        activeBreadcrumbNodes.push({
            level: 'category',
            node: selectedCategory,
        });
    }

    if (selectedCluster) {
        activeBreadcrumbNodes.push({
            level: 'cluster',
            node: selectedCluster,
        });
    }

    if (selectedSubCluster) {
        activeBreadcrumbNodes.push({
            level: 'sub-cluster',
            node: selectedSubCluster,
        });
    }

    const deepestActive =
        activeBreadcrumbNodes[activeBreadcrumbNodes.length - 1] ?? null;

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
        setSelection({
            groupId,
            categoryId,
            clusterId: null,
            subClusterId: null,
        });
        setMobileMode('cluster');
    };

    const renderMobileSubRow = (
        node: ClassificationNode,
        clusterId: string,
        siblings: ClassificationNode[],
        idx: number,
    ) => {
        const isSelected = selection.subClusterId === node.id;
        const isEffectivelyActive =
            effectiveStatusById.get(node.id) ?? node.is_active;
        const bulkDisabled =
            bulkLevel !== null && bulkLevel !== 'sub-cluster';

        return (
            <div
                key={node.id}
                className={cn(
                    'flex items-center gap-2 rounded-[10px] border px-3 py-2.5 transition-colors duration-150',
                    isSelected
                        ? 'border-fc-primary/35 bg-fc-primary-tint'
                        : 'border-fc-border-soft bg-fc-canvas',
                )}
            >
                {bulkMode && (
                    <div
                        className="shrink-0"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <Checkbox
                            checked={bulkSelectedIds.has(node.id)}
                            disabled={bulkDisabled}
                            aria-label={`Pilih massal ${node.name}`}
                            onCheckedChange={() =>
                                handleBulkToggle('sub-cluster', node.id)
                            }
                        />
                    </div>
                )}

                <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`Pilih Sub-cluster ${node.name}`}
                    onClick={() => selectWithAncestors(node.id)}
                    className="min-w-0 flex-1 text-left"
                >
                    <span className="flex items-center gap-1.5">
                        {node.code && (
                            <span
                                className={cn(
                                    'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                    isSelected
                                        ? 'bg-fc-primary text-white dark:text-fc-canvas'
                                        : 'bg-fc-track text-fc-ink-muted',
                                )}
                            >
                                {node.code}
                            </span>
                        )}
                        <span
                            className={cn(
                                'truncate text-[13px] font-semibold',
                                isSelected
                                    ? 'text-fc-indigo-ink'
                                    : 'text-fc-ink',
                            )}
                        >
                            {node.name}
                        </span>
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-fc-ink-muted tabular-nums">
                        <span>{numId(node.asset_count)} unit</span>
                        <span
                            className={cn(
                                'rounded px-1.5 py-0.5 text-[11px] font-semibold',
                                isEffectivelyActive
                                    ? 'bg-fc-green-tint text-fc-green-ink'
                                    : 'bg-fc-track text-fc-ink-muted',
                            )}
                        >
                            {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                    </span>
                </button>

                <NodeActions
                    node={node}
                    level="sub-cluster"
                    parentId={clusterId}
                    siblings={siblings}
                    index={idx}
                    handlers={actionHandlers}
                    compact
                />
            </div>
        );
    };

    const renderMobileClusterCard = (
        node: ClassificationNode,
        siblings: ClassificationNode[],
        idx: number,
    ) => {
        const isSelected = selection.clusterId === node.id;
        const isEffectivelyActive =
            effectiveStatusById.get(node.id) ?? node.is_active;
        const isExpanded = isClusterExpanded(node.id);
        const rawNode = findInfo(groups, node.id)?.node;
        const subClusters = node.children ?? [];
        const bulkDisabled = bulkLevel !== null && bulkLevel !== 'cluster';

        return (
            <article
                key={node.id}
                className={cn(
                    'space-y-3 rounded-[10px] border p-4 shadow-fc transition-colors duration-150',
                    isSelected
                        ? 'border-fc-primary/35 bg-fc-primary-tint'
                        : 'border-fc-border bg-fc-panel',
                )}
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        {bulkMode && (
                            <Checkbox
                                checked={bulkSelectedIds.has(node.id)}
                                disabled={bulkDisabled}
                                aria-label={`Pilih massal ${node.name}`}
                                onCheckedChange={() =>
                                    handleBulkToggle('cluster', node.id)
                                }
                            />
                        )}
                        {node.code && (
                            <span className="rounded border border-fc-border bg-fc-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-fc-ink tabular-nums">
                                {node.code}
                            </span>
                        )}
                        <span className="rounded-md bg-fc-sky-tint px-2 py-0.5 text-[11px] font-semibold text-fc-sky-deep">
                            Cluster
                        </span>
                        {node.asset_code_prefix && (
                            <span className="rounded-md bg-fc-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-fc-ink-muted">
                                Prefix {node.asset_code_prefix}
                            </span>
                        )}
                    </div>
                    <span
                        className={cn(
                            'inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold',
                            isEffectivelyActive
                                ? 'bg-fc-green-tint text-fc-green-ink'
                                : 'bg-fc-track text-fc-ink-muted',
                        )}
                    >
                        <span
                            className={cn(
                                'size-1.5 rounded-full',
                                isEffectivelyActive
                                    ? 'bg-fc-green-ink'
                                    : 'bg-fc-ink-muted',
                            )}
                        />
                        {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                </div>

                <div>
                    <div className="flex items-baseline justify-between gap-2">
                        <h2 className="min-w-0 font-jakarta text-[16px] font-bold text-fc-ink">
                            {node.name}
                        </h2>
                        <span className="shrink-0 text-[13px] font-semibold text-fc-ink tabular-nums">
                            {numId(node.asset_count)} Unit
                        </span>
                    </div>
                    {node.description && (
                        <p className="mt-1 text-[13px] text-fc-ink-muted">
                            {node.description}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-fc-border-soft pt-2.5">
                    <NodeActions
                        node={node}
                        level="cluster"
                        parentId={selectedCategory?.id ?? null}
                        siblings={siblings}
                        index={idx}
                        handlers={actionHandlers}
                        onInspectChildren={() => {
                            selectCluster(node.id);
                            setExpandedClusterIds((prev) =>
                                prev.has(node.id)
                                    ? prev
                                    : new Set(prev).add(node.id),
                            );
                        }}
                    />

                    {effectiveMobileMode === 'subcluster' ? (
                        <span className="inline-flex min-h-10 items-center gap-1 px-2 text-[13px] font-semibold text-fc-indigo-ink">
                            <span>Sub-cluster ({subClusters.length})</span>
                            <ChevronRight
                                className="size-4 rotate-90"
                                aria-hidden="true"
                            />
                        </span>
                    ) : (
                        <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Tutup' : 'Buka'} sub-cluster ${node.name}`}
                            onClick={() => toggleClusterExpanded(node.id)}
                            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary-tint"
                        >
                            <span>Sub-cluster ({subClusters.length})</span>
                            <ChevronRight
                                className={cn(
                                    'size-4 transition-transform duration-150',
                                    isExpanded && 'rotate-90',
                                )}
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </div>

                {isExpanded && (
                    <div className="space-y-2 border-t border-fc-border-soft pt-2.5">
                        {subClusters.length > 0 ? (
                            subClusters.map((sub, subIdx) =>
                                renderMobileSubRow(
                                    sub,
                                    node.id,
                                    subClusters,
                                    subIdx,
                                ),
                            )
                        ) : (
                            <p className="text-[13px] text-fc-ink-muted">
                                {(rawNode?.children?.length ?? 0) > 0
                                    ? 'Tidak ada sub-cluster yang sesuai dengan pencarian atau filter saat ini.'
                                    : 'Belum ada sub-cluster pada cluster ini.'}
                            </p>
                        )}
                        {canCreate && (
                            <DashedAddButton
                                label="Tambah Sub-cluster"
                                onClick={() =>
                                    openCreate('sub-cluster', node.id)
                                }
                            />
                        )}
                    </div>
                )}
            </article>
        );
    };

    const columnHeaderClass =
        'flex items-center justify-between border-b border-fc-border-soft bg-fc-panel px-4 py-3';
    const columnTitleClass =
        'flex items-center gap-2 text-[11px] font-semibold tracking-[0.04em] text-fc-ink-muted uppercase';

    return (
        <>
            <Head title="Klasifikasi Asset" />

            <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:p-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
                {/* Page Intro — FigCraft */}
                <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-1">
                        <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                            Klasifikasi Aset
                        </h1>
                        <p className="text-[13px] leading-snug text-fc-ink-muted">
                            Kelola struktur taksonomi aset 4 tingkat (Group,
                            Category, Cluster, Sub-cluster) secara terstruktur.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canEdit && (
                            <Button
                                type="button"
                                variant="outline"
                                title="Impor Spreadsheet Klasifikasi"
                                onClick={() => setImportOpen(true)}
                                className="h-9 gap-1.5 rounded-lg border-fc-border bg-fc-canvas px-3 text-[13px] font-semibold whitespace-nowrap text-fc-ink hover:bg-fc-track dark:bg-fc-panel"
                            >
                                <FileSpreadsheet
                                    className="size-4 text-fc-teal-ink"
                                    aria-hidden="true"
                                />
                                <span>Impor</span>
                            </Button>
                        )}
                        {tenantCode && (
                            <Button
                                asChild
                                variant="outline"
                                className="h-9 gap-1.5 rounded-lg border-fc-border bg-fc-canvas px-3 text-[13px] font-semibold whitespace-nowrap text-fc-ink hover:bg-fc-track dark:bg-fc-panel"
                            >
                                <Link
                                    href={
                                        assetsIndex({ tenant: tenantCode }).url
                                    }
                                >
                                    <List
                                        className="size-4 text-fc-ink-muted"
                                        aria-hidden="true"
                                    />
                                    <span>Data Aset</span>
                                </Link>
                            </Button>
                        )}
                        {canCreate && (
                            <Button
                                type="button"
                                onClick={openCreateFromHeader}
                                className="h-9 gap-1.5 rounded-lg bg-fc-primary px-3.5 text-[13px] font-semibold whitespace-nowrap text-white shadow-fc hover:bg-fc-primary-hover dark:text-fc-canvas"
                            >
                                <Plus className="size-4" aria-hidden="true" />
                                <span>Tambah Klasifikasi</span>
                            </Button>
                        )}
                    </div>
                </header>

                {/* KPI Strip — FigCraft */}
                <ClassificationKpiStrip
                    stats={stats}
                    metrics={treeMetrics}
                    tenantCode={tenantCode}
                />

                {/* Toolbar Pencarian, Filter & Pilih Massal */}
                <section
                    aria-label="Kontrol pencarian dan filter klasifikasi"
                    className="space-y-2.5"
                >
                    <div className="flex flex-col gap-2.5 rounded-[10px] border border-fc-border bg-fc-panel p-3 shadow-fc xl:flex-row xl:items-center">
                        <div className="relative min-w-[240px] flex-1">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fc-ink-muted"
                                aria-hidden="true"
                            />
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
                                className="h-10 w-full rounded-[10px] border-fc-border bg-fc-canvas pr-9 pl-9 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30"
                            />
                            {queryActive && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label="Bersihkan pencarian"
                                    className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 hover:text-fc-ink"
                                >
                                    <X
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 xl:shrink-0 xl:justify-end">
                            <div
                                className="hidden items-center gap-1 rounded-lg bg-fc-track p-1 md:inline-flex"
                                role="group"
                                aria-label="Filter fokus tingkat klasifikasi"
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
                                                'rounded-md px-2.5 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors duration-150',
                                                isActive
                                                    ? 'bg-fc-canvas text-fc-ink shadow-fc'
                                                    : 'text-fc-ink-muted hover:text-fc-ink',
                                            )}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2">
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
                                    className="h-10 rounded-[10px] border border-fc-border bg-fc-canvas pr-8 pl-3 text-[13px] font-medium text-fc-ink focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30 focus:outline-none"
                                >
                                    <option value="all">Semua Status</option>
                                    <option value="active">Aktif</option>
                                    <option value="inactive">Nonaktif</option>
                                </select>

                                {canDelete && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        aria-pressed={bulkMode}
                                        onClick={toggleBulkMode}
                                        className={cn(
                                            'h-10 gap-1.5 rounded-[10px] border-fc-border text-[13px] font-semibold whitespace-nowrap',
                                            bulkMode
                                                ? 'border-fc-primary/40 bg-fc-primary-tint text-fc-indigo-ink'
                                                : 'bg-fc-canvas text-fc-ink hover:bg-fc-track',
                                        )}
                                    >
                                        <CheckSquare
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {bulkMode
                                                ? 'Selesai Pilih'
                                                : 'Pilih Massal'}
                                        </span>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    {bulkMode && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-fc-primary/25 bg-fc-primary-tint px-4 py-2.5">
                            <div className="flex flex-wrap items-center gap-2 text-[13px] text-fc-indigo-ink">
                                <span className="font-semibold tabular-nums">
                                    {numId(bulkSelectedIds.size)} item dipilih
                                </span>
                                {bulkLevel ? (
                                    <span className="rounded-md bg-fc-canvas px-2 py-0.5 text-[11px] font-semibold text-fc-ink">
                                        Tingkat: {PAGE_LEVEL_LABELS[bulkLevel]}
                                    </span>
                                ) : (
                                    <span className="text-[12px] text-fc-ink-muted">
                                        Centang satu atau lebih simpul pada
                                        tingkat yang sama untuk dihapus massal.
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {bulkSelectedIds.size > 0 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={clearBulkSelection}
                                        className="h-8 rounded-lg border-fc-border bg-fc-canvas text-[12px] font-semibold text-fc-ink hover:bg-fc-track"
                                    >
                                        Bersihkan
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={bulkSelectedIds.size === 0}
                                    onClick={() => setBulkDeleteOpen(true)}
                                    className="h-8 gap-1.5 rounded-lg border border-fc-red/25 bg-fc-red-tint px-3 text-[12px] font-semibold text-fc-red-deep hover:bg-fc-red/15 disabled:opacity-45"
                                >
                                    <Trash2
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Hapus Terpilih (
                                        {numId(bulkSelectedIds.size)})
                                    </span>
                                </Button>
                            </div>
                        </div>
                    )}
                </section>

                {/* Mobile (<md) */}
                <div className="space-y-4 md:hidden">
                    <div
                        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-lg bg-fc-track p-1"
                        role="group"
                        aria-label="Filter tingkat klasifikasi mobile"
                    >
                        {MOBILE_MODE_OPTIONS.map((option) => {
                            const isActive = mobileMode === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => setMobileMode(option.value)}
                                    className={cn(
                                        'shrink-0 rounded-md px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors duration-150',
                                        isActive
                                            ? 'bg-fc-canvas text-fc-ink shadow-fc'
                                            : 'text-fc-ink-muted hover:text-fc-ink',
                                    )}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>

                    {(effectiveMobileMode === 'cluster' ||
                        effectiveMobileMode === 'subcluster') && (
                        <button
                            type="button"
                            onClick={() => setPickerOpen(true)}
                            aria-label="Ubah konteks klasifikasi"
                            className="flex w-full items-center justify-between gap-2 rounded-[10px] border border-fc-border bg-fc-panel px-3.5 py-2.5 text-left"
                        >
                            <span className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap">
                                {selectedGroup ? (
                                    <span className="text-[12px] font-medium text-fc-ink-muted tabular-nums">
                                        {segmentLabel(selectedGroup)}
                                    </span>
                                ) : (
                                    <span className="text-[12px] text-fc-ink-muted">
                                        Pilih klasifikasi
                                    </span>
                                )}
                                {selectedGroup && selectedCategory && (
                                    <ChevronRight
                                        className="size-3.5 shrink-0 text-fc-ink-muted"
                                        aria-hidden="true"
                                    />
                                )}
                                {selectedCategory && (
                                    <span className="text-[12px] font-semibold text-fc-indigo-ink tabular-nums">
                                        {segmentLabel(selectedCategory)}
                                    </span>
                                )}
                            </span>
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-fc-border bg-fc-canvas text-fc-ink-muted">
                                <ArrowUp
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                        </button>
                    )}

                    {mobileMode === 'group' ? (
                        <section
                            aria-label="Daftar Group"
                            className="space-y-1.5 rounded-[10px] border border-fc-border bg-fc-panel p-2.5 shadow-fc"
                        >
                            {groupList.length > 0
                                ? groupList.map((node, idx) => (
                                      <ClassificationListRow
                                          key={node.id}
                                          node={node}
                                          level="group"
                                          parentId={null}
                                          siblings={groupList}
                                          index={idx}
                                          isSelected={
                                              selection.groupId === node.id
                                          }
                                          isEffectivelyActive={
                                              effectiveStatusById.get(
                                                  node.id,
                                              ) ?? node.is_active
                                          }
                                          onSelect={handleMobileSelectGroup}
                                          handlers={actionHandlers}
                                          bulk={bulkProps}
                                      />
                                  ))
                                : groups.length === 0
                                  ? (
                                        <ClassificationEmptyState
                                            icon={Inbox}
                                            message="Belum ada group. Buat group pertama untuk memulai hierarki klasifikasi."
                                            ctaLabel="Tambah Group"
                                            canCreate={canCreate}
                                            onCta={() =>
                                                openCreate('group', null)
                                            }
                                        />
                                    )
                                  : (
                                        <ClassificationEmptyState
                                            icon={Search}
                                            message="Tidak ada group yang sesuai dengan pencarian atau filter saat ini."
                                            ctaLabel="Tambah Group"
                                            canCreate={canCreate}
                                            onCta={() =>
                                                openCreate('group', null)
                                            }
                                        />
                                    )}
                            {canCreate && (
                                <DashedAddButton
                                    label="Tambah Group"
                                    onClick={() => openCreate('group', null)}
                                />
                            )}
                        </section>
                    ) : mobileMode === 'category' ? (
                        <section
                            aria-label="Daftar Category"
                            className="space-y-1.5 rounded-[10px] border border-fc-border bg-fc-panel p-2.5 shadow-fc"
                        >
                            {categoryList.length > 0
                                ? categoryList.map((node, idx) => (
                                      <ClassificationListRow
                                          key={node.id}
                                          node={node}
                                          level="category"
                                          parentId={selectedGroup?.id ?? null}
                                          siblings={categoryList}
                                          index={idx}
                                          isSelected={
                                              selection.categoryId === node.id
                                          }
                                          isEffectivelyActive={
                                              effectiveStatusById.get(
                                                  node.id,
                                              ) ?? node.is_active
                                          }
                                          onSelect={handleMobileSelectCategory}
                                          handlers={actionHandlers}
                                          bulk={bulkProps}
                                      />
                                  ))
                                : !selectedGroup
                                  ? (
                                        <ClassificationEmptyState
                                            icon={Inbox}
                                            message="Pilih group terlebih dahulu untuk melihat category."
                                            canCreate={false}
                                        />
                                    )
                                  : (rawSelectedGroup?.children?.length ?? 0) >
                                      0
                                    ? (
                                          <ClassificationEmptyState
                                              icon={Search}
                                              message="Tidak ada category yang sesuai dengan pencarian atau filter saat ini."
                                              ctaLabel="Tambah Category"
                                              canCreate={canCreate}
                                              onCta={() =>
                                                  openCreate(
                                                      'category',
                                                      selectedGroup.id,
                                                  )
                                              }
                                          />
                                      )
                                    : (
                                          <ClassificationEmptyState
                                              icon={Inbox}
                                              message="Belum ada category pada group ini."
                                              ctaLabel="Tambah Category"
                                              canCreate={canCreate}
                                              onCta={() =>
                                                  openCreate(
                                                      'category',
                                                      selectedGroup.id,
                                                  )
                                              }
                                          />
                                      )}
                            {canCreate && selectedGroup && (
                                <DashedAddButton
                                    label="Tambah Category"
                                    onClick={() =>
                                        openCreate(
                                            'category',
                                            selectedGroup.id,
                                        )
                                    }
                                />
                            )}
                        </section>
                    ) : (
                        <section
                            aria-label="Daftar Cluster"
                            className="space-y-3"
                        >
                            {clusterList.length > 0
                                ? clusterList.map((node, idx) =>
                                      renderMobileClusterCard(
                                          node,
                                          clusterList,
                                          idx,
                                      ),
                                  )
                                : !selectedCategory
                                  ? (
                                        <ClassificationEmptyState
                                            icon={Inbox}
                                            message="Pilih category terlebih dahulu untuk melihat cluster."
                                            canCreate={false}
                                        />
                                    )
                                  : (rawSelectedCategory?.children?.length ??
                                          0) > 0
                                    ? (
                                          <ClassificationEmptyState
                                              icon={Search}
                                              message="Tidak ada cluster yang sesuai dengan pencarian atau filter saat ini."
                                              ctaLabel="Tambah Cluster"
                                              canCreate={canCreate}
                                              onCta={() =>
                                                  openCreate(
                                                      'cluster',
                                                      selectedCategory.id,
                                                  )
                                              }
                                          />
                                      )
                                    : (
                                          <ClassificationEmptyState
                                              icon={Inbox}
                                              message="Belum ada cluster pada category ini."
                                              ctaLabel="Tambah Cluster"
                                              canCreate={canCreate}
                                              onCta={() =>
                                                  openCreate(
                                                      'cluster',
                                                      selectedCategory.id,
                                                  )
                                              }
                                          />
                                      )}
                        </section>
                    )}
                </div>

                {/* Desktop (md+) — Jalur aktif + Miller Columns 4 Tingkat */}
                <div className="hidden space-y-3 md:block">
                    {deepestActive && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-fc-border-soft bg-fc-panel px-4 py-2.5">
                            <nav
                                aria-label="Jalur klasifikasi terpilih"
                                className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px]"
                            >
                                <span className="font-semibold text-fc-ink-muted">
                                    Jalur aktif:
                                </span>
                                {activeBreadcrumbNodes.map((entry, idx) => {
                                    const isLast =
                                        idx ===
                                        activeBreadcrumbNodes.length - 1;
                                    const tone =
                                        summaryTones[
                                            LEVEL_BADGE_TONES[entry.level]
                                        ];

                                    return (
                                        <span
                                            key={entry.node.id}
                                            className="inline-flex items-center gap-1.5"
                                        >
                                            {idx > 0 && (
                                                <ChevronRight
                                                    className="size-3.5 text-fc-ink-muted"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold',
                                                    isLast
                                                        ? tone.card
                                                        : 'bg-fc-canvas text-fc-ink-muted',
                                                    isLast && tone.label,
                                                )}
                                            >
                                                {entry.node.code && (
                                                    <span className="font-mono text-[11px]">
                                                        {entry.node.code}
                                                    </span>
                                                )}
                                                <span>{entry.node.name}</span>
                                            </span>
                                        </span>
                                    );
                                })}
                            </nav>

                            {tenantCode && (
                                <Link
                                    href={assetsIndex.url(
                                        { tenant: tenantCode },
                                        {
                                            query: {
                                                level: deepestActive.level,
                                                node: deepestActive.node.id,
                                            },
                                        },
                                    )}
                                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-fc-indigo-ink hover:underline"
                                >
                                    <span>
                                        Lihat{' '}
                                        {numId(deepestActive.node.asset_count)}{' '}
                                        aset di cabang ini
                                    </span>
                                    <ExternalLink
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                </Link>
                            )}
                        </div>
                    )}

                    <div className="flex h-[540px] flex-row divide-x divide-fc-border-soft overflow-x-auto overflow-y-hidden rounded-[10px] border border-fc-border bg-fc-canvas shadow-fc">
                        {/* Kolom 1 — Group */}
                        <section
                            className={cn(
                                'flex min-h-0 flex-col justify-between bg-fc-panel/60',
                                groupColClass,
                            )}
                        >
                            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                                <div className={columnHeaderClass}>
                                    <span className={columnTitleClass}>
                                        <span
                                            className={cn(
                                                'size-2 shrink-0 rounded-full',
                                                LEVEL_DOT_CLASS.group,
                                            )}
                                        />
                                        <span className="whitespace-nowrap">
                                            Group
                                        </span>
                                    </span>
                                    <span className="rounded-md bg-fc-teal-tint px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-fc-teal-ink tabular-nums">
                                        {numId(groupList.length)} Group
                                    </span>
                                </div>
                                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
                                    {groupList.length > 0
                                        ? groupList.map((node, idx) => (
                                              <ClassificationListRow
                                                  key={node.id}
                                                  node={node}
                                                  level="group"
                                                  parentId={null}
                                                  siblings={groupList}
                                                  index={idx}
                                                  isSelected={
                                                      selection.groupId ===
                                                      node.id
                                                  }
                                                  isEffectivelyActive={
                                                      effectiveStatusById.get(
                                                          node.id,
                                                      ) ?? node.is_active
                                                  }
                                                  onSelect={selectGroup}
                                                  handlers={actionHandlers}
                                                  bulk={bulkProps}
                                              />
                                          ))
                                        : groups.length === 0
                                          ? (
                                                <ClassificationEmptyState
                                                    icon={Inbox}
                                                    message="Belum ada group. Buat group pertama untuk memulai hierarki klasifikasi."
                                                    ctaLabel="Tambah Group"
                                                    canCreate={canCreate}
                                                    onCta={() =>
                                                        openCreate(
                                                            'group',
                                                            null,
                                                        )
                                                    }
                                                />
                                            )
                                          : (
                                                <ClassificationEmptyState
                                                    icon={Search}
                                                    message="Tidak ada group yang sesuai dengan pencarian atau filter saat ini."
                                                    ctaLabel="Tambah Group"
                                                    canCreate={canCreate}
                                                    onCta={() =>
                                                        openCreate(
                                                            'group',
                                                            null,
                                                        )
                                                    }
                                                />
                                            )}
                                </div>
                            </div>
                            {canCreate && (
                                <div className="border-t border-fc-border-soft bg-fc-panel p-3">
                                    <DashedAddButton
                                        label="Tambah Group"
                                        onClick={() =>
                                            openCreate('group', null)
                                        }
                                    />
                                </div>
                            )}
                        </section>

                        {/* Kolom 2 — Category */}
                        {showCategoryColumn && (
                            <section
                                className={cn(
                                    'flex min-h-0 flex-col justify-between bg-fc-panel/40',
                                    categoryColClass,
                                )}
                            >
                                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                                    <div className={columnHeaderClass}>
                                        <span className={columnTitleClass}>
                                            <span
                                                className={cn(
                                                    'size-2 shrink-0 rounded-full',
                                                    LEVEL_DOT_CLASS.category,
                                                )}
                                            />
                                            <span className="whitespace-nowrap">
                                                Category
                                            </span>
                                        </span>
                                        {selectedGroup?.code ? (
                                            <span className="rounded-md bg-fc-primary-tint px-2 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap text-fc-indigo-ink">
                                                {selectedGroup.code}
                                            </span>
                                        ) : (
                                            <span className="rounded-md bg-fc-primary-tint px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-fc-indigo-ink tabular-nums">
                                                {numId(categoryList.length)}{' '}
                                                Category
                                            </span>
                                        )}
                                    </div>
                                    <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
                                        {categoryList.length > 0
                                            ? categoryList.map((node, idx) => (
                                                  <ClassificationListRow
                                                      key={node.id}
                                                      node={node}
                                                      level="category"
                                                      parentId={
                                                          selectedGroup?.id ??
                                                          null
                                                      }
                                                      siblings={categoryList}
                                                      index={idx}
                                                      isSelected={
                                                          selection.categoryId ===
                                                          node.id
                                                      }
                                                      isEffectivelyActive={
                                                          effectiveStatusById.get(
                                                              node.id,
                                                          ) ?? node.is_active
                                                      }
                                                      onSelect={selectCategory}
                                                      handlers={actionHandlers}
                                                      bulk={bulkProps}
                                                  />
                                              ))
                                            : !selectedGroup
                                              ? (
                                                    <ClassificationEmptyState
                                                        icon={Inbox}
                                                        message="Pilih group terlebih dahulu untuk melihat category."
                                                        canCreate={false}
                                                    />
                                                )
                                              : (rawSelectedGroup?.children
                                                      ?.length ?? 0) > 0
                                                ? (
                                                      <ClassificationEmptyState
                                                          icon={Search}
                                                          message="Tidak ada category yang sesuai dengan pencarian atau filter saat ini."
                                                          ctaLabel="Tambah Category"
                                                          canCreate={canCreate}
                                                          onCta={() =>
                                                              openCreate(
                                                                  'category',
                                                                  selectedGroup.id,
                                                              )
                                                          }
                                                      />
                                                  )
                                                : (
                                                      <ClassificationEmptyState
                                                          icon={Inbox}
                                                          message="Belum ada category pada group ini."
                                                          ctaLabel="Tambah Category"
                                                          canCreate={canCreate}
                                                          onCta={() =>
                                                              openCreate(
                                                                  'category',
                                                                  selectedGroup.id,
                                                              )
                                                          }
                                                      />
                                                  )}
                                    </div>
                                </div>
                                {canCreate && selectedGroup && (
                                    <div className="border-t border-fc-border-soft bg-fc-panel p-3">
                                        <DashedAddButton
                                            label="Tambah Category"
                                            onClick={() =>
                                                openCreate(
                                                    'category',
                                                    selectedGroup.id,
                                                )
                                            }
                                        />
                                    </div>
                                )}
                            </section>
                        )}

                        {/* Kolom 3 — Cluster */}
                        {showClusterColumn && (
                            <section
                                className={cn(
                                    'flex min-h-0 flex-col justify-between bg-fc-canvas',
                                    clusterColClass,
                                )}
                            >
                                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                                    {selectedCategory ? (
                                    <div className="flex items-center justify-between gap-2 border-b border-fc-border-soft bg-fc-panel px-4 py-2.5">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span
                                                className={cn(
                                                    'size-2 shrink-0 rounded-full',
                                                    LEVEL_DOT_CLASS.cluster,
                                                )}
                                            />
                                            {selectedCategory.code && (
                                                <span className="shrink-0 rounded bg-fc-sky-tint px-2 py-0.5 font-mono text-[11px] font-semibold text-fc-sky-deep">
                                                    {selectedCategory.code}
                                                </span>
                                            )}
                                            <h2 className="truncate font-jakarta text-[14px] font-bold text-fc-ink">
                                                {selectedCategory.name}
                                            </h2>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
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
                                                    className="h-8 gap-1 rounded-lg border-fc-border bg-fc-canvas px-2.5 text-[12px] font-semibold text-fc-ink hover:bg-fc-track"
                                                >
                                                    <Pencil
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Edit</span>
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
                                                    className="h-8 gap-1 rounded-lg bg-fc-primary px-2.5 text-[12px] font-semibold whitespace-nowrap text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                                                >
                                                    <Plus
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Cluster</span>
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className={columnHeaderClass}>
                                        <span className={columnTitleClass}>
                                            <span
                                                className={cn(
                                                    'size-2 shrink-0 rounded-full',
                                                    LEVEL_DOT_CLASS.cluster,
                                                )}
                                            />
                                            <span className="whitespace-nowrap">
                                                Cluster
                                            </span>
                                        </span>
                                        <span className="rounded-md bg-fc-sky-tint px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-fc-sky-deep tabular-nums">
                                            {numId(clusterList.length)} Cluster
                                        </span>
                                    </div>
                                )}
                                <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-fc-panel/40 p-3">
                                    {clusterList.length > 0
                                        ? clusterList.map((node, idx) => (
                                              <ClassificationDetailCard
                                                  key={node.id}
                                                  node={node}
                                                  level="cluster"
                                                  parentId={
                                                      selectedCategory?.id ??
                                                      null
                                                  }
                                                  siblings={clusterList}
                                                  index={idx}
                                                  isSelected={
                                                      selection.clusterId ===
                                                      node.id
                                                  }
                                                  isEffectivelyActive={
                                                      effectiveStatusById.get(
                                                          node.id,
                                                      ) ?? node.is_active
                                                  }
                                                  onSelect={() =>
                                                      selectCluster(node.id)
                                                  }
                                                  onInspectChildren={() =>
                                                      selectWithAncestors(
                                                          node.id,
                                                      )
                                                  }
                                                  handlers={actionHandlers}
                                                  bulk={bulkProps}
                                              />
                                          ))
                                        : !selectedCategory
                                          ? (
                                                <ClassificationEmptyState
                                                    icon={Inbox}
                                                    message="Pilih category terlebih dahulu untuk melihat cluster."
                                                    canCreate={false}
                                                />
                                            )
                                          : (rawSelectedCategory?.children
                                                  ?.length ?? 0) > 0
                                            ? (
                                                  <ClassificationEmptyState
                                                      icon={Search}
                                                      message="Tidak ada cluster yang sesuai dengan pencarian atau filter saat ini."
                                                      ctaLabel="Tambah Cluster"
                                                      canCreate={canCreate}
                                                      onCta={() =>
                                                          openCreate(
                                                              'cluster',
                                                              selectedCategory.id,
                                                          )
                                                      }
                                                  />
                                              )
                                            : (
                                                  <ClassificationEmptyState
                                                      icon={Inbox}
                                                      message="Belum ada cluster pada category ini."
                                                      ctaLabel="Tambah Cluster"
                                                      canCreate={canCreate}
                                                      onCta={() =>
                                                          openCreate(
                                                              'cluster',
                                                              selectedCategory.id,
                                                          )
                                                      }
                                                  />
                                              )}
                                </div>
                                </div>
                                {canCreate && selectedCategory && (
                                    <div className="border-t border-fc-border-soft bg-fc-panel p-3">
                                        <DashedAddButton
                                            label="Tambah Cluster"
                                            onClick={() =>
                                                openCreate(
                                                    'cluster',
                                                    selectedCategory.id,
                                                )
                                            }
                                        />
                                    </div>
                                )}
                            </section>
                        )}

                        {/* Kolom 4 — Sub-cluster */}
                        {showSubClusterColumn && selectedCluster && (
                            <section
                                className={cn(
                                    'flex min-h-0 flex-col justify-between bg-fc-canvas',
                                    subClusterColClass,
                                )}
                            >
                                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                                    <div className="flex items-center justify-between gap-2 border-b border-fc-border-soft bg-fc-panel px-4 py-2.5">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span
                                                className={cn(
                                                    'size-2 shrink-0 rounded-full',
                                                    LEVEL_DOT_CLASS[
                                                        'sub-cluster'
                                                    ],
                                                )}
                                            />
                                            {selectedCluster.code && (
                                                <span className="shrink-0 rounded bg-fc-violet-tint px-2 py-0.5 font-mono text-[11px] font-semibold text-fc-violet">
                                                    {selectedCluster.code}
                                                </span>
                                            )}
                                            <h2 className="truncate font-jakarta text-[14px] font-bold text-fc-ink">
                                                {selectedCluster.name}
                                            </h2>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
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
                                                    className="h-8 gap-1 rounded-lg border-fc-border bg-fc-canvas px-2.5 text-[12px] font-semibold text-fc-ink hover:bg-fc-track"
                                                >
                                                    <Pencil
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Edit</span>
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
                                                    className="h-8 gap-1 rounded-lg bg-fc-primary px-2.5 text-[12px] font-semibold whitespace-nowrap text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                                                >
                                                    <Plus
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Sub-cluster</span>
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-fc-panel/40 p-3">
                                        {subClusterList.length > 0
                                            ? subClusterList.map((node, idx) => (
                                                  <ClassificationDetailCard
                                                      key={node.id}
                                                      node={node}
                                                      level="sub-cluster"
                                                      parentId={
                                                          selectedCluster.id
                                                      }
                                                      siblings={subClusterList}
                                                      index={idx}
                                                      isSelected={
                                                          selection.subClusterId ===
                                                          node.id
                                                      }
                                                      isEffectivelyActive={
                                                          effectiveStatusById.get(
                                                              node.id,
                                                          ) ?? node.is_active
                                                      }
                                                      onSelect={() =>
                                                          selectSubCluster(
                                                              node.id,
                                                          )
                                                      }
                                                      handlers={actionHandlers}
                                                      bulk={bulkProps}
                                                  />
                                              ))
                                            : (rawSelectedCluster?.children
                                                    ?.length ?? 0) > 0
                                              ? (
                                                    <ClassificationEmptyState
                                                        icon={Search}
                                                        message="Tidak ada sub-cluster yang sesuai dengan pencarian atau filter saat ini."
                                                        ctaLabel="Tambah Sub-cluster"
                                                        canCreate={canCreate}
                                                        onCta={() =>
                                                            openCreate(
                                                                'sub-cluster',
                                                                selectedCluster.id,
                                                            )
                                                        }
                                                    />
                                                )
                                              : (
                                                    <ClassificationEmptyState
                                                        icon={Inbox}
                                                        message="Belum ada sub-cluster pada cluster ini."
                                                        ctaLabel="Tambah Sub-cluster"
                                                        canCreate={canCreate}
                                                        onCta={() =>
                                                            openCreate(
                                                                'sub-cluster',
                                                                selectedCluster.id,
                                                            )
                                                        }
                                                    />
                                                )}
                                    </div>
                                </div>
                                {canCreate && (
                                    <div className="border-t border-fc-border-soft bg-fc-panel p-3">
                                        <DashedAddButton
                                            label="Tambah Sub-cluster"
                                            onClick={() =>
                                                openCreate(
                                                    'sub-cluster',
                                                    selectedCluster.id,
                                                )
                                            }
                                        />
                                    </div>
                                )}
                            </section>
                        )}
                    </div>
                </div>

                {/* Catatan kepatuhan PRD FR-02.5, FR-12, FR-13.1 */}
                <footer className="flex items-start gap-3 rounded-[10px] border border-fc-border-soft bg-fc-panel px-4 py-3 shadow-fc">
                    <Info
                        className="mt-0.5 size-[18px] shrink-0 text-fc-primary"
                        aria-hidden="true"
                    />
                    <p className="text-[13px] leading-relaxed text-fc-ink-muted">
                        Setiap aset wajib terhubung ke satu klasifikasi aktif
                        (FR-02.5) dan setiap perubahan struktur atau kode
                        tercatat otomatis di{' '}
                        <strong className="font-semibold text-fc-ink">
                            Audit Trail
                        </strong>{' '}
                        (FR-12). Pengelompokan ini berdiri terpisah dari Tipe
                        Aset kapitalisasi (
                        <strong className="font-semibold text-fc-ink">
                            Aktiva Tetap / Peralatan
                        </strong>
                        , FR-13.1).
                        {!canReorder && (
                            <span>
                                {' '}
                                Bersihkan pencarian &amp; filter status untuk
                                mengatur urutan simpul.
                            </span>
                        )}
                    </p>
                </footer>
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

            <ClassificationImportDialog
                open={importOpen}
                onOpenChange={setImportOpen}
                tenantCode={tenantCode}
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

            <ClassificationDeleteDialog
                deleteState={deleteState}
                groups={groups}
                deleting={
                    deleteState !== null && deletingId === deleteState.item.id
                }
                onClose={() => setDeleteState(null)}
                onConfirm={handleDelete}
            />

            {bulkLevel && (
                <ClassificationBulkDeleteDialog
                    open={bulkDeleteOpen}
                    level={bulkLevel}
                    selectedItems={bulkSelectedNodes}
                    deleting={bulkDeleting}
                    onClose={() => setBulkDeleteOpen(false)}
                    onConfirm={handleBulkDestroy}
                />
            )}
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
