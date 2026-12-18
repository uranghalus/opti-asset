import { Head, router, usePage } from '@inertiajs/react';
import { PackageOpen, SearchX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ResourcePagination } from '@/components/resource-pagination';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { VibrantBackground } from '@/components/vibrant-background';
import { useIsProcessing } from '@/hooks/use-is-processing';
import {
    ASSET_REPORT_COLUMN_KEYS,
    DEFAULT_COLUMN_KEYS,
    LOCAL_STORAGE_KEY,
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
import { AssetReportFilterPanel } from '@/pages/reports/components/asset-report-filter-panel';
import { AssetReportTable } from '@/pages/reports/components/asset-report-table';
import { ReportPageHeader } from '@/pages/reports/components/report-page-header';
import { ReportToolbar } from '@/pages/reports/components/report-toolbar';
import {
    index as assetReportIndex,
    exportMethod as assetReportExport,
    print as assetReportPrint,
} from '@/routes/tenant/reports/assets';

type FilterState = Record<string, string | string[] | null | undefined>;

/** Normalisasi nilai filter (buang kosong) untuk membandingkan draft vs diterapkan. */
const normalizeFilters = (
    source: Record<string, string | string[] | null | undefined>,
): string => {
    const entries: Record<string, string> = {};
    Object.entries(source).forEach(([key, value]) => {
        if (value === '' || value === null || value === undefined) {
            return;
        }

        if (Array.isArray(value) && value.length === 0) {
            return;
        }

        entries[key] = Array.isArray(value)
            ? [...value].sort().join(',')
            : value;
    });

    return Object.keys(entries)
        .sort()
        .map((key) => `${key}=${entries[key]}`)
        .join('&');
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
    summary: {
        total_assets: number;
        total_purchase_price: string;
        total_acquisition_cost: string;
    };
    sort: { column: string; direction: 'asc' | 'desc' };
    items: { id: string; code: string; name: string }[];
    locations: { id: string; name: string }[];
    departments: { id_department: string; nama_department: string }[];
    employees: { id_employee: string; nama_employee: string }[];
};

export default function AssetsReport() {
    const page = usePage<Props & { tenant: string }>();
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
    } = page.props;

    const tenantCode = (
        page.props as unknown as { tenant?: { code?: string | number | null } }
    ).tenant?.code as string | number;

    const reportUrl = assetReportIndex({ tenant: tenantCode }).url;
    const isProcessing = useIsProcessing();

    const [filterState, setFilterState] = useState<FilterState>({ ...filters });
    const [filterErrors, setFilterErrors] = useState<
        Record<string, string | string[]>
    >({});
    const [columns, setColumns] = useState<string[]>(DEFAULT_COLUMN_KEYS);
    const [filtersOpen, setFiltersOpen] = useState(
        () => Object.keys(filters).length > 0,
    );
    const [detailAsset, setDetailAsset] = useState<AssetRow | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const openDetail = (asset: AssetRow) => {
        setDetailAsset(asset);
        setDetailOpen(true);
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(LOCAL_STORAGE_KEY);

            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    const valid = Array.isArray(parsed)
                        ? parsed.filter((k: string) =>
                              ASSET_REPORT_COLUMN_KEYS.includes(k),
                          )
                        : [];

                    if (valid.length > 0) {
                        setColumns(valid);
                    }
                } catch {}
            }
        }
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(columns));
        }
    }, [columns]);

    useEffect(() => {
        setFilterState({ ...filters });
    }, [filters]);

    const applyFilters = () => {
        const params: Record<string, string | string[]> = {};
        Object.entries(filterState).forEach(([key, value]) => {
            if (value === '' || value === null || value === undefined) {
                return;
            }

            if (Array.isArray(value) && value.length === 0) {
                return;
            }

            params[key] = value;
        });
        router.get(reportUrl, params, {
            preserveState: true,
            preserveScroll: true,
            only: ['assets', 'filters', 'summary', 'sort'],
            onSuccess: () => setFilterErrors({}),
            onError: (errors) => {
                setFilterErrors(errors as Record<string, string | string[]>);
                setFiltersOpen(true);
            },
        });
    };

    const resetFilters = () => {
        setFilterState({});
        setFilterErrors({});
        router.get(
            reportUrl,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                only: ['assets', 'filters', 'summary', 'sort'],
            },
        );
    };

    const removeFilter = (key: string) => {
        const rest = { ...filters };
        delete rest[key];
        setFilterState((state) => {
            const next = { ...state };
            delete next[key];

            return next;
        });
        router.get(reportUrl, rest, {
            preserveState: true,
            preserveScroll: true,
            only: ['assets', 'filters', 'summary', 'sort'],
        });
    };

    const isDirty = normalizeFilters(filterState) !== normalizeFilters(filters);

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

        return formatFilterValue(key, value);
    };

    const activeChips = Object.entries(filters).map(([key, value]) => ({
        key,
        label: `${ASSET_REPORT_FILTER_LABELS[key] ?? key}: ${describeFilter(key, value)}`,
    }));

    const exportFile = (format: 'xlsx' | 'pdf') => {
        const params = {
            ...filters,
            sort: sort.column,
            direction: sort.direction,
            format,
            columns,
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
            columns,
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
            <Head title="Laporan Daftar Aset" />
            <VibrantBackground variant="default" className="opacity-70" />

            <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 md:gap-5 md:p-6">
                <ReportPageHeader
                    totalAssets={summary.total_assets}
                    totalPurchasePrice={summary.total_purchase_price}
                    totalAcquisitionCost={summary.total_acquisition_cost}
                    departmentScoped={departmentScoped}
                />

                <ReportToolbar
                    isProcessing={isProcessing}
                    activeFilterCount={activeChips.length}
                    filtersOpen={filtersOpen}
                    onToggleFilters={() => setFiltersOpen((open) => !open)}
                    rangeLabel={rangeLabel}
                    exportTotal={assets.total}
                    onExport={exportFile}
                    onPrint={printReport}
                >
                    <AssetReportColumnPicker
                        columns={columns}
                        onChange={setColumns}
                    />
                </ReportToolbar>

                {activeChips.length > 0 && (
                    <div
                        role="group"
                        aria-label="Filter aktif"
                        className="flex flex-wrap items-center gap-1.5"
                    >
                        {activeChips.map((chip) => (
                            <button
                                key={chip.key}
                                type="button"
                                onClick={() => removeFilter(chip.key)}
                                className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-surface-sunken px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                            >
                                {chip.label}
                                <X className="size-3" aria-hidden />
                                <span className="sr-only">
                                    — hapus filter {chip.label}
                                </span>
                            </button>
                        ))}
                        {activeChips.length > 1 && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex h-7 items-center rounded-sm px-2 text-xs font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                Bersihkan semua
                            </button>
                        )}
                    </div>
                )}

                <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                    <CollapsibleContent id="report-filter-panel">
                        <AssetReportFilterPanel
                            filterState={filterState}
                            onChange={(key, value) =>
                                setFilterState((state) => ({
                                    ...state,
                                    [key]: value,
                                }))
                            }
                            onApply={applyFilters}
                            onReset={resetFilters}
                            isProcessing={isProcessing}
                            activeCount={activeChips.length}
                            isDirty={isDirty}
                            errors={filterErrors}
                            items={items}
                            locations={locations}
                            departments={departments}
                            employees={employees}
                        />
                    </CollapsibleContent>
                </Collapsible>

                <div
                    className="overflow-hidden rounded-lg border border-border bg-card"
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
                    <ResourcePagination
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

            <AssetDetailSheet
                asset={detailAsset}
                open={detailOpen}
                onOpenChange={setDetailOpen}
            />
        </>
    );
}

AssetsReport.layout = (props: {
    tenant?: { code?: string | number | null };
}) => ({
    breadcrumbs: [
        {
            title: 'Laporan Daftar Aset',
            href: assetReportIndex({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
