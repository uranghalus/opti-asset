import { Head, router, usePage } from '@inertiajs/react';
import { FileSpreadsheet, Inbox, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { usePageHeader } from '@/components/page-header-context';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    exportMethod as exportAuditLogs,
    index as indexRoute,
} from '@/routes/tenant/audit-logs';

import { AuditLogPagination } from './components/audit-log-pagination';
import {
    AuditLogDetailSheet,
    AuditLogMobileCards,
    AuditLogTable,
} from './components/audit-log-records';
import { AuditLogSummaryCards } from './components/audit-log-summary-cards';
import { auditRangeLabel } from './components/audit-log-tokens';
import type {
    ActivityLogEntry,
    AuditLogPageProps,
} from './components/audit-log-tokens';
import { AuditLogToolbar } from './components/audit-log-toolbar';

export default function AuditLogsIndex() {
    const page = usePage<
        AuditLogPageProps & {
            tenant?: {
                id?: string;
                code?: string | number;
                name?: string;
            } | null;
        }
    >();
    const { logs, filters, summary, types, tenant } = page.props;
    const tenantCode = tenant?.code ?? '';

    const isProcessing = useIsProcessing();

    const [search, setSearch] = useState(filters.search ?? '');
    const [actionFilter, setActionFilter] = useState(filters.action ?? '');
    const [typeFilter, setTypeFilter] = useState(filters.type ?? '');
    const [detailLog, setDetailLog] = useState<ActivityLogEntry | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const cancelPendingSearch = () => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }
    };

    const reload = (overrides: Partial<typeof filters> = {}) => {
        const next = {
            search: search.trim(),
            action: actionFilter,
            type: typeFilter,
            ...overrides,
        };
        const params: Record<string, string> = {};

        if (next.search) {
            params.search = next.search;
        }

        if (next.action) {
            params.action = next.action;
        }

        if (next.type) {
            params.type = next.type;
        }

        router.get(indexRoute({ tenant: tenantCode }).url, params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['logs', 'filters', 'summary'],
        });
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);
        cancelPendingSearch();
        searchTimer.current = setTimeout(() => {
            reload({ search: value });
        }, 350);
    };

    const handleSearchClear = () => {
        cancelPendingSearch();
        setSearch('');
        reload({ search: '' });
    };

    const handleActionChange = (value: string) => {
        cancelPendingSearch();
        setActionFilter(value);
        reload({ action: value });
    };

    const handleTypeChange = (value: string) => {
        cancelPendingSearch();
        setTypeFilter(value);
        reload({ type: value });
    };

    const resetFilters = () => {
        cancelPendingSearch();
        setSearch('');
        setActionFilter('');
        setTypeFilter('');
        reload({ search: '', action: '', type: '' });
    };

    const openDetail = (log: ActivityLogEntry) => {
        setDetailLog(log);
        setDetailOpen(true);
    };

    const exportLogs = useCallback(() => {
        const query: Record<string, string> = {};

        if (filters.search) {
            query.search = filters.search;
        }

        if (filters.action) {
            query.action = filters.action;
        }

        if (filters.type) {
            query.type = filters.type;
        }

        window.location.assign(
            exportAuditLogs({ tenant: tenantCode }, { query }).url,
        );
    }, [filters, tenantCode]);

    const headerMeta = useMemo(
        () => ({
            title: 'Audit Trail & Log Aktivitas',
            subtitle:
                'Penelusuran seluruh aktivitas tambah, ubah, dan hapus data beserta waktu & pelaku (FR-12)',
            action: {
                label: 'Ekspor Audit Log',
                tone: 'teal' as const,
                icon: <FileSpreadsheet className="size-4" aria-hidden="true" />,
                onClick: exportLogs,
            },
        }),
        [exportLogs],
    );
    usePageHeader(headerMeta);

    const hasActiveFilters = Boolean(
        search.trim() || actionFilter || typeFilter,
    );

    const goToPage = (url: string | null) => {
        if (!url) {
            return;
        }

        router.get(
            url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['logs'],
            },
        );
    };

    return (
        <>
            <Head title="Audit Trail & Log Aktivitas" />

            <div className="relative flex min-h-[100dvh] flex-1 flex-col bg-fc-canvas text-fc-ink">
                <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 md:gap-5 md:p-6">
                    {/* Judul halaman mobile/tablet (frame `26735`); lg+ lewat
                        header sticky desktop dengan CTA ekspor. */}
                    <div className="flex items-start justify-between gap-4 lg:hidden">
                        <div className="min-w-0">
                            <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink">
                                Audit Trail
                            </h1>
                            <p className="mt-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                                Log aktivitas tambah, ubah &amp; hapus (FR-12)
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={exportLogs}
                            disabled={isProcessing}
                            aria-label="Ekspor Audit Log (XLSX)"
                            title="Ekspor Audit Log (XLSX)"
                            className="group inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/45 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <span className="inline-flex h-6 items-center gap-1 rounded-lg bg-fc-teal-ink px-2 text-[11px] leading-[14px] font-semibold text-white transition-colors duration-150 group-hover:bg-fc-teal">
                                <FileSpreadsheet
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                XLS
                            </span>
                        </button>
                    </div>

                    <AuditLogSummaryCards summary={summary} />

                    <AuditLogToolbar
                        search={search}
                        actionFilter={actionFilter}
                        typeFilter={typeFilter}
                        types={types}
                        hasActiveFilters={hasActiveFilters}
                        isProcessing={isProcessing}
                        onSearchChange={handleSearchChange}
                        onSearchClear={handleSearchClear}
                        onActionChange={handleActionChange}
                        onTypeChange={handleTypeChange}
                        onReset={resetFilters}
                    />

                    <div
                        aria-busy={isProcessing}
                        className={cn(
                            'transition-opacity duration-200',
                            isProcessing && 'opacity-60',
                        )}
                    >
                        {logs.data.length === 0 ? (
                            <div className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                                <EmptyState
                                    variant="plain"
                                    icon={hasActiveFilters ? SearchX : Inbox}
                                    title={
                                        hasActiveFilters
                                            ? 'Tidak ada aktivitas cocok'
                                            : 'Belum ada aktivitas'
                                    }
                                    description={
                                        hasActiveFilters
                                            ? 'Coba ubah kata kunci atau lepas filter untuk memperluas hasil.'
                                            : 'Aktivitas tambah, ubah, dan hapus data akan tercatat otomatis di sini.'
                                    }
                                    action={
                                        hasActiveFilters ? (
                                            <button
                                                type="button"
                                                onClick={resetFilters}
                                                className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-fc-border bg-card px-3 text-xs leading-4 font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                            >
                                                <X
                                                    className="mr-2 size-4"
                                                    aria-hidden="true"
                                                />
                                                Reset semua filter
                                            </button>
                                        ) : undefined
                                    }
                                />
                            </div>
                        ) : (
                            <>
                                <AuditLogTable
                                    logs={logs.data}
                                    onShowDetail={openDetail}
                                />
                                <AuditLogMobileCards
                                    logs={logs.data}
                                    onShowDetail={openDetail}
                                />
                            </>
                        )}
                    </div>

                    {logs.last_page > 1 ? (
                        <AuditLogPagination
                            links={logs.links}
                            currentPage={logs.current_page}
                            lastPage={logs.last_page}
                            from={logs.from}
                            to={logs.to}
                            total={logs.total}
                            onPageChange={goToPage}
                        />
                    ) : logs.total > 0 ? (
                        <p className="text-xs font-medium text-fc-ink-muted tabular-nums">
                            {auditRangeLabel(logs.from, logs.to, logs.total)}
                        </p>
                    ) : null}
                </div>
            </div>

            <AuditLogDetailSheet
                log={detailLog}
                open={detailOpen}
                onOpenChange={setDetailOpen}
            />
        </>
    );
}

AuditLogsIndex.layout = (props: {
    tenant?: { code?: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Audit Trail',
            href: indexRoute({ tenant: props.tenant?.code ?? '' }).url,
        },
    ],
});
