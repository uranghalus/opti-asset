import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeftRight,
    ArrowRight,
    Building2,
    Clock3,
    Inbox,
    Network,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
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
import { useIsProcessing } from '@/hooks/use-is-processing';
import { cn } from '@/lib/utils';
import {
    create as createRoute,
    index as indexRoute,
} from '@/routes/tenant/asset-transfers';

type Asset = {
    id: string;
    kode_asset: string | null;
    serial_number: string | null;
    brand: string | null;
    model: string | null;
};

type Location = {
    id: string;
    name: string;
};

type Department = {
    id_department: string;
    nama_department: string;
};

type Employee = {
    id_employee: string;
    nama_employee: string;
};

type Transfer = {
    id: string;
    asset_id: string;
    from_location_id: string | null;
    to_location_id: string | null;
    from_department_id: string | null;
    to_department_id: string | null;
    from_user_id: string | null;
    to_user_id: string | null;
    quantity: number;
    status: string;
    notes: string | null;
    requested_by: string | null;
    approved_by: string | null;
    approved_at: string | null;
    created_at: string;
    updated_at: string;
    document_number: string;
    flow_type: 'department' | 'division';
    asset: Asset | null;
    fromLocation: Location | null;
    toLocation: Location | null;
    fromDepartment: Department | null;
    toDepartment: Department | null;
    fromEmployee: Employee | null;
    toEmployee: Employee | null;
    requester: { id: string; name: string } | null;
    approver: { id: string; name: string } | null;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

type Stats = {
    total: number;
    department: number;
    division: number;
    pending: number;
};

type Filters = {
    search: string;
    status: string;
    flow: string;
};

type PageProps = {
    transfers: PaginatedData<Transfer>;
    departments: Department[];
    stats: Stats;
    filters: Filters;
    tenant?: { code: string | number } | null;
};

type FlowKey = 'department' | 'division';

const STATUS_OPTIONS: { value: string; label: string }[] = [
    { value: '', label: 'Semua Status' },
    { value: 'pending', label: 'Menunggu' },
    { value: 'approved', label: 'Disetujui' },
    { value: 'rejected', label: 'Ditolak' },
];

const STATUS_META: Record<
    string,
    { label: string; full: string; className: string }
> = {
    pending: {
        label: 'Menunggu',
        full: 'Menunggu Persetujuan',
        className: 'bg-fc-amber-tint text-fc-amber-deep',
    },
    approved: {
        label: 'Disetujui',
        full: 'Disetujui',
        className: 'bg-fc-green-tint text-fc-green-ink',
    },
    rejected: {
        label: 'Ditolak',
        full: 'Ditolak',
        className: 'bg-fc-red-tint text-fc-red-ink',
    },
};

const FLOW_META: Record<
    FlowKey,
    { label: string; short: string; className: string }
> = {
    department: {
        label: 'Antar Departemen',
        short: 'Departemen',
        className: 'bg-fc-primary-tint text-fc-indigo-ink',
    },
    division: {
        label: 'Antar Unit Bisnis',
        short: 'Unit Bisnis',
        className: 'bg-fc-violet-tint text-fc-violet',
    },
};

function formatDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
}

function assetLabel(transfer: Transfer): string {
    const asset = transfer.asset;

    if (!asset) {
        return 'Tanpa nama aset';
    }

    const name = [asset.brand, asset.model].filter(Boolean).join(' ');

    return name || asset.kode_asset || asset.serial_number || 'Tanpa nama aset';
}

function transferTitle(transfer: Transfer): string {
    return transfer.notes?.trim() || assetLabel(transfer);
}

function originLabel(transfer: Transfer): string {
    return (
        transfer.fromLocation?.name ??
        transfer.fromDepartment?.nama_department ??
        '—'
    );
}

function destinationLabel(transfer: Transfer): string {
    return (
        transfer.toLocation?.name ??
        transfer.toDepartment?.nama_department ??
        '—'
    );
}

function picFrom(transfer: Transfer): string {
    return (
        transfer.fromEmployee?.nama_employee ?? transfer.requester?.name ?? '—'
    );
}

function picTo(transfer: Transfer): string {
    return transfer.toEmployee?.nama_employee ?? '—';
}

