import { Link, router, usePage } from '@inertiajs/react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';

import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { buildBrowseQuery } from '@/lib/asset-browse-url';
import { rememberAssetListUrl } from '@/lib/asset-return';
import { cn } from '@/lib/utils';
import { store as storeTransfer } from '@/routes/tenant/asset-transfers';
import { create, index } from '@/routes/tenant/assets';
import { store as storeOpname } from '@/routes/tenant/stock-opnames';

import type { ClassificationLevel } from '@/types/classification';
import { AssetAdvancedFilterPanel } from './components/asset-advanced-filter-panel';
import {
    AssetBentoCard,
    AssetTable,
    AssetWideRow,
} from './components/asset-bento-card';
import { groupAssetsByClassification } from './components/asset-browse-types';

import {
    AssetClassificationExplorer,
    ExplorerHeading,
} from './components/asset-classification-explorer';
import { AssetImportDialog } from './components/asset-dialogs';
import { AssetFilterSheet } from './components/asset-filter-sheet';
import { GroupHeading } from './components/asset-group-heading';
import { AssetInventoryBar } from './components/asset-inventory-bar';
import type { ViewMode } from './components/asset-inventory-bar';
import { AssetMobileInventaris } from './components/asset-mobile-inventaris';
import { AssetPaginationFooter } from './components/asset-pagination-footer';
import { AssetPopulationSummary } from './components/asset-population-summary';
import {
    MarkOpnameDialog,
    RequestTransferDialog,
} from './components/asset-selection-dialogs';
import { numId } from './components/figma-tokens';
import { ImportResultPanel } from './components/import-result-panel';
import type { BrowseNode, PageProps } from './components/types';
import { MAX_BULK, findNode } from './components/types';

export interface BrowseProps {
    pageProps: PageProps;
}

