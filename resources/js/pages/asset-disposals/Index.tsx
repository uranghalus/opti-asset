import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArchiveX,
    Check,
    CheckCircle2,
    ChevronRight,
    Clock3,
    Eye,
    Inbox,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
    XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useCan } from '@/hooks/use-can';
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    approve as approveRoute,
    bulk as bulkRoute,
    create as createRoute,
    destroy as destroyRoute,
    edit as editRoute,
    index as indexRoute,
    reject as rejectRoute,
    show as showRoute,
} from '@/routes/tenant/disposals';
import {
    assetDisplayName,
    assetSecondary,
    DisposalStatusBadge,
    formatDate,
    formatNumber,
    IconActionButton,
    InfoHint,
} from './components/disposal-shared';
import type {
    Disposal,
    DisposalFilters,
    DisposalStats,
    PaginatedData,
    TenantProp,
} from './components/disposal-shared';

type PageProps = {
    disposals: PaginatedData<Disposal>;
    stats: DisposalStats;
    filters: DisposalFilters;
    tenant?: TenantProp;
};

type ConfirmState = {
    type: 'approve' | 'reject' | 'delete';
    disposal: Disposal;
} | null;

export default function DisposalsIndex() {
    const { disposals, stats, filters, tenant } = usePage()
        .props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';
    const { can } = useCan();
    const canCreate = can('asset.disposal.create');
    const canEdit = can('asset.disposal.edit');
    const canDelete = can('asset.disposal.delete');
    const canView = can('asset.disposal.view');

    const [search, setSearch] = useState(filters.search ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');
    const [prevFilters, setPrevFilters] = useState(filters);
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [confirm, setConfirm] = useState<ConfirmState>(null);
    const [actionProcessing, setActionProcessing] = useState(false);
    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    if (
        filters.search !== prevFilters.search ||
        filters.status !== prevFilters.status
    ) {
        setPrevFilters(filters);
        setSearch(filters.search ?? '');
        setStatusFilter(filters.status ?? '');
    }

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const reload = (
        overrides: { search?: string; status?: string } = {},
    ): void => {
        const nextSearch = overrides.search ?? search;
        const nextStatus = overrides.status ?? statusFilter;
        const params: Record<string, string> = {};

        if (nextSearch.trim()) {
            params.search = nextSearch.trim();
        }

        if (nextStatus) {
            params.status = nextStatus;
        }

        router.get(indexRoute.url({ tenant: tenantCode }), params, {
            preserveState: true,
            replace: true,
            only: ['disposals', 'stats', 'filters'],
        });
    };

    const handleSearchChange = (value: string): void => {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            reload({ search: value });
        }, 350);
    };

    const handleStatusChange = (value: string): void => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setStatusFilter(value);
        reload({ status: value });
    };

    const clearFilters = (): void => {
        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
            searchTimer.current = null;
        }

        setSearch('');
        setStatusFilter('');
        reload({ search: '', status: '' });
        searchInputRef.current?.focus();
    };

    const goToPage = (url: string | null): void => {
        if (url) {
            router.get(
                url,
                {},
                { preserveState: true, replace: true, only: ['disposals'] },
            );
        }
    };

    const pendingOnPage = disposals.data.filter(
        (disposal) => disposal.status === 'pending',
    );
    const selectedPendingIds = pendingOnPage
        .filter((disposal) => selected.has(disposal.id))
        .map((disposal) => disposal.id);
    const allPendingSelected =
        pendingOnPage.length > 0 &&
        selectedPendingIds.length === pendingOnPage.length;
    const somePendingSelected =
        selectedPendingIds.length > 0 && !allPendingSelected;

    const toggleSelected = (id: number): void => {
        setSelected((current) => {
            const next = new Set(current);

            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }

            return next;
        });
    };

    const toggleAllPending = (checked: boolean): void => {
        setSelected((current) => {
            const next = new Set(current);

            pendingOnPage.forEach((disposal) => {
                if (checked) {
                    next.add(disposal.id);
                } else {
                    next.delete(disposal.id);
                }
            });

            return next;
        });
    };

    const handleConfirmAction = (): void => {
        if (!confirm || actionProcessing) {
            return;
        }

        const { type, disposal } = confirm;
        const routeArgs = { tenant: tenantCode, disposal: disposal.id };

        setActionProcessing(true);

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                if (type === 'delete') {
                    setSelected((current) => {
                        const next = new Set(current);
                        next.delete(disposal.id);

                        return next;
                    });
                }
            },
            onFinish: () => {
                setActionProcessing(false);
                setConfirm(null);
            },
        };

        if (type === 'approve') {
            router.post(approveRoute.url(routeArgs), {}, options);
        } else if (type === 'reject') {
            router.post(rejectRoute.url(routeArgs), {}, options);
        } else {
            router.delete(destroyRoute.url(routeArgs), options);
        }
    };

    const handleBulkDelete = (): void => {
        if (selectedPendingIds.length === 0 || bulkProcessing) {
            return;
        }

        const ids = selectedPendingIds;

        setBulkProcessing(true);
        router.post(
            bulkRoute.url({ tenant: tenantCode }),
            { ids },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelected((current) => {
                        const next = new Set(current);
                        ids.forEach((id) => next.delete(id));

                        return next;
                    });
                },
                onFinish: () => {
                    setBulkProcessing(false);
                    setBulkOpen(false);
                },
            },
        );
    };

    const safeStats: DisposalStats = stats ?? {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
    };

    const summaryCards: {
        key: keyof DisposalStats;
        label: string;
        shortLabel: string;
        value: number;
        unit: string;
        icon: typeof ArchiveX;
        card: string;
        labelClass: string;
        iconClass: string;
        tip: string;
    }[] = [
        {
            key: 'total',
            label: 'Total Pengajuan',
            shortLabel: 'Total Pengajuan',
            value: safeStats.total,
            unit: 'Dokumen',
            icon: ArchiveX,
            card: 'border-fc-sky/15 bg-fc-sky-tint',
            labelClass: 'text-fc-sky-deep',
            iconClass: 'text-fc-sky',
            tip: 'Jumlah seluruh pengajuan penghapusan aset tenant ini, terlepas dari status persetujuan.',
        },
        {
            key: 'pending',
            label: 'Menunggu Manajemen',
            shortLabel: 'Menunggu',
            value: safeStats.pending,
            unit: 'Pengajuan',
            icon: Clock3,
            card: 'border-fc-amber/15 bg-fc-amber-tint',
            labelClass: 'text-fc-amber-deep',
            iconClass: 'text-fc-amber-deep',
            tip: 'Pengajuan berstatus Menunggu Persetujuan yang masih dapat disetujui, ditolak, diedit, atau dihapus. Status aset belum berubah.',
        },
        {
            key: 'approved',
            label: 'Disetujui (Disposed)',
            shortLabel: 'Disposed',
            value: safeStats.approved,
            unit: 'Aset',
            icon: CheckCircle2,
            card: 'border-fc-green/15 bg-fc-green-tint',
            labelClass: 'text-fc-green-ink',
            iconClass: 'text-fc-green',
            tip: 'Pengajuan disetujui; aset sudah ditandai Disposed dan terkunci dari mutasi serta transaksi aktif (FR-07.6).',
        },
        {
            key: 'rejected',
            label: 'Ditolak',
            shortLabel: 'Ditolak',
            value: safeStats.rejected,
            unit: 'Pengajuan',
            icon: XCircle,
            card: 'border-fc-red/15 bg-fc-red-tint',
            labelClass: 'text-fc-red-ink',
            iconClass: 'text-fc-red-ink',
            tip: 'Pengajuan ditolak dan tidak mengubah status aset. Aset dapat diajukan ulang untuk penghapusan.',
        },
    ];

    const statusTabs: { value: string; label: string; count: number }[] = [
        { value: '', label: 'Semua', count: safeStats.total },
        { value: 'pending', label: 'Menunggu', count: safeStats.pending },
        { value: 'approved', label: 'Disetujui', count: safeStats.approved },
        { value: 'rejected', label: 'Ditolak', count: safeStats.rejected },
    ];

    const hasFilter = Boolean(search.trim() || statusFilter);

    return (
        <>
            <Head title="Penghapusan Aset" />

            <div
                className={cn(
                    'relative flex min-h-[100dvh] flex-col bg-background text-foreground',
                    isProcessing && 'pointer-events-none opacity-60',
                )}
            >
                <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-4 md:p-6 lg:gap-5">
                    {isProcessing && (
                        <div className="absolute top-1/2 left-1/2 z-[200] -translate-x-1/2 -translate-y-1/2">
                            <div className="flex items-center gap-2 rounded-lg border border-fc-border bg-card px-4 py-2 text-[13px] font-semibold text-fc-ink shadow-overlay">
                                <Spinner className="size-4" />
                                Memuat data...
                            </div>
                        </div>
                    )}

                    <header className="flex items-start justify-between gap-3 lg:items-start">
                        <div className="min-w-0">
                            <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                                <span className="lg:hidden">
                                    Penghapusan Aset
                                </span>
                                <span className="hidden lg:inline">
                                    Penghapusan Aset (Disposal)
                                </span>
                            </h1>
                            <p className="mt-0.5 text-[12px] leading-4 font-medium text-fc-ink-muted lg:text-[13px] lg:leading-[18px]">
                                <span className="lg:hidden">
                                    Disposal &amp; persetujuan Manajemen (FR-07)
                                </span>
                                <span className="hidden lg:inline">
                                    Pengajuan penghapusan aset dan persetujuan
                                    Manajemen (FR-07)
                                </span>
                            </p>
                        </div>

                        {canCreate && (
                            <Button
                                asChild
                                className="h-11 shrink-0 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover lg:h-[34px] dark:text-fc-canvas"
                            >
                                <Link
                                    href={createRoute.url({
                                        tenant: tenantCode,
                                    })}
                                >
                                    <Plus
                                        className="size-[18px]"
                                        aria-hidden="true"
                                    />
                                    <span className="lg:hidden">Ajukan</span>
                                    <span className="hidden lg:inline">
                                        Ajukan Penghapusan
                                    </span>
                                </Link>
                            </Button>
                        )}
                    </header>

                    <div className="grid grid-cols-2 gap-2 min-[1400px]:grid-cols-4 min-[1400px]:gap-4">
                        {summaryCards.map((card) => {
                            const Icon = card.icon;

                            return (
                                <article
                                    key={card.key}
                                    className={cn(
                                        'flex items-start justify-between gap-2 rounded-[10px] border p-3 shadow-fc sm:p-4 xl:p-3.5',
                                        card.card,
                                    )}
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-0.5">
                                            <p
                                                className={cn(
                                                    'text-[12px] leading-4 font-medium tracking-[0.1px]',
                                                    card.labelClass,
                                                )}
                                            >
                                                <span className="lg:hidden">
                                                    {card.shortLabel}
                                                </span>
                                                <span className="hidden lg:inline">
                                                    {card.label}
                                                </span>
                                            </p>
                                            <InfoHint
                                                label={`Info ${card.label}`}
                                                className="-my-1"
                                            >
                                                {card.tip}
                                            </InfoHint>
                                        </div>
                                        <p className="mt-1 flex flex-wrap items-baseline gap-1.5">
                                            <span className="font-jakarta text-[26px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink tabular-nums lg:text-[28px] xl:text-[22px]">
                                                {formatNumber(card.value)}
                                            </span>
                                            <span
                                                className={cn(
                                                    'text-[12px] leading-[14px] font-medium',
                                                    card.labelClass,
                                                )}
                                            >
                                                {card.unit}
                                            </span>
                                        </p>
                                    </div>
                                    <span className="hidden size-9 shrink-0 items-center justify-center rounded-lg bg-card sm:flex">
                                        <Icon
                                            className={cn(
                                                'size-[18px]',
                                                card.iconClass,
                                            )}
                                            aria-hidden="true"
                                        />
                                    </span>
                                </article>
                            );
                        })}
                    </div>

                    <section
                        aria-label="Daftar pengajuan penghapusan aset"
                        className="flex flex-col gap-3 lg:rounded-[10px] lg:border lg:border-fc-border lg:bg-fc-panel lg:p-6 lg:shadow-fc"
                    >
                        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between xl:flex-nowrap">
                            <div
                                role="group"
                                aria-label="Filter status pengajuan"
                                className="hidden w-[438px] max-w-full shrink-0 items-center gap-1 rounded-lg bg-fc-track p-1 lg:flex"
                            >
                                {statusTabs.map((tab) => {
                                    const active = statusFilter === tab.value;

                                    return (
                                        <button
                                            key={tab.value || 'all'}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() =>
                                                handleStatusChange(tab.value)
                                            }
                                            className={cn(
                                                'flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-[12px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                                                active
                                                    ? 'bg-card text-fc-ink shadow-fc'
                                                    : 'text-fc-ink-muted hover:text-fc-ink',
                                            )}
                                        >
                                            {tab.label}
                                            <span
                                                className={cn(
                                                    'rounded px-1 text-[11px] tabular-nums',
                                                    active
                                                        ? 'bg-fc-track text-fc-ink'
                                                        : 'text-fc-ink-muted',
                                                )}
                                            >
                                                {formatNumber(tab.count)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:flex-1 lg:justify-end xl:flex-none">
                                <div className="group relative min-w-0 flex-1 sm:max-w-[340px] lg:max-w-none lg:basis-[300px] xl:basis-[340px]">
                                    <Search
                                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fc-ink-muted"
                                        aria-hidden="true"
                                    />
                                    <input
                                        ref={searchInputRef}
                                        value={search}
                                        onChange={(event) =>
                                            handleSearchChange(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Cari aset, serial, alasan, pengaju..."
                                        aria-label="Cari pengajuan penghapusan"
                                        className="h-11 w-full rounded-[13px] border border-fc-border bg-card pr-11 pl-9 text-[13px] text-fc-ink transition-colors duration-150 outline-none placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30 lg:h-9 lg:pr-9"
                                    />
                                    {search ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearch('');
                                                reload({ search: '' });
                                            }}
                                            aria-label="Hapus pencarian"
                                            className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-fc-ink-muted transition-colors hover:bg-fc-track hover:text-fc-ink lg:right-2 lg:size-6"
                                        >
                                            <X
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                        </button>
                                    ) : null}
                                </div>

                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        handleStatusChange(event.target.value)
                                    }
                                    aria-label="Filter status pengajuan"
                                    className="h-11 w-full rounded-lg border border-fc-border bg-card px-3 text-[13px] font-medium text-fc-ink transition-colors duration-150 outline-none focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30 lg:hidden"
                                >
                                    {statusTabs.map((tab) => (
                                        <option
                                            key={tab.value || 'all'}
                                            value={tab.value}
                                        >
                                            {tab.value === ''
                                                ? `Semua Status (${formatNumber(tab.count)})`
                                                : `${tab.label} (${formatNumber(tab.count)})`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {disposals.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-fc-border bg-card px-4 py-16 text-center">
                                <span className="flex size-12 items-center justify-center rounded-xl bg-fc-primary-tint text-fc-primary">
                                    <Inbox
                                        className="size-6"
                                        strokeWidth={1.5}
                                        aria-hidden="true"
                                    />
                                </span>
                                <div>
                                    <p className="text-[15px] font-semibold text-fc-ink">
                                        {search.trim()
                                            ? 'Tidak ada hasil pencarian'
                                            : statusFilter
                                              ? 'Tidak ada pengajuan dengan status ini'
                                              : 'Belum ada pengajuan penghapusan'}
                                    </p>
                                    <p className="mt-1 max-w-md text-[13px] leading-[18px] text-fc-ink-muted">
                                        {search.trim()
                                            ? `Tidak ditemukan pengajuan untuk "${search.trim()}". Coba kata kunci lain.`
                                            : statusFilter
                                              ? 'Pilih status lain atau hapus filter untuk melihat seluruh pengajuan.'
                                              : 'Ajukan penghapusan aset pertama untuk mulai mencatat pengajuan write-off.'}
                                    </p>
                                </div>
                                {hasFilter ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={clearFilters}
                                        className="h-11 gap-1.5 rounded-lg border-fc-border px-4 text-[13px] font-semibold text-fc-ink lg:h-9"
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Hapus filter
                                    </Button>
                                ) : (
                                    canCreate && (
                                        <Button
                                            asChild
                                            className="h-11 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white hover:bg-fc-primary-hover lg:h-9 dark:text-fc-canvas"
                                        >
                                            <Link
                                                href={createRoute.url({
                                                    tenant: tenantCode,
                                                })}
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Ajukan Penghapusan
                                            </Link>
                                        </Button>
                                    )
                                )}
                            </div>
                        ) : (
                            <>
                                {canDelete && pendingOnPage.length > 0 && (
                                    <div className="flex flex-col gap-2 rounded-lg border border-fc-border bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                                        <label
                                            htmlFor="select-all-pending"
                                            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[12px] leading-[18px] font-medium text-fc-ink sm:min-h-9"
                                        >
                                            <Checkbox
                                                id="select-all-pending"
                                                checked={
                                                    allPendingSelected
                                                        ? true
                                                        : somePendingSelected
                                                          ? 'indeterminate'
                                                          : false
                                                }
                                                onCheckedChange={(checked) =>
                                                    toggleAllPending(
                                                        checked === true,
                                                    )
                                                }
                                                aria-label="Pilih semua pengajuan menunggu di halaman ini"
                                                className="size-[18px] border-fc-ink-muted/50 data-[state=checked]:border-fc-primary dark:border-fc-ink-muted"
                                            />
                                            <span>
                                                Pilih semua menunggu di halaman
                                                ini ({pendingOnPage.length})
                                            </span>
                                        </label>

                                        {selectedPendingIds.length > 0 && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setBulkOpen(true)
                                                }
                                                className="h-11 gap-1.5 rounded-lg border-fc-red/25 bg-fc-red-tint px-3 text-[12px] font-semibold text-fc-red-ink hover:bg-fc-red-tint/80 sm:w-auto lg:h-9"
                                            >
                                                <Trash2
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Hapus{' '}
                                                {selectedPendingIds.length}
                                            </Button>
                                        )}
                                    </div>
                                )}

                                {/* Tabel desktop (acuan frame FigCraft `21018`). */}
                                <div className="hidden overflow-x-auto rounded-lg border border-fc-border bg-card xl:block">
                                    <Table className="min-w-[900px] table-fixed">
                                        <colgroup>
                                            <col className="w-10" />
                                            <col className="w-[146px]" />
                                            <col className="w-[136px]" />
                                            <col className="w-[144px]" />
                                            <col className="w-[96px]" />
                                            <col className="w-[108px]" />
                                            <col className="w-[230px]" />
                                        </colgroup>
                                        <TableHeader>
                                            <TableRow className="border-fc-border-soft bg-fc-panel hover:bg-fc-panel">
                                                <TableHead className="h-[52px] px-2">
                                                    <span className="sr-only">
                                                        Pilih
                                                    </span>
                                                </TableHead>
                                                <TableHead className="h-[52px] px-3 text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] whitespace-normal text-fc-ink-muted uppercase">
                                                    Pengajuan &amp; Tanggal
                                                </TableHead>
                                                <TableHead className="h-[52px] px-3 text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] text-fc-ink-muted uppercase">
                                                    Unit Aset
                                                </TableHead>
                                                <TableHead className="h-[52px] px-3 text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] text-fc-ink-muted uppercase">
                                                    Alasan
                                                </TableHead>
                                                <TableHead className="h-[52px] px-3 text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] whitespace-normal text-fc-ink-muted uppercase">
                                                    Diajukan Oleh
                                                </TableHead>
                                                <TableHead className="h-[52px] px-3 text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] text-fc-ink-muted uppercase">
                                                    Status
                                                </TableHead>
                                                <TableHead className="h-[52px] px-2 text-right text-[10.5px] leading-[14px] font-semibold tracking-[0.2px] text-fc-ink-muted uppercase">
                                                    Aksi
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {disposals.data.map((disposal) => {
                                                const isPending =
                                                    disposal.status ===
                                                    'pending';
                                                const selectable =
                                                    isPending && canDelete;

                                                return (
                                                    <TableRow
                                                        key={disposal.id}
                                                        className="border-fc-border-soft hover:bg-fc-panel/70"
                                                    >
                                                        <TableCell className="px-2 py-3 align-middle">
                                                            {selectable ? (
                                                                <label
                                                                    htmlFor={`select-disposal-${disposal.id}`}
                                                                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg"
                                                                >
                                                                    <Checkbox
                                                                        id={`select-disposal-${disposal.id}`}
                                                                        checked={selected.has(
                                                                            disposal.id,
                                                                        )}
                                                                        onCheckedChange={() =>
                                                                            toggleSelected(
                                                                                disposal.id,
                                                                            )
                                                                        }
                                                                        aria-label={`Pilih pengajuan #${disposal.id}`}
                                                                        className="size-[18px] border-fc-ink-muted/50 data-[state=checked]:border-fc-primary dark:border-fc-ink-muted"
                                                                    />
                                                                </label>
                                                            ) : (
                                                                <span className="sr-only">
                                                                    Tidak dapat
                                                                    dipilih
                                                                </span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="px-3 py-3 align-middle whitespace-normal">
                                                            <p className="text-[13px] leading-[18px] font-semibold text-fc-indigo-ink tabular-nums">
                                                                #{disposal.id}
                                                            </p>
                                                            <p className="text-[11px] leading-[15px] font-semibold tracking-[0.2px] text-fc-ink-muted">
                                                                Diajukan{' '}
                                                                {formatDate(
                                                                    disposal.created_at,
                                                                )}
                                                            </p>
                                                            {disposal.disposal_date && (
                                                                <p className="text-[11px] leading-[15px] text-fc-ink-muted">
                                                                    Hapus{' '}
                                                                    {formatDate(
                                                                        disposal.disposal_date,
                                                                    )}
                                                                </p>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="px-3 py-3 align-middle whitespace-normal">
                                                            <p
                                                                className="truncate text-[13px] leading-[18px] font-semibold text-fc-ink"
                                                                title={
                                                                    disposal
                                                                        .asset
                                                                        ?.kode_asset ??
                                                                    undefined
                                                                }
                                                            >
                                                                {disposal.asset
                                                                    ?.kode_asset ??
                                                                    '—'}
                                                            </p>
                                                            <p
                                                                className="truncate text-[12px] leading-[16px] text-fc-ink-muted"
                                                                title={assetDisplayName(
                                                                    disposal.asset,
                                                                )}
                                                            >
                                                                {assetDisplayName(
                                                                    disposal.asset,
                                                                )}
                                                                {disposal.asset
                                                                    ?.serial_number
                                                                    ? ` · SN ${disposal.asset.serial_number}`
                                                                    : ''}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-3 py-3 align-middle whitespace-normal">
                                                            <p
                                                                className={cn(
                                                                    'line-clamp-2 text-[13px] leading-[18px]',
                                                                    disposal.reason
                                                                        ? 'text-fc-ink'
                                                                        : 'text-fc-ink-muted',
                                                                )}
                                                                title={
                                                                    disposal.reason ??
                                                                    undefined
                                                                }
                                                            >
                                                                {disposal.reason?.trim() ||
                                                                    'Tanpa alasan.'}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-3 py-3 align-middle whitespace-normal">
                                                            <p
                                                                className="truncate text-[12px] leading-[18px] text-fc-ink-muted"
                                                                title={
                                                                    disposal
                                                                        .disposedBy
                                                                        ?.name ??
                                                                    undefined
                                                                }
                                                            >
                                                                {disposal
                                                                    .disposedBy
                                                                    ?.name ??
                                                                    '—'}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-3 py-3 align-middle whitespace-normal">
                                                            <DisposalStatusBadge
                                                                status={
                                                                    disposal.status
                                                                }
                                                            />
                                                        </TableCell>
                                                        <TableCell className="px-1.5 py-3 text-right align-middle whitespace-normal">
                                                            <div className="flex items-center justify-end gap-0.5">
                                                                {canView && (
                                                                    <Link
                                                                        href={showRoute.url(
                                                                            {
                                                                                tenant: tenantCode,
                                                                                disposal:
                                                                                    disposal.id,
                                                                            },
                                                                        )}
                                                                        aria-label={`Lihat detail pengajuan #${disposal.id}`}
                                                                        className="inline-flex h-9 items-center gap-0.5 rounded-md bg-fc-primary-tint px-2 text-[12px] font-semibold whitespace-nowrap text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                                    >
                                                                        Detail
                                                                        <ChevronRight
                                                                            className="size-3.5"
                                                                            aria-hidden="true"
                                                                        />
                                                                    </Link>
                                                                )}
                                                                {isPending &&
                                                                    canEdit && (
                                                                        <>
                                                                            <IconActionButton
                                                                                label="Setujui pengajuan"
                                                                                hint="Aset akan ditandai Disposed dan dikunci dari mutasi serta transaksi aktif (FR-07.6)."
                                                                                icon={
                                                                                    Check
                                                                                }
                                                                                tone="approve"
                                                                                onClick={() =>
                                                                                    setConfirm(
                                                                                        {
                                                                                            type: 'approve',
                                                                                            disposal,
                                                                                        },
                                                                                    )
                                                                                }
                                                                            />
                                                                            <IconActionButton
                                                                                label="Tolak pengajuan"
                                                                                hint="Aset tetap pada status saat ini dan dapat diajukan ulang."
                                                                                icon={
                                                                                    X
                                                                                }
                                                                                tone="warn"
                                                                                onClick={() =>
                                                                                    setConfirm(
                                                                                        {
                                                                                            type: 'reject',
                                                                                            disposal,
                                                                                        },
                                                                                    )
                                                                                }
                                                                            />
                                                                            <IconActionButton
                                                                                label="Edit pengajuan"
                                                                                hint="Ubah aset, alasan, atau tanggal penghapusan."
                                                                                icon={
                                                                                    Pencil
                                                                                }
                                                                                tone="primary"
                                                                                href={editRoute.url(
                                                                                    {
                                                                                        tenant: tenantCode,
                                                                                        disposal:
                                                                                            disposal.id,
                                                                                    },
                                                                                )}
                                                                            />
                                                                        </>
                                                                    )}
                                                                {isPending &&
                                                                    canDelete && (
                                                                        <IconActionButton
                                                                            label="Hapus pengajuan"
                                                                            hint="Pengajuan menunggu dihapus permanen; aset tetap aktif."
                                                                            icon={
                                                                                Trash2
                                                                            }
                                                                            tone="danger"
                                                                            onClick={() =>
                                                                                setConfirm(
                                                                                    {
                                                                                        type: 'delete',
                                                                                        disposal,
                                                                                    },
                                                                                )
                                                                            }
                                                                        />
                                                                    )}
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Kartu mobile (acuan frame FigCraft `21867`). */}
                                <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 xl:hidden">
                                    {disposals.data.map((disposal) => {
                                        const isPending =
                                            disposal.status === 'pending';
                                        const selectable =
                                            isPending && canDelete;

                                        return (
                                            <article
                                                key={disposal.id}
                                                className="flex flex-col gap-2.5 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-start gap-2">
                                                        {selectable && (
                                                            <label
                                                                htmlFor={`mobile-select-disposal-${disposal.id}`}
                                                                className="-m-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg"
                                                            >
                                                                <Checkbox
                                                                    id={`mobile-select-disposal-${disposal.id}`}
                                                                    checked={selected.has(
                                                                        disposal.id,
                                                                    )}
                                                                    onCheckedChange={() =>
                                                                        toggleSelected(
                                                                            disposal.id,
                                                                        )
                                                                    }
                                                                    aria-label={`Pilih pengajuan #${disposal.id}`}
                                                                    className="size-5 border-fc-ink-muted/50 data-[state=checked]:border-fc-primary dark:border-fc-ink-muted"
                                                                />
                                                            </label>
                                                        )}
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink tabular-nums">
                                                                #{disposal.id}
                                                                <span className="ml-1.5 text-fc-ink-muted">
                                                                    ·{' '}
                                                                    {formatDate(
                                                                        disposal.created_at,
                                                                    )}
                                                                </span>
                                                            </p>
                                                            <h2 className="mt-1 truncate text-[14px] leading-[18px] font-semibold text-fc-ink">
                                                                {assetDisplayName(
                                                                    disposal.asset,
                                                                )}
                                                            </h2>
                                                            <p className="mt-0.5 truncate font-mono text-[12px] leading-[16px] text-fc-ink-muted">
                                                                {assetSecondary(
                                                                    disposal.asset,
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <DisposalStatusBadge
                                                        status={disposal.status}
                                                        className="shrink-0"
                                                    />
                                                </div>

                                                <p
                                                    className={cn(
                                                        'line-clamp-2 rounded-md border border-fc-border-soft bg-card px-2.5 py-2 text-[12px] leading-[18px]',
                                                        disposal.reason
                                                            ? 'text-fc-ink'
                                                            : 'text-fc-ink-muted',
                                                    )}
                                                >
                                                    {disposal.reason?.trim() ||
                                                        'Tanpa alasan.'}
                                                </p>

                                                <div className="flex flex-col gap-2 border-t border-fc-border-soft pt-2.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="min-w-0 truncate text-[11px] leading-[16px] text-fc-ink-muted">
                                                            Oleh{' '}
                                                            {disposal.disposedBy
                                                                ?.name ?? '—'}
                                                            {disposal.disposal_date
                                                                ? ` · Hapus ${formatDate(disposal.disposal_date)}`
                                                                : ''}
                                                        </p>
                                                        {canView && (
                                                            <Link
                                                                href={showRoute.url(
                                                                    {
                                                                        tenant: tenantCode,
                                                                        disposal:
                                                                            disposal.id,
                                                                    },
                                                                )}
                                                                aria-label={`Lihat detail pengajuan #${disposal.id}`}
                                                                className="inline-flex h-11 shrink-0 items-center gap-1 rounded-md bg-fc-primary-tint px-3 text-[12px] font-semibold whitespace-nowrap text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                            >
                                                                <Eye
                                                                    className="size-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                                Lihat Detail
                                                            </Link>
                                                        )}
                                                    </div>

                                                    {isPending &&
                                                        (canEdit ||
                                                            canDelete) && (
                                                            <div className="grid grid-cols-2 gap-2">
                                                                {canEdit && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setConfirm(
                                                                                    {
                                                                                        type: 'approve',
                                                                                        disposal,
                                                                                    },
                                                                                )
                                                                            }
                                                                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-fc-green/25 bg-fc-green-tint px-3 text-[12px] font-semibold text-fc-green-ink transition-colors hover:bg-fc-green-tint/80 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                                        >
                                                                            <Check
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            Setujui
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                setConfirm(
                                                                                    {
                                                                                        type: 'reject',
                                                                                        disposal,
                                                                                    },
                                                                                )
                                                                            }
                                                                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-fc-amber/25 bg-fc-amber-tint px-3 text-[12px] font-semibold text-fc-amber-deep transition-colors hover:bg-fc-amber-tint/80 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                                        >
                                                                            <X
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            Tolak
                                                                        </button>
                                                                        <Link
                                                                            href={editRoute.url(
                                                                                {
                                                                                    tenant: tenantCode,
                                                                                    disposal:
                                                                                        disposal.id,
                                                                                },
                                                                            )}
                                                                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-fc-primary/20 bg-fc-primary-tint px-3 text-[12px] font-semibold text-fc-indigo-ink transition-colors hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                                        >
                                                                            <Pencil
                                                                                className="size-4"
                                                                                aria-hidden="true"
                                                                            />
                                                                            Edit
                                                                        </Link>
                                                                    </>
                                                                )}
                                                                {canDelete && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setConfirm(
                                                                                {
                                                                                    type: 'delete',
                                                                                    disposal,
                                                                                },
                                                                            )
                                                                        }
                                                                        className={cn(
                                                                            'inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-fc-red/25 bg-fc-red-tint px-3 text-[12px] font-semibold text-fc-red-ink transition-colors hover:bg-fc-red-tint/80 focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                                                                            !canEdit &&
                                                                                'col-span-2',
                                                                        )}
                                                                    >
                                                                        <Trash2
                                                                            className="size-4"
                                                                            aria-hidden="true"
                                                                        />
                                                                        Hapus
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {disposals.data.length > 0 && (
                            <PaginationFooter
                                disposals={disposals}
                                onPage={goToPage}
                            />
                        )}
                    </section>
                </div>
            </div>

            <Dialog
                open={confirm !== null}
                onOpenChange={(open) => {
                    if (!open && !actionProcessing) {
                        setConfirm(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    {confirm && (
                        <>
                            <DialogHeader>
                                <DialogTitle>
                                    {confirm.type === 'approve'
                                        ? 'Setujui pengajuan penghapusan?'
                                        : confirm.type === 'reject'
                                          ? 'Tolak pengajuan penghapusan?'
                                          : 'Hapus pengajuan penghapusan?'}
                                </DialogTitle>
                                <DialogDescription>
                                    {confirm.type === 'approve' &&
                                        `Aset ${assetDisplayName(confirm.disposal.asset)} (${confirm.disposal.asset?.kode_asset ?? '—'}) akan ditandai Disposed dan terkunci dari mutasi serta transaksi aktif (FR-07.6). Tindakan ini tidak dapat dibatalkan.`}
                                    {confirm.type === 'reject' &&
                                        `Pengajuan #${confirm.disposal.id} akan ditolak. Aset tetap pada status saat ini dan dapat diajukan ulang untuk penghapusan.`}
                                    {confirm.type === 'delete' &&
                                        `Pengajuan #${confirm.disposal.id} akan dihapus permanen. Aset terkait tetap aktif dan dapat diajukan kembali.`}
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setConfirm(null)}
                                    disabled={actionProcessing}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    variant={
                                        confirm.type === 'delete'
                                            ? 'destructive'
                                            : 'default'
                                    }
                                    onClick={handleConfirmAction}
                                    disabled={actionProcessing}
                                    className={cn(
                                        'gap-2',
                                        confirm.type === 'approve' &&
                                            'bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas',
                                        confirm.type === 'reject' &&
                                            'border border-fc-amber/25 bg-fc-amber-tint text-fc-amber-deep shadow-none hover:bg-fc-amber-tint/80',
                                    )}
                                >
                                    {actionProcessing && (
                                        <Spinner className="size-4" />
                                    )}
                                    {confirm.type === 'approve'
                                        ? 'Setujui & Disposed'
                                        : confirm.type === 'reject'
                                          ? 'Tolak Pengajuan'
                                          : 'Hapus Pengajuan'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog
                open={bulkOpen}
                onOpenChange={(open) => {
                    if (!open && !bulkProcessing) {
                        setBulkOpen(false);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Hapus {selectedPendingIds.length} pengajuan
                            terpilih?
                        </DialogTitle>
                        <DialogDescription>
                            {selectedPendingIds.length} pengajuan berstatus
                            menunggu akan dihapus permanen. Aset terkait tetap
                            aktif dan dapat diajukan kembali.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setBulkOpen(false)}
                            disabled={bulkProcessing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleBulkDelete}
                            disabled={bulkProcessing}
                            className="gap-2"
                        >
                            {bulkProcessing && <Spinner className="size-4" />}
                            Hapus {selectedPendingIds.length}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function PaginationFooter({
    disposals,
    onPage,
}: {
    disposals: PaginatedData<Disposal>;
    onPage: (url: string | null) => void;
}) {
    const pages = pageWindow(disposals.current_page, disposals.last_page);

    return (
        <div className="flex flex-col gap-3 rounded-lg border border-fc-border bg-card px-3 py-2.5 md:flex-row md:items-center md:justify-between">
            <span className="text-[12px] leading-[18px] text-fc-ink-muted tabular-nums">
                {disposals.from && disposals.to
                    ? `Menampilkan ${formatNumber(disposals.from)}–${formatNumber(
                          disposals.to,
                      )} dari ${formatNumber(disposals.total)} pengajuan`
                    : `Belum ada pengajuan untuk filter ini (total ${formatNumber(
                          disposals.total,
                      )})`}
            </span>

            {disposals.last_page > 1 && (
                <nav
                    aria-label="Navigasi halaman pengajuan penghapusan"
                    className="flex items-center gap-1"
                >
                    <PageButton
                        disabled={disposals.current_page <= 1}
                        onClick={() => onPage(disposals.links[0]?.url)}
                        label="Sebelumnya"
                    />
                    {pages.map((page) =>
                        page === 'gap' ? (
                            <span
                                key="gap"
                                className="px-1 text-[12px] text-fc-ink-muted"
                            >
                                …
                            </span>
                        ) : (
                            <PageButton
                                key={page}
                                active={page === disposals.current_page}
                                onClick={() => {
                                    const link =
                                        disposals.links[page] ??
                                        disposals.links[
                                            disposals.links.length - 1
                                        ];
                                    onPage(link?.url ?? null);
                                }}
                                label={String(page)}
                            />
                        ),
                    )}
                    <PageButton
                        disabled={disposals.current_page >= disposals.last_page}
                        onClick={() =>
                            onPage(
                                disposals.links[disposals.links.length - 1]
                                    ?.url,
                            )
                        }
                        label="Berikutnya"
                    />
                </nav>
            )}
        </div>
    );
}

function PageButton({
    onClick,
    label,
    active = false,
    disabled = false,
}: {
    onClick: () => void;
    label: string;
    active?: boolean;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'inline-flex h-9 items-center rounded-md border px-2.5 text-[12px] font-medium transition-colors duration-150 lg:h-7 lg:px-2',
                active
                    ? 'border-transparent bg-fc-primary text-white dark:text-fc-canvas'
                    : 'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                disabled && 'cursor-not-allowed opacity-40',
            )}
        >
            {label}
        </button>
    );
}

function pageWindow(current: number, last: number): Array<number | 'gap'> {
    if (last <= 5) {
        return Array.from({ length: last }, (_, i) => i + 1);
    }

    const slots: Array<number | 'gap'> = [1];

    if (current > 3) {
        slots.push('gap');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);

    for (let page = start; page <= end; page++) {
        slots.push(page);
    }

    if (current < last - 2) {
        slots.push('gap');
    }

    slots.push(last);

    return slots;
}

DisposalsIndex.layout = (props: { tenant?: TenantProp }) => ({
    breadcrumbs: [
        {
            title: 'Penghapusan Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
    ],
});