export default function AssetTransfersIndex() {
    const { transfers, stats, filters, tenant } = usePage()
        .props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';

    const [search, setSearch] = useState(filters.search ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');
    const [flowFilter, setFlowFilter] = useState(filters.flow ?? '');
    const [prevFilters, setPrevFilters] = useState(filters);
    const [detailOpen, setDetailOpen] = useState(false);
    const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(
        null,
    );
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const isProcessing = useIsProcessing();

    if (
        filters.search !== prevFilters.search ||
        filters.status !== prevFilters.status ||
        filters.flow !== prevFilters.flow
    ) {
        setPrevFilters(filters);
        setSearch(filters.search ?? '');
        setStatusFilter(filters.status ?? '');
        setFlowFilter(filters.flow ?? '');
    }

    useEffect(() => {
        return () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        };
    }, []);

    const reload = (overrides: Record<string, string> = {}) => {
        const currentSearch =
            overrides.search !== undefined ? overrides.search : search;
        const currentStatus =
            overrides.status !== undefined ? overrides.status : statusFilter;
        const currentFlow =
            overrides.flow !== undefined ? overrides.flow : flowFilter;

        const params: Record<string, string> = {};

        if (currentSearch.trim()) {
            params.search = currentSearch.trim();
        }

        if (currentStatus) {
            params.status = currentStatus;
        }

        if (currentFlow) {
            params.flow = currentFlow;
        }

        router.get(indexRoute.url({ tenant: tenantCode }), params, {
            preserveState: true,
            replace: true,
            only: ['transfers', 'departments', 'stats', 'filters'],
        });
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);

        if (searchTimer.current) {
            clearTimeout(searchTimer.current);
        }

        searchTimer.current = setTimeout(() => {
            reload(value.trim() ? { search: value.trim() } : { search: '' });
        }, 350);
    };

    const handleStatusChange = (value: string) => {
        setStatusFilter(value);
        reload({ status: value });
    };

    const handleFlowChange = (flow: string) => {
        setFlowFilter(flow);
        reload({ flow });
    };

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('');
        setFlowFilter('');
        reload({ search: '', status: '', flow: '' });
        searchInputRef.current?.focus();
    };

    const goToPage = (url: string | null) => {
        if (url) {
            router.get(url, {}, { preserveState: true, replace: true });
        }
    };

    const openDetail = (transfer: Transfer) => {
        setSelectedTransfer(transfer);
        setDetailOpen(true);
    };

    const safeStats: Stats = stats ?? {
        total: 0,
        department: 0,
        division: 0,
        pending: 0,
    };

    const summaryCards: {
        key: string;
        label: string;
        shortLabel?: string;
        value: number;
        unit: string;
        icon: typeof ArrowLeftRight;
        card: string;
        labelClass: string;
        iconClass: string;
    }[] = [
        {
            key: 'total',
            label: 'Total Mutasi',
            value: safeStats.total,
            unit: 'Dokumen',
            icon: ArrowLeftRight,
            card: 'border-fc-sky/15 bg-fc-sky-tint',
            labelClass: 'text-fc-sky-deep',
            iconClass: 'text-fc-sky',
        },
        {
            key: 'department',
            label: 'Antar Departemen',
            value: safeStats.department,
            unit: 'Dokumen',
            icon: Building2,
            card: 'border-fc-primary/15 bg-fc-primary-tint',
            labelClass: 'text-fc-indigo-ink',
            iconClass: 'text-fc-primary',
        },
        {
            key: 'division',
            label: 'Antar Unit Bisnis',
            value: safeStats.division,
            unit: 'Dokumen',
            icon: Network,
            card: 'border-fc-violet/15 bg-fc-violet-tint',
            labelClass: 'text-fc-violet',
            iconClass: 'text-fc-violet',
        },
        {
            key: 'pending',
            label: 'Menunggu Persetujuan',
            shortLabel: 'Menunggu',
            value: safeStats.pending,
            unit: 'Pengajuan',
            icon: Clock3,
            card: 'border-fc-amber/15 bg-fc-amber-tint',
            labelClass: 'text-fc-amber-deep',
            iconClass: 'text-fc-amber-deep',
        },
    ];

    const flowTabs: { value: string; label: string; count: number }[] = [
        { value: '', label: 'Semua Alur', count: safeStats.total },
        {
            value: 'department',
            label: 'Antar Departemen',
            count: safeStats.department,
        },
        {
            value: 'division',
            label: 'Antar Unit Bisnis',
            count: safeStats.division,
        },
    ];

    const hasFilter = Boolean(search.trim() || statusFilter || flowFilter);

    return (
        <>
            <Head title="Mutasi Aset" />

            <div
                className={cn(
                    'relative flex min-h-[100dvh] flex-col bg-background text-foreground',
                    isProcessing && 'pointer-events-none opacity-60',
                )}
            >
                <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 p-4 md:p-6">
                    {isProcessing && (
                        <div className="absolute top-1/2 left-1/2 z-[200] -translate-x-1/2 -translate-y-1/2">
                            <div className="flex items-center gap-2 rounded-lg border border-fc-border bg-card px-4 py-2 text-[13px] font-semibold text-fc-ink shadow-overlay">
                                <Spinner className="size-4" />
                                Memuat data...
                            </div>
                        </div>
                    )}

                    <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                            <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                                <span className="lg:hidden">Mutasi Aset</span>
                                <span className="hidden lg:inline">
                                    Mutasi &amp; Pemindahan Aset (FR-06)
                                </span>
                            </h1>
                            <p className="mt-0.5 text-[13px] leading-[18px] text-fc-ink-muted">
                                <span className="lg:hidden">
                                    Perpindahan departemen &amp; unit bisnis
                                    (FR-06)
                                </span>
                                <span className="hidden lg:inline">
                                    Daftar pengajuan mutasi antar departemen dan
                                    antar unit bisnis beserta status persetujuan
                                </span>
                            </p>
                        </div>

                        <Button
                            asChild
                            className="h-[34px] shrink-0 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover"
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
                                    Buat Mutasi
                                </span>
                            </Link>
                        </Button>
                    </header>

                    <div className="grid grid-cols-2 gap-2 xl:grid-cols-4 xl:gap-4">
                        {summaryCards.map((card) => {
                            const Icon = card.icon;

                            return (
                                <article
                                    key={card.key}
                                    className={cn(
                                        'flex items-start justify-between gap-2 rounded-[10px] border p-3 shadow-fc sm:p-4',
                                        card.card,
                                    )}
                                >
                                    <div className="min-w-0">
                                        <p
                                            className={cn(
                                                'text-[12px] leading-4 font-medium tracking-[0.1px]',
                                                card.labelClass,
                                            )}
                                        >
                                            {card.shortLabel ? (
                                                <>
                                                    <span className="lg:hidden">
                                                        {card.shortLabel}
                                                    </span>
                                                    <span className="hidden lg:inline">
                                                        {card.label}
                                                    </span>
                                                </>
                                            ) : (
                                                card.label
                                            )}
                                        </p>
                                        <p className="mt-1 flex flex-wrap items-baseline gap-1.5">
                                            <span className="font-jakarta text-[26px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink tabular-nums xl:text-[22px]">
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
                                    <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-card sm:flex">
                                        <Icon
                                            className={cn(
                                                'size-5',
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
                        aria-label="Daftar pengajuan mutasi"
                        className="flex flex-col gap-3 lg:rounded-[10px] lg:border lg:border-fc-border lg:bg-fc-panel lg:p-6 lg:shadow-fc"
                    >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div
                                role="tablist"
                                aria-label="Filter alur mutasi"
                                className="flex w-full items-center gap-1 rounded-lg bg-fc-track p-1 lg:w-[438px]"
                            >
                                {flowTabs.map((tab) => {
                                    const active = flowFilter === tab.value;

                                    return (
                                        <button
                                            key={tab.value || 'all'}
                                            type="button"
                                            role="tab"
                                            aria-selected={active}
                                            onClick={() =>
                                                handleFlowChange(tab.value)
                                            }
                                            className={cn(
                                                'flex h-6 flex-1 items-center justify-center rounded-md px-2 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:px-3 lg:text-[12px]',
                                                active
                                                    ? 'bg-card text-fc-ink shadow-fc'
                                                    : 'text-fc-ink-muted hover:text-fc-ink',
                                            )}
                                        >
                                            <span className="lg:hidden">
                                                {tab.value === ''
                                                    ? 'Semua'
                                                    : tab.value === 'department'
                                                      ? 'Departemen'
                                                      : 'Unit Bisnis'}{' '}
                                                ({formatNumber(tab.count)})
                                            </span>
                                            <span className="hidden lg:inline">
                                                {tab.label} (
                                                {formatNumber(tab.count)})
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                                <div className="group relative min-w-0 flex-1 lg:w-64">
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
                                        placeholder="Cari No. BA, unit, atau PIC..."
                                        aria-label="Cari mutasi"
                                        className="h-9 w-full rounded-[13px] border border-fc-border bg-card pr-9 pl-9 text-[13px] text-fc-ink transition-colors duration-150 outline-none placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30"
                                    />
                                    {search ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearch('');
                                                reload({ search: '' });
                                            }}
                                            aria-label="Hapus pencarian"
                                            className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-fc-ink-muted transition-colors hover:bg-fc-track hover:text-fc-ink"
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
                                    aria-label="Filter status mutasi"
                                    className="h-9 w-full rounded-lg border border-fc-border bg-card px-3 text-[12px] font-medium text-fc-ink transition-colors duration-150 outline-none focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30 lg:w-[162px]"
                                >
                                    {STATUS_OPTIONS.map((option) => (
                                        <option
                                            key={option.value || 'all'}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {transfers.data.length === 0 ? (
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
                                              ? 'Tidak ada mutasi dengan status ini'
                                              : flowFilter
                                                ? 'Tidak ada mutasi pada alur ini'
                                                : 'Belum ada permohonan mutasi'}
                                    </p>
                                    <p className="mt-1 max-w-md text-[13px] leading-[18px] text-fc-ink-muted">
                                        {search.trim()
                                            ? `Tidak ditemukan mutasi untuk "${search}". Coba kata kunci lain.`
                                            : 'Ajukan mutasi aset pertama untuk mulai melacak perpindahan aset.'}
                                    </p>
                                </div>
                                {hasFilter ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={clearFilters}
                                        className="h-9 gap-1.5 rounded-lg border-fc-border text-[13px] font-semibold text-fc-ink"
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Hapus filter
                                    </Button>
                                ) : (
                                    <Button
                                        asChild
                                        className="h-9 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white hover:bg-fc-primary-hover"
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
                                            Buat Mutasi
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* Desktop table (frame FigCraft `7153`). */}
                                <div className="hidden overflow-hidden rounded-lg border border-fc-border bg-card lg:block">
                                    <Table className="table-fixed">
                                        <colgroup>
                                            <col className="w-[15%]" />
                                            <col className="w-[16%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[19%]" />
                                            <col className="w-[11%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[15%]" />
                                        </colgroup>
                                        <TableHeader>
                                            <TableRow className="border-fc-border-soft bg-fc-panel hover:bg-fc-panel">
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    No. BA &amp; Tanggal
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Alur Mutasi
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Unit Aset
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Asal → Tujuan
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Serah Terima PIC
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Status
                                                </TableHead>
                                                <TableHead className="h-[52px] px-4 text-right text-[11px] font-semibold tracking-[0.1px] text-fc-ink-muted uppercase">
                                                    Aksi
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {transfers.data.map((transfer) => {
                                                const status = STATUS_META[
                                                    transfer.status
                                                ] ?? {
                                                    label: transfer.status,
                                                    full: transfer.status,
                                                    className:
                                                        'bg-fc-track text-fc-ink-muted',
                                                };
                                                const flow =
                                                    FLOW_META[
                                                        transfer.flow_type
                                                    ] ?? FLOW_META.division;

                                                return (
                                                    <TableRow
                                                        key={transfer.id}
                                                        className="border-fc-border-soft hover:bg-fc-panel/70"
                                                    >
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <p className="text-[13px] leading-[18px] font-semibold text-fc-indigo-ink">
                                                                {
                                                                    transfer.document_number
                                                                }
                                                            </p>
                                                            <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                                                {formatDate(
                                                                    transfer.created_at,
                                                                )}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded-md px-2 py-1 text-[12px] font-semibold',
                                                                    flow.className,
                                                                )}
                                                            >
                                                                {flow.label}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <p className="truncate text-[13px] leading-[18px] font-semibold text-fc-ink">
                                                                {transfer.asset
                                                                    ?.kode_asset ??
                                                                    transfer
                                                                        .asset
                                                                        ?.serial_number ??
                                                                    '—'}
                                                            </p>
                                                            <p className="truncate text-[12px] leading-[16px] text-fc-ink-muted">
                                                                {assetLabel(
                                                                    transfer,
                                                                )}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <p className="line-clamp-2 text-[13px] leading-[18px] text-fc-ink">
                                                                {originLabel(
                                                                    transfer,
                                                                )}{' '}
                                                                →{' '}
                                                                {destinationLabel(
                                                                    transfer,
                                                                )}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <p className="truncate text-[12px] leading-[18px] text-fc-ink-muted">
                                                                {picFrom(
                                                                    transfer,
                                                                )}{' '}
                                                                →{' '}
                                                                {picTo(
                                                                    transfer,
                                                                )}
                                                            </p>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 align-middle whitespace-normal">
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded-md px-2 py-1 text-[12px] font-semibold whitespace-nowrap',
                                                                    status.className,
                                                                )}
                                                            >
                                                                {status.label}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="px-4 py-4 text-right align-middle whitespace-normal">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openDetail(
                                                                        transfer,
                                                                    )
                                                                }
                                                                className="inline-flex h-7 items-center gap-1 rounded-md bg-fc-primary-tint px-2.5 text-[12px] font-semibold whitespace-nowrap text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                            >
                                                                Lihat Detail
                                                                <ArrowRight
                                                                    className="size-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                            </button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Mobile cards (frame FigCraft `11075`). */}
                                <div className="flex flex-col gap-2 lg:hidden">
                                    {transfers.data.map((transfer) => {
                                        const status = STATUS_META[
                                            transfer.status
                                        ] ?? {
                                            label: transfer.status,
                                            full: transfer.status,
                                            className:
                                                'bg-fc-track text-fc-ink-muted',
                                        };
                                        const flow =
                                            FLOW_META[transfer.flow_type] ??
                                            FLOW_META.division;

                                        return (
                                            <article
                                                key={transfer.id}
                                                className="flex flex-col gap-2 rounded-[10px] border border-fc-border bg-fc-panel p-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink">
                                                                {
                                                                    transfer.document_number
                                                                }
                                                            </span>
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded-md px-2 py-[3px] text-[11px] leading-[14px] font-semibold',
                                                                    flow.className,
                                                                )}
                                                            >
                                                                {flow.short}
                                                            </span>
                                                        </div>
                                                        <h2 className="mt-1 truncate text-[14px] leading-[18px] font-semibold text-fc-ink">
                                                            {transferTitle(
                                                                transfer,
                                                            )}
                                                        </h2>
                                                        <p className="mt-0.5 text-[12px] leading-[14px] text-fc-ink-muted">
                                                            {transfer.quantity}{' '}
                                                            Unit ·{' '}
                                                            {formatDate(
                                                                transfer.created_at,
                                                            )}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            'inline-flex shrink-0 items-center rounded-md px-2 py-[3px] text-[11px] leading-[14px] font-semibold',
                                                            status.className,
                                                        )}
                                                    >
                                                        {status.label}
                                                    </span>
                                                </div>

                                                <div className="flex flex-col gap-1 rounded-md border border-fc-border-soft bg-card px-2 py-1.5">
                                                    <p className="truncate text-[12px] leading-[14px] text-fc-ink">
                                                        {originLabel(transfer)}{' '}
                                                        →{' '}
                                                        {destinationLabel(
                                                            transfer,
                                                        )}
                                                    </p>
                                                    <p className="truncate text-[12px] leading-[14px] text-fc-ink-muted">
                                                        PIC: {picFrom(transfer)}{' '}
                                                        → {picTo(transfer)}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 border-t border-fc-border-soft pt-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openDetail(transfer)
                                                        }
                                                        className="inline-flex h-7 items-center gap-1 rounded-md bg-fc-sky-deep px-3 text-[12px] font-semibold text-white transition-colors duration-150 hover:bg-fc-sky-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                                    >
                                                        Lihat Detail
                                                    </button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {transfers.data.length > 0 && (
                            <PaginationFooter
                                transfers={transfers}
                                onPage={goToPage}
                            />
                        )}
                    </section>
                </div>
            </div>

            <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Detail Mutasi Aset</DialogTitle>
                        <DialogDescription>
                            {selectedTransfer
                                ? `${selectedTransfer.document_number} · ${
                                      STATUS_META[selectedTransfer.status]
                                          ?.full ?? selectedTransfer.status
                                  }`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedTransfer && (
                        <div className="grid grid-cols-2 gap-4">
                            <DetailField
                                label="No. BA"
                                value={selectedTransfer.document_number}
                            />
                            <DetailField
                                label="Alur Mutasi"
                                value={
                                    FLOW_META[selectedTransfer.flow_type]
                                        ?.label ?? '-'
                                }
                            />
                            <DetailField
                                label="Kode Aset"
                                value={
                                    selectedTransfer.asset?.kode_asset ?? '-'
                                }
                            />
                            <DetailField
                                label="Serial Number"
                                value={
                                    selectedTransfer.asset?.serial_number ?? '-'
                                }
                            />
                            <DetailField
                                label="Lokasi Asal"
                                value={
                                    selectedTransfer.fromLocation?.name ?? '-'
                                }
                            />
                            <DetailField
                                label="Lokasi Tujuan"
                                value={selectedTransfer.toLocation?.name ?? '-'}
                            />
                            <DetailField
                                label="PIC Asal"
                                value={picFrom(selectedTransfer)}
                            />
                            <DetailField
                                label="PIC Tujuan"
                                value={picTo(selectedTransfer)}
                            />
                            <DetailField
                                label="Diajukan Oleh"
                                value={selectedTransfer.requester?.name ?? '-'}
                            />
                            <DetailField
                                label="Tanggal Pengajuan"
                                value={formatDate(selectedTransfer.created_at)}
                            />
                            <DetailField
                                label="Kuantitas"
                                value={`${selectedTransfer.quantity} Unit`}
                            />
                            <DetailField
                                label="Status"
                                value={
                                    STATUS_META[selectedTransfer.status]
                                        ?.full ?? selectedTransfer.status
                                }
                            />
                            {selectedTransfer.notes && (
                                <div className="col-span-2">
                                    <p className="text-xs font-semibold text-fc-ink-muted uppercase">
                                        Catatan
                                    </p>
                                    <p className="mt-1 text-sm text-fc-ink">
                                        {selectedTransfer.notes}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDetailOpen(false)}
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function DetailField({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-xs font-semibold text-fc-ink-muted uppercase">
                {label}
            </p>
            <p className="mt-1 text-sm text-fc-ink">{value}</p>
        </div>
    );
}

function PaginationFooter({
    transfers,
    onPage,
}: {
    transfers: PaginatedData<Transfer>;
    onPage: (url: string | null) => void;
}) {
    const pages = pageWindow(transfers.current_page, transfers.last_page);

    return (
        <div className="flex flex-col gap-3 rounded-lg border border-fc-border bg-card px-3 py-2.5 md:flex-row md:items-center md:justify-between">
            <span className="text-[12px] leading-[18px] text-fc-ink-muted tabular-nums">
                {transfers.from && transfers.to
                    ? `Menampilkan ${formatNumber(transfers.from)}–${formatNumber(
                          transfers.to,
                      )} dari ${formatNumber(transfers.total)} mutasi`
                    : `Belum ada mutasi untuk filter ini (total ${formatNumber(
                          transfers.total,
                      )})`}
            </span>

            {transfers.last_page > 1 && (
                <nav
                    aria-label="Navigasi halaman mutasi"
                    className="flex items-center gap-1"
                >
                    <PageButton
                        disabled={transfers.current_page <= 1}
                        onClick={() => onPage(transfers.links[0]?.url)}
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
                                active={page === transfers.current_page}
                                onClick={() => {
                                    const link =
                                        transfers.links[page] ??
                                        transfers.links[
                                            transfers.links.length - 1
                                        ];
                                    onPage(link?.url ?? null);
                                }}
                                label={String(page)}
                            />
                        ),
                    )}
                    <PageButton
                        disabled={transfers.current_page >= transfers.last_page}
                        onClick={() =>
                            onPage(
                                transfers.links[transfers.links.length - 1]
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
                'inline-flex h-7 items-center rounded-md border px-2 text-[12px] font-medium transition-colors duration-150',
                active
                    ? 'border-transparent bg-fc-primary text-white'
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

AssetTransfersIndex.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Mutasi Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
    ],
});