export default function Browse({ pageProps }: BrowseProps) {
    const {
        tree,
        selected: serverSelected,
        assets,
        summary,
        locations,
        departments = [],
        items = [],
        filters,
        presetCounts,
        preset: serverPreset,
    } = pageProps;

    const tenantCode = (
        usePage().props as { tenant?: { code: string | number } | null }
    ).tenant?.code as string | number;

    const { can } = useCan();
    const canCreate = can('asset.create');

    const [search, setSearch] = useState(filters.search);
    const [statusFilter, setStatusFilter] = useState(filters.status);
    const [assetTypeFilter, setAssetTypeFilter] = useState(
        filters.asset_type ?? '',
    );
    const [departmentFilter, setDepartmentFilter] = useState(
        filters.department ?? '',
    );
    const [locationFilter, setLocationFilter] = useState(
        filters.location ?? '',
    );
    const [conditionFilter, setConditionFilter] = useState(
        filters.condition ?? '',
    );
    const [preset, setPreset] = useState<
        'all' | 'needs_repair' | 'loaned' | 'fixed_asset'
    >((serverPreset as 'needs_repair' | 'loaned' | 'fixed_asset') ?? 'all');
    const [selectedId, setSelectedId] = useState<string | null>(
        serverSelected?.id ?? null,
    );
    const [filterSheetOpen, setFilterSheetOpen] = useState(false);

    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [importOpen, setImportOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);
    const [opnameOpen, setOpnameOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [listView, setListView] = useLocalStorage<ViewMode>(
        'opti-asset.assets-list-view',
        'bento',
    );
    // Nilai lama ('cards') tidak lagi dikenal → jatuh ke bento seperti frame.
    const activeView: ViewMode = listView === 'table' ? 'table' : 'bento';

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isProcessing = useIsProcessing();
    const prevServerSelectedId = useRef<string | null>(null);

    useEffect(() => {
        const newId = serverSelected?.id ?? null;

        if (newId !== prevServerSelectedId.current && newId !== selectedId) {
            prevServerSelectedId.current = newId;
            setSelectedId(newId);
        }
    }, [serverSelected, selectedId]);

    useEffect(() => {
        rememberAssetListUrl();
    }, []);

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const safeAssets = assets ?? {
        data: [],
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 0,
        from: 0,
        to: 0,
        links: [],
    };

    const pageAssets = safeAssets.data;
    const pageIds = pageAssets.map((a) => a.id);
    const allSelected =
        pageIds.length > 0 && pageIds.every((id) => selected.has(id));
    const selectedIds = Array.from(selected);

    const groupOptions = useMemo(
        () =>
            (tree ?? []).map((node) => ({
                value: node.id,
                label: `${node.name}${node.code ? ` (${node.code})` : ''}`,
            })),
        [tree],
    );

    const selectedGroup = useMemo(
        () => (tree ?? []).find((node) => node.id === selectedId) ?? null,
        [tree, selectedId],
    );

    const subNodeOptions = useMemo(() => {
        const source =
            selectedGroup?.children ??
            (filters.level && filters.node
                ? (findNode(tree ?? [], filters.node)?.children ?? [])
                : []);

        return (source ?? []).map((node) => ({
            value: node.id,
            label: `${node.name}${node.code ? ` (${node.code})` : ''}`,
        }));
    }, [selectedGroup, filters.level, filters.node, tree]);

    const locationOptions = useMemo(
        () =>
            (locations ?? []).map((loc) => ({
                value: loc.id,
                label: loc.name,
            })),
        [locations],
    );

    const departmentOptions = useMemo(
        () =>
            (departments ?? []).map((dept) => ({
                value: dept.id_department,
                label: dept.nama_department,
            })),
        [departments],
    );

    const activeFilterCount = [
        search.trim(),
        statusFilter,
        assetTypeFilter,
        departmentFilter,
        conditionFilter,
        locationFilter,
        selectedId ?? '',
        preset !== 'all' ? preset : '',
    ].filter(Boolean).length;

    const navigate = (params: Record<string, string>) => {
        router.get(
            index.url({ tenant: tenantCode }, { query: params }),
            {},
            {
                preserveState: true,
                replace: true,
                only: [
                    'tree',
                    'selected',
                    'breadcrumb',
                    'assets',
                    'summary',
                    'unclassifiedCount',
                    'descendantFallback',
                    'items',
                    'filters',
                    'presetCounts',
                    'preset',
                    'departments',
                ],
            },
        );
    };

    const currentParams = (): Record<string, string> => {
        const params: Record<string, string> = {};

        if (selectedId && serverSelected) {
            params.level = serverSelected.level;
            params.node = serverSelected.id;
        } else if (filters.level && filters.node) {
            params.level = filters.level;
            params.node = filters.node;
        }

        if (search.trim()) {
            params.search = search.trim();
        }

        if (statusFilter) {
            params.status = statusFilter;
        }

        if (assetTypeFilter) {
            params.asset_type = assetTypeFilter;
        }

        if (departmentFilter) {
            params.department = departmentFilter;
        }

        if (locationFilter) {
            params.location = locationFilter;
        }

        if (conditionFilter) {
            params.condition = conditionFilter;
        }

        if (preset !== 'all') {
            params.preset = preset;
        }

        return params;
    };

    const reload = (overrides: Record<string, string> = {}) => {
        navigate({ ...currentParams(), ...overrides });
    };

    const handleNodeSelect = (node: BrowseNode) => {
        setSelectedId(node.id);
        setTreeSearch('');
        navigate({
            level: node.level,
            node: node.id,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(assetTypeFilter ? { asset_type: assetTypeFilter } : {}),
            ...(departmentFilter ? { department: departmentFilter } : {}),
            ...(locationFilter ? { location: locationFilter } : {}),
            ...(conditionFilter ? { condition: conditionFilter } : {}),
            ...(preset !== 'all' ? { preset } : {}),
        });
    };

    const clearNode = () => {
        setSelectedId(null);
        setTreeSearch('');
        reload();
    };

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('');
        setAssetTypeFilter('');
        setDepartmentFilter('');
        setLocationFilter('');
        setConditionFilter('');
        setPreset('all');
        navigate({});
    };

    const toggleSelect = (id: string) => {
        setSelected((prev) => {
            const next = new Set(prev);

            if (next.has(id)) {
                next.delete(id);
            } else if (next.size < MAX_BULK) {
                next.add(id);
            } else {
                toast.warning(`Maksimal ${MAX_BULK} aset per perintah.`);
            }

            return next;
        });
    };

    const toggleSelectAll = () => {
        setSelected((prev) => {
            const next = new Set(prev);

            if (allSelected) {
                pageIds.forEach((id) => next.delete(id));
            } else {
                pageIds.forEach((id) => next.add(id));
            }

            return next;
        });
    };

    const goToPage = (page: number) => {
        if (
            page < 1 ||
            page > safeAssets.last_page ||
            page === safeAssets.current_page
        ) {
            return;
        }

        navigate({ ...currentParams(), page: String(page) });
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            const params = currentParams();
            params.search = value.trim();
            navigate(params);
        }, 350);
    };

    const exportHref = (format: 'xlsx' | 'pdf') =>
        `${index.url({ tenant: tenantCode })}/export?${new URLSearchParams(
            buildBrowseQuery({
                level: serverSelected?.level ?? filters.level,
                node: serverSelected?.id ?? filters.node,
                search,
                status: statusFilter,
                assetType: assetTypeFilter,
                department: departmentFilter,
                condition: conditionFilter,
                location: locationFilter,
                preset,
            }),
        ).toString()}&format=${format}`;

    const submitTransfer = ({
        toLocationId,
        notes,
    }: {
        toLocationId: string;
        notes: string;
    }) => {
        setSubmitting(true);

        router.post(
            storeTransfer.url({ tenant: tenantCode }, { query: {} }),
            {
                asset_ids: selectedIds,
                to_location_id: toLocationId,
                notes,
            },
            {
                preserveScroll: true,
                onFinish: () => {
                    setSubmitting(false);
                    setTransferOpen(false);
                    setSelected(new Set());
                },
            },
        );
    };

    const submitOpname = ({
        title,
        notes,
    }: {
        title: string;
        notes: string;
    }) => {
        setSubmitting(true);

        router.post(
            storeOpname.url({ tenant: tenantCode }),
            {
                title,
                notes,
                asset_ids: selectedIds,
            },
            {
                preserveScroll: true,
                onFinish: () => {
                    setSubmitting(false);
                    setOpnameOpen(false);
                    setSelected(new Set());
                },
            },
        );
    };

    const filteredTotal = safeAssets.total;
    const scopeLabel = selectedGroup?.name ?? 'Semua Klasifikasi';
    const rangeLabel =
        safeAssets.from > 0
            ? `Menampilkan ${numId(safeAssets.from)}–${numId(safeAssets.to)} dari ${numId(filteredTotal)} Unit`
            : `Menampilkan 0 dari ${numId(filteredTotal)} Unit`;

    const groupedSections = groupAssetsByClassification(pageAssets);

    return (
        <div
            className={cn(
                'relative flex min-h-[100dvh] flex-col bg-background text-foreground',
                isProcessing && 'pointer-events-none opacity-60',
            )}
        >
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 p-4 md:p-6">
                    {/* Desktop (frame FigCraft `573`): ringkasan, panel filter
                        lanjutan, lalu inventaris bertab. Sembunyi di bawah `lg`
                        supaya layout mobile (`1556`) dipakai. */}
                    <div className="hidden flex-col gap-5 lg:flex">
                <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                            Data Aset &amp; Filter Lanjutan
                        </h1>
                        <p className="mt-0.5 text-[13px] leading-[18px] text-fc-ink-muted">
                            Inventaris lengkap unit aset, klasifikasi bertingkat, status siklus hidup, dan kondisi fisik
                        </p>
                    </div>
                    {canCreate && (
                        <Button
                            asChild
                            className="h-[34px] shrink-0 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover"
                        >
                            <Link href={create.url({ tenant: String(tenantCode) })}>
                                <Plus className="size-[18px]" aria-hidden="true" />
                                Tambah Aset
                            </Link>
                        </Button>
                    )}
                </header>
                {isProcessing && (
                    <div className="absolute top-1/2 left-1/2 z-[200] -translate-x-1/2 -translate-y-1/2">
                        <div className="flex items-center gap-2 rounded-lg border border-fc-border bg-card px-4 py-2 text-[13px] font-semibold text-fc-ink shadow-overlay">
                            <Spinner className="size-4" />
                            Memuat data...
                        </div>
                    </div>
                )}

                <AssetPopulationSummary
                    summary={
                        summary ?? {
                            total: 0,
                            fixed_asset: 0,
                            equipment: 0,
                            active: 0,
                            fixed_asset_pct: 0,
                            equipment_pct: 0,
                        }
                    }
                    filteredTotal={filteredTotal}
                />

                <AssetAdvancedFilterPanel
                    search={search}
                    onSearchChange={handleSearchChange}
                    status={statusFilter}
                    onStatusChange={(value) => {
                        setStatusFilter(value);
                        reload({ status: value });
                    }}
                    assetType={assetTypeFilter}
                    onAssetTypeChange={(value) => {
                        setAssetTypeFilter(value);
                        reload({ asset_type: value });
                    }}
                    condition={conditionFilter}
                    onConditionChange={(value) => {
                        setConditionFilter(value);
                        reload({ condition: value });
                    }}
                    location={locationFilter}
                    onLocationChange={(value) => {
                        setLocationFilter(value);
                        reload({ location: value });
                    }}
                    department={departmentFilter}
                    onDepartmentChange={(value) => {
                        setDepartmentFilter(value);
                        reload({ department: value });
                    }}
                    groupId={
                        serverSelected?.level === 'group'
                            ? serverSelected.id
                            : ''
                    }
                    onGroupChange={(value) =>
                        handleNodeSelect({
                            id: value,
                            level: 'group' as ClassificationLevel,
                        } as BrowseNode)
                    }
                    subNodeId={
                        serverSelected && serverSelected.level !== 'group'
                            ? serverSelected.id
                            : ''
                    }
                    onSubNodeChange={(value) => {
                        const node = findNode(tree ?? [], value);

                        if (node) {
                            handleNodeSelect(node as BrowseNode);
                        }
                    }}
                    groups={groupOptions}
                    subNodes={subNodeOptions}
                    locations={locationOptions}
                    departments={departmentOptions}
                    preset={preset}
                    onPresetChange={(next) => {
                        setPreset(next);
                        const params = currentParams();

                        if (next === 'all') {
                            delete params.preset;
                        } else {
                            params.preset = next;
                        }

                        navigate(params);
                    }}
                    presetCounts={
                        presetCounts ?? {
                            all: 0,
                            needs_repair: 0,
                            loaned: 0,
                            fixed_asset: 0,
                        }
                    }
                    activeFilterCount={activeFilterCount}
                    onReset={clearFilters}
                    onExport={(format) => {
                        window.location.href = exportHref(format);
                    }}
                    onOpenImport={() => setImportOpen(true)}
                    rangeLabel={rangeLabel}
                    tenantCode={String(tenantCode)}
                />

                <div className="hidden flex-col gap-4 lg:flex">
                    <AssetInventoryBar
                        view={activeView}
                        onViewChange={setListView}
                        selectedIds={selectedIds}
                        tenantCode={String(tenantCode)}
                        onRequestTransfer={() => setTransferOpen(true)}
                        onMarkOpname={() => setOpnameOpen(true)}
                    />

                    <div className="flex flex-col gap-4">
                        <ExplorerHeading title={scopeLabel} />

                        <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
                            <div className="hidden xl:block">
                                <AssetClassificationExplorer
                                    tree={tree ?? []}
                                    selectedId={selectedId}
                                    totalAssets={summary?.total ?? 0}
                                    onSelect={(node) => handleNodeSelect(node)}
                                    onClear={clearNode}
                                />
                            </div>

                            <section
                                aria-label="Daftar aset"
                                className="flex min-w-0 flex-1 flex-col gap-4"
                            >
                                <div className="xl:hidden">
                                    <Button
                                        variant="ghost"
                                        className="h-9 gap-2 rounded-lg border border-fc-border bg-card px-3 text-[13px] font-semibold text-fc-ink"
                                        onClick={() => setFilterSheetOpen(true)}
                                    >
                                        <SlidersHorizontal
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Filter & Klasifikasi
                                    </Button>
                                </div>

                                {pageAssets.length === 0 ? (
                                    <EmptyInventaris
                                        hasFilters={activeFilterCount > 0}
                                        onClear={clearFilters}
                                    />
                                ) : activeView === 'table' ? (
                                    <AssetTable
                                        assets={pageAssets}
                                        tenantCode={String(tenantCode)}
                                        selected={selected}
                                        allSelected={allSelected}
                                        onToggleSelect={toggleSelect}
                                        onToggleAll={toggleSelectAll}
                                    />
                                ) : (
                                    <div className="flex flex-col gap-5">
                                        {groupedSections.map((section) => (
                                            <section
                                                key={section.key}
                                                className="flex flex-col gap-3"
                                            >
                                                <GroupHeading
                                                    section={section}
                                                />

                                                {section.assets.length === 1 ? (
                                                    <AssetWideRow
                                                        asset={
                                                            section.assets[0]
                                                        }
                                                        tenantCode={String(
                                                            tenantCode,
                                                        )}
                                                        selected={selected.has(
                                                            section.assets[0]
                                                                .id,
                                                        )}
                                                        onToggleSelect={
                                                            toggleSelect
                                                        }
                                                    />
                                                ) : (
                                                    <div className="grid gap-3 lg:grid-cols-2">
                                                        {section.assets.map(
                                                            (asset) => (
                                                                <AssetBentoCard
                                                                    key={
                                                                        asset.id
                                                                    }
                                                                    asset={
                                                                        asset
                                                                    }
                                                                    tenantCode={String(
                                                                        tenantCode,
                                                                    )}
                                                                    selected={selected.has(
                                                                        asset.id,
                                                                    )}
                                                                    onToggleSelect={
                                                                        toggleSelect
                                                                    }
                                                                />
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                            </section>
                                        ))}
                                    </div>
                                )}

                                <AssetPaginationFooter
                                    from={safeAssets.from ?? 0}
                                    to={safeAssets.to ?? 0}
                                    total={safeAssets.total}
                                    currentPage={safeAssets.current_page}
                                    lastPage={safeAssets.last_page}
                                    onChangePage={goToPage}
                                />
                            </section>
                        </div>
                    </div>
                    </div>
                </div>

                <div className="lg:hidden">
                    <AssetMobileInventaris
                        summary={
                            summary ?? {
                                total: 0,
                                fixed_asset: 0,
                                equipment: 0,
                                active: 0,
                                fixed_asset_pct: 0,
                                equipment_pct: 0,
                            }
                        }
                        filteredTotal={filteredTotal}
                        search={search}
                        onSearchChange={handleSearchChange}
                        onOpenFilters={() => setFilterSheetOpen(true)}
                        tree={(tree ?? []).map((node) => ({
                            id: node.id,
                            name: node.name,
                            asset_count: node.asset_count ?? 0,
                        }))}
                        selectedId={selectedId}
                        onSelectGroup={(nodeId) => {
                            const node = nodeId
                                ? findNode(tree ?? [], nodeId)
                                : null;

                            if (node) {
                                handleNodeSelect(node as BrowseNode);
                            } else {
                                clearNode();
                            }
                        }}
                        view={activeView}
                        onViewChange={setListView}
                        sections={groupedSections}
                        totalAssets={summary?.total ?? 0}
                        tenantCode={String(tenantCode)}
                        selected={selected}
                        onToggleSelect={toggleSelect}
                        pagination={{
                            from: safeAssets.from ?? 0,
                            to: safeAssets.to ?? 0,
                            total: safeAssets.total,
                            currentPage: safeAssets.current_page,
                            lastPage: safeAssets.last_page,
                            onChangePage: goToPage,
                        }}
                    />
                </div>

                <ImportResultPanel />
            </div>

            <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
                <SheetContent
                    side="left"
                    className="w-[300px] overflow-y-auto p-4"
                >
                    <SheetHeader>
                        <SheetTitle>Filter & Klasifikasi</SheetTitle>
                    </SheetHeader>

                    <div className="mt-4 flex flex-col gap-4">
                        <div className="relative">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-fc-ink-muted"
                                aria-hidden="true"
                            />
                            <Input
                                type="text"
                                value={search}
                                onChange={(e) =>
                                    handleSearchChange(e.target.value)
                                }
                                placeholder="Cari kode, nama, PIC..."
                                aria-label="Cari aset"
                                className="h-11 rounded-[13px] border-fc-border bg-card pr-10 pl-9 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30 md:text-[13px]"
                            />
                            {search && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleSearchChange('')}
                                    aria-label="Hapus kata kunci pencarian"
                                    className="absolute top-1/2 right-1.5 size-7 min-h-7 min-w-7 -translate-y-1/2 rounded-full p-0 text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 sm:size-7 sm:min-h-7 sm:min-w-7"
                                >
                                    <X className="size-3.5" aria-hidden="true" />
                                </Button>
                            )}
                        </div>

                        <AssetFilterSheet
                            status={statusFilter}
                            onStatusChange={(value) => {
                                setStatusFilter(value);
                                reload({ status: value });
                            }}
                            condition={conditionFilter}
                            onConditionChange={(value) => {
                                setConditionFilter(value);
                                reload({ condition: value });
                            }}
                            assetType={assetTypeFilter}
                            onAssetTypeChange={(value) => {
                                setAssetTypeFilter(value);
                                reload({ asset_type: value });
                            }}
                            location={locationFilter}
                            onLocationChange={(value) => {
                                setLocationFilter(value);
                                reload({ location: value });
                            }}
                            department={departmentFilter}
                            onDepartmentChange={(value) => {
                                setDepartmentFilter(value);
                                reload({ department: value });
                            }}
                            locations={locationOptions}
                            departments={departmentOptions}
                            preset={preset}
                            onPresetChange={(next) => {
                                setPreset(next);
                                const params = currentParams();

                                if (next === 'all') {
                                    delete params.preset;
                                } else {
                                    params.preset = next;
                                }

                                navigate(params);
                            }}
                            presetCounts={
                                presetCounts ?? {
                                    all: 0,
                                    needs_repair: 0,
                                    loaned: 0,
                                    fixed_asset: 0,
                                }
                            }
                        />

                        <AssetClassificationExplorer
                            tree={tree ?? []}
                            selectedId={selectedId}
                            totalAssets={summary?.total ?? 0}
                            onSelect={(node) => {
                                handleNodeSelect(node);
                                setFilterSheetOpen(false);
                            }}
                            onClear={() => {
                                clearNode();
                                setFilterSheetOpen(false);
                            }}
                        />

                        <Button
                            variant="ghost"
                            onClick={clearFilters}
                            className="h-9 gap-2 rounded-lg border border-fc-border bg-card text-[13px] font-semibold text-fc-ink"
                        >
                            <X className="size-4" aria-hidden="true" />
                            Reset Filter
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>

            <RequestTransferDialog
                open={transferOpen}
                onOpenChange={setTransferOpen}
                selectedCount={selectedIds.length}
                locations={locationOptions}
                onSubmit={submitTransfer}
                pending={submitting}
            />

            <MarkOpnameDialog
                open={opnameOpen}
                onOpenChange={setOpnameOpen}
                selectedCount={selectedIds.length}
                onSubmit={submitOpname}
                pending={submitting}
            />

            <AssetImportDialog
                open={importOpen}
                items={items ?? []}
                onClose={() => setImportOpen(false)}
            />
        </div>
    );
}
