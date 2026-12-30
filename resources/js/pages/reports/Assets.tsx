import { Head, router, usePage } from '@inertiajs/react';
import { PackageOpen, SearchX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { useIsProcessing } from '@/hooks/use-is-processing';
import {
    ASSET_REPORT_COLUMN_KEYS,
    DEFAULT_COLUMN_KEYS,
    LOCAL_STORAGE_KEY,
    resolveExportColumns,
} from '@/lib/asset-report-columns';
import type { AssetRow } from '@/lib/asset-report-columns';
import {
    ASSET_REPORT_FILTER_LABELS,
    formatFilterValue,
} from '@/lib/asset-report-filters';
import type { ReportFilterValue } from '@/lib/asset-report-filters';
import { AssetDetailSheet } from '@/pages/reports/components/asset-detail-sheet';
import { AssetReportCards } from '@/pages/reports/components/asset-report-cards';
import { AssetReportColumnPicker } from '@/pages/reports/components/asset-report-column-picker';
import { AssetReportFilterSheet } from '@/pages/reports/components/asset-report-filter-sheet';
import {
    AssetReportActiveFilters,
    AssetReportFilterToolbar,
} from '@/pages/reports/components/asset-report-filter-toolbar';
import type { QuickFilterKey } from '@/pages/reports/components/asset-report-filter-toolbar';
import {
    buildFilterParams,
    countActiveFilters,
    normalizeFilterState,
} from '@/pages/reports/components/asset-report-filter-utils';
import type { ReportFilterState } from '@/pages/reports/components/asset-report-filter-utils';
import { AssetReportTable } from '@/pages/reports/components/asset-report-table';
import { ReportPageHeader } from '@/pages/reports/components/report-page-header';
import { ReportPagination } from '@/pages/reports/components/report-pagination';
import { ReportSummaryCards } from '@/pages/reports/components/report-summary-cards';
import type { ReportSummary } from '@/pages/reports/components/report-summary-cards';
import { ReportTabs } from '@/pages/reports/components/report-tabs';
import { ReportToolbar } from '@/pages/reports/components/report-toolbar';
import {
    index as assetReportIndex,
    exportMethod as assetReportExport,
    print as assetReportPrint,
} from '@/routes/tenant/reports/assets';

type ClassificationOption = {
    value: string;
    label: string;
    level: string;
};

type Props = {
    assets: {
        data: AssetRow[];
        current_page: number;
        last_page: number;
        per_page: number;
        from: number | null;
        to: number | null;
        total: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters: Record<string, string | string[]>;
    departmentScoped: boolean;
    summary: ReportSummary;
    sort: { column: string; direction: 'asc' | 'desc' };
    items: { id: string; code: string; name: string }[];
    locations: { id: string; name: string }[];
    departments: { id_department: string; nama_department: string }[];
    employees: { id_employee: string; nama_employee: string }[];
    classifications: ClassificationOption[];
};

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Validasi filter dikembalikan server sebagai JSON 422 (bukan redirect
 * Inertia). Ambil peta error dari body respons agar bisa ditampilkan inline
 * tanpa memicu dialog error bawaan Inertia.
 */
function extractValidationErrors(
    data: unknown,
): Record<string, string | string[]> | null {
    let payload = data;

    if (typeof payload === 'string') {
        try {
            payload = JSON.parse(payload);
        } catch {
            return null;
        }
    }

    if (typeof payload !== 'object' || payload === null) {
        return null;
    }

    const errors = (payload as { errors?: unknown }).errors;

    if (
        typeof errors !== 'object' ||
        errors === null ||
        Array.isArray(errors)
    ) {
        return null;
    }

    return errors as Record<string, string | string[]>;
}

export default function AssetsReport() {
    const page = usePage<
        Props & { tenant?: { code?: string | number } | null }
    >();
    const {
        assets,
        filters,
        departmentScoped,
        summary,
        sort,
        items,
        locations,
        departments,
        employees,
        classifications,
        tenant,
    } = page.props;

    const tenantCode = tenant?.code ?? '';
    const reportUrl = assetReportIndex({ tenant: tenantCode }).url;
    const isProcessing = useIsProcessing();

    const appliedSearch =
        typeof filters.search === 'string' ? filters.search : '';
    const [search, setSearch] = useState<string>(appliedSearch);
    const [prevAppliedSearch, setPrevAppliedSearch] =
        useState<string>(appliedSearch);
    const [draftFilters, setDraftFilters] = useState<ReportFilterState>({
        ...filters,
    });
    const [sheetOpen, setSheetOpen] = useState(false);
    const [filterErrors, setFilterErrors] = useState<
        Record<string, string | string[]>
    >({});
    const [columns, setColumns] = useState<string[]>(() => {
        if (typeof window === 'undefined') {
            return DEFAULT_COLUMN_KEYS;
        }

        try {
            const saved = localStorage.getItem(LOCAL_STORAGE_KEY);

            if (saved) {
                const parsed = JSON.parse(saved);
                const valid = Array.isArray(parsed)
                    ? parsed.filter((k: string) =>
                          ASSET_REPORT_COLUMN_KEYS.includes(k),
                      )
                    : [];

                if (valid.length > 0) {
                    return valid;
                }
            }
        } catch {
            return DEFAULT_COLUMN_KEYS;
        }

        return DEFAULT_COLUMN_KEYS;
    });
    const [detailAsset, setDetailAsset] = useState<AssetRow | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const filtersRef = useRef<Record<string, string | string[]>>(filters);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    if (prevAppliedSearch !== appliedSearch) {
        setPrevAppliedSearch(appliedSearch);
        setSearch(appliedSearch);
    }

    useEffect(() => {
        filtersRef.current = filters;
    }, [filters]);

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const openDetail = (asset: AssetRow) => {
        setDetailAsset(asset);
        setDetailOpen(true);
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(columns));
        }
    }, [columns]);

    const cancelPendingSearch = () => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }
    };

    const runQuery = (state: ReportFilterState, onSuccess?: () => void) => {
        router.get(reportUrl, buildFilterParams(state), {
            preserveState: true,
            preserveScroll: true,
            only: ['assets', 'filters', 'summary', 'sort'],
            onSuccess: () => {
                setFilterErrors({});
                onSuccess?.();
            },
            onError: (errors) => {
                setFilterErrors(errors as Record<string, string | string[]>);
            },
            onHttpException: (response) => {
                if (response.status !== 422) {
                    return;
                }

                const errors = extractValidationErrors(response.data);

                if (!errors) {
                    return;
                }

                setFilterErrors(errors);

                return false;
            },
        });
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);
        cancelPendingSearch();
        searchTimer.current = setTimeout(() => {
            const current = filtersRef.current;
            const currentSearch =
                typeof current.search === 'string' ? current.search : '';
            const nextSearch = value.trim();

            if (currentSearch === nextSearch) {
                return;
            }

            runQuery({ ...current, search: nextSearch });
        }, SEARCH_DEBOUNCE_MS);
    };

    const handleSearchClear = () => {
        cancelPendingSearch();
        setSearch('');
        setFilterErrors({});
        runQuery({ ...filtersRef.current, search: '' });
    };

    const handleQuickFilterChange = (key: QuickFilterKey, value: string) => {
        cancelPendingSearch();
        setFilterErrors({});
        runQuery({
            ...filtersRef.current,
            search: search.trim(),
            [key]: value,
        });
    };

    const removeFilter = (key: string) => {
        cancelPendingSearch();
        setFilterErrors({});
        const rest: ReportFilterState = {
            ...filtersRef.current,
            search: search.trim(),
        };
        delete rest[key];

        if (key === 'search') {
            setSearch('');
        }

        runQuery(rest);
    };

    const resetFilters = () => {
        cancelPendingSearch();
        setSearch('');
        setFilterErrors({});
        runQuery({});
    };

    const openFilterSheet = () => {
        setFilterErrors({});
        setDraftFilters({
            ...filtersRef.current,
            search: search.trim(),
        });
        setSheetOpen(true);
    };

    const handleSheetOpenChange = (open: boolean) => {
        if (!open) {
            setFilterErrors({});
            setDraftFilters({ ...filtersRef.current });
        }

        setSheetOpen(open);
    };

    const handleDraftChange = (key: string, value: string | string[]) => {
        setDraftFilters((state) => ({ ...state, [key]: value }));
        setFilterErrors((state) => {
            if (!(key in state)) {
                return state;
            }

            const next = { ...state };
            delete next[key];

            return next;
        });
    };

    const resetDraftFilters = () => {
        setDraftFilters({});
        setFilterErrors({});
    };

    const applyDraftFilters = () => {
        runQuery(draftFilters, () => {
            setSheetOpen(false);
        });
    };

    const isDirty =
        normalizeFilterState(draftFilters) !== normalizeFilterState(filters);

    const describeFilter = (key: string, value: ReportFilterValue): string => {
        if (key === 'item_id') {
            const item = items.find((i) => i.id === value);

            return item ? `${item.code} - ${item.name}` : String(value);
        }

        if (key === 'location_id') {
            return locations.find((l) => l.id === value)?.name ?? String(value);
        }

        if (key === 'department_id') {
            return (
                departments.find((d) => d.id_department === value)
                    ?.nama_department ?? String(value)
            );
        }

        if (key === 'classification') {
            return (
                classifications.find((c) => c.value === value)?.label ??
                String(value)
            );
        }

        return formatFilterValue(key, value);
    };

    const activeChips = Object.entries(filters).map(([key, value]) => ({
        key,
        label: `${ASSET_REPORT_FILTER_LABELS[key] ?? key}: ${describeFilter(key, value)}`,
    }));
    const activeCount = countActiveFilters(filters);
    const hasActiveFilters = activeCount > 0;

    const exportColumns = resolveExportColumns(columns);

    const exportFile = (format: 'xlsx' | 'pdf') => {
        const params = {
            ...filters,
            sort: sort.column,
            direction: sort.direction,
            format,
            columns: exportColumns,
        };
        const url = assetReportExport(
            { tenant: tenantCode },
            { query: params },
        ).url;
        window.location.assign(url);
    };

    // Halaman print server-rendered (semua baris hasil filter) di tab baru;
    // halaman itu otomatis memanggil window.print().
    const printReport = () => {
        const params = {
            ...filters,
            sort: sort.column,
            direction: sort.direction,
            columns: exportColumns,
        };
        const url = assetReportPrint(
            { tenant: tenantCode },
            { query: params },
        ).url;
        window.open(url, '_blank', 'noopener');
    };

    const onSort = (column: string) => {
        const direction =
            sort.column === column && sort.direction === 'asc' ? 'desc' : 'asc';
        router.get(
            reportUrl,
            { ...filters, sort: column, direction, page: 1 },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['assets', 'sort'],
            },
        );
    };

    const onPageChange = (url: string | null) => {
        if (!url) {
            return;
        }

        router.get(
            url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                only: ['assets', 'sort'],
            },
        );
    };

    const rangeLabel =
        assets.total === 0
            ? 'Belum ada hasil'
            : `Menampilkan ${assets.from ?? 0}–${assets.to ?? 0} dari ${assets.total.toLocaleString('id-ID')} ${activeChips.length > 0 ? 'hasil filter' : 'aset'}`;

    const isEmpty = assets.data.length === 0;
    const neverFilled =
        isEmpty && assets.total === 0 && activeChips.length === 0;

    return (
        <>
            <Head title="Pusat Laporan Aset" />

            <div className="relative flex min-h-[100dvh] flex-1 flex-col bg-fc-canvas text-fc-ink">
                <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 md:gap-5 md:p-6">
                    <ReportPageHeader
                        onExport={exportFile}
                        isProcessing={isProcessing}
                        departmentScoped={departmentScoped}
                    />

                    <ReportTabs />

                    <ReportSummaryCards summary={summary} />

                    <ReportToolbar
                        isProcessing={isProcessing}
                        rangeLabel={rangeLabel}
                        onPrint={printReport}
                    >
                        <AssetReportColumnPicker
                            columns={columns}
                            onChange={setColumns}
                        />
                    </ReportToolbar>

                    <AssetReportFilterToolbar
                        search={search}
                        status={
                            typeof filters.status === 'string'
                                ? filters.status
                                : ''
                        }
                        condition={
                            typeof filters.condition === 'string'
                                ? filters.condition
                                : ''
                        }
                        assetType={
                            typeof filters.asset_type === 'string'
                                ? filters.asset_type
                                : ''
                        }
                        classification={
                            typeof filters.classification === 'string'
                                ? filters.classification
                                : ''
                        }
                        classifications={classifications}
                        activeCount={activeCount}
                        hasActiveFilters={hasActiveFilters}
                        isProcessing={isProcessing}
                        sheetOpen={sheetOpen}
                        onSearchChange={handleSearchChange}
                        onSearchClear={handleSearchClear}
                        onQuickFilterChange={handleQuickFilterChange}
                        onOpenFilters={openFilterSheet}
                        onReset={resetFilters}
                    />

                    <AssetReportActiveFilters
                        chips={activeChips}
                        onRemove={removeFilter}
                        onReset={resetFilters}
                    />

                    <div
                        className="overflow-hidden rounded-[10px] border border-fc-border bg-fc-panel shadow-fc"
                        aria-busy={isProcessing}
                    >
                        {isEmpty && !isProcessing ? (
                            <div className="p-6">
                                <EmptyState
                                    variant="plain"
                                    icon={neverFilled ? PackageOpen : SearchX}
                                    title={
                                        neverFilled
                                            ? 'Belum ada aset tercatat'
                                            : 'Tidak ada aset yang cocok'
                                    }
                                    description={
                                        neverFilled
                                            ? 'Aset yang sudah tersimpan akan muncul di laporan ini begitu ada data.'
                                            : 'Coba ubah kata kunci atau lepas beberapa filter untuk memperluas hasil.'
                                    }
                                    action={
                                        neverFilled ? undefined : (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={resetFilters}
                                                className="h-11 min-h-11 rounded-lg border-fc-border bg-card text-xs font-semibold text-fc-ink shadow-none hover:bg-fc-track md:h-9 md:min-h-9 md:text-[13px]"
                                            >
                                                <X
                                                    className="mr-2 size-4"
                                                    aria-hidden
                                                />
                                                Reset semua filter
                                            </Button>
                                        )
                                    }
                                />
                            </div>
                        ) : (
                            <>
                                <AssetReportTable
                                    assets={assets.data}
                                    columns={columns}
                                    sort={sort}
                                    onSort={onSort}
                                    onRowSelect={openDetail}
                                    loading={isProcessing}
                                    className="hidden md:block"
                                />
                                <div className="p-3 md:hidden">
                                    <AssetReportCards
                                        assets={assets.data}
                                        onRowSelect={openDetail}
                                        loading={isProcessing}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    {assets.last_page > 1 && (
                        <ReportPagination
                            links={assets.links}
                            currentPage={assets.current_page}
                            lastPage={assets.last_page}
                            from={assets.from}
                            to={assets.to}
                            total={assets.total}
                            onPageChange={onPageChange}
                        />
                    )}
                </div>
            </div>

            <AssetReportFilterSheet
                open={sheetOpen}
                filterState={draftFilters}
                errors={filterErrors}
                isProcessing={isProcessing}
                isDirty={isDirty}
                items={items}
                locations={locations}
                departments={departments}
                employees={employees}
                classifications={classifications}
                onOpenChange={handleSheetOpenChange}
                onChange={handleDraftChange}
                onApply={applyDraftFilters}
                onReset={resetDraftFilters}
            />

            <AssetDetailSheet
                asset={detailAsset}
                open={detailOpen}
                onOpenChange={setDetailOpen}
            />
        </>
    );
}

AssetsReport.layout = (props: {
    tenant?: { code?: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Pusat Laporan Aset',
            href: assetReportIndex({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
