import { Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeft,
    ArrowLeftRight,
    Barcode,
    Boxes,
    Building2,
    CalendarClock,
    Camera,
    ClipboardList,
    FileText,
    Hash,
    History,
    QrCode,
    Wrench,
    MapPin,
    Package,
    PackagePlus,
    Pencil,
    ShieldCheck,
    ShoppingBag,
    Tags,
    Trash2,
    UserRound,
    Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Barcode as AssetBarcode } from '@/components/assets/barcode';
import { BookValueHistory } from '@/components/assets/book-value-history';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { assetListUrl } from '@/lib/asset-return';
import { TipeBadge } from '@/lib/asset-status';
import { StatusBadge } from '@/lib/asset-status';
import { LEVEL_TINTS } from '@/lib/classification-levels';
import { cn } from '@/lib/utils';
import { create as transferCreateRoute } from '@/routes/tenant/asset-transfers';
import {
    destroy,
    edit as editRoute,
    index as indexRoute,
    labels as labelsRoute,
} from '@/routes/tenant/assets';
import type { ClassificationLevel } from '@/types/classification';

type Classification = {
    id: string;
    code: string | null;
    name: string;
};

type AssetDetail = {
    id: string;
    kode_asset: string | null;
    serial_number: string | null;
    brand: string | null;
    model: string | null;
    part_number: string | null;
    status: string;
    condition: string | null;
    purchase_date: string | null;
    purchase_price: string | null;
    in_come_date: string | null;
    broken_date: string | null;
    warranty_expire: string | null;
    garansi_exp: string | null;
    no_spb: string | null;
    document_number: string | null;
    pic: string[] | null;
    notes: string | null;
    vendor_name: string | null;
    photo_url: string[];
    document_url: string[];
    created_at: string;
    asset_type: string | null;
    acquisition_cost: string | null;
    useful_life_years: string | null;
    depreciation_method: string | null;
    accumulated_depreciation: string | null;
    type_override_reason: string | null;
    book_values?: {
        id: number;
        period_ends_at: string;
        book_value: string;
        accumulated_depreciation: string;
        notes?: string | null;
    }[];
    item: { id: string; name: string; code: string } | null;
    location: { id: string; name: string } | null;
    department: { id_department: string; nama_department: string } | null;
    asset_group: Classification | null;
    asset_category: Classification | null;
    asset_cluster: Classification | null;
    asset_sub_cluster: Classification | null;
    histories: HistoryEntry[];
};

type HistoryEntry = {
    id: string;
    field: string;
    old_value: string | null;
    new_value: string | null;
    changed_by_name: string | null;
    created_at: string;
};

type TransferEntry = {
    id: string;
    from_location: { id: string; name: string } | null;
    to_location: { id: string; name: string } | null;
    requester: { id: string; name: string } | null;
    status: string;
    quantity: number;
    notes: string | null;
    created_at: string;
};

type PageProps = {
    asset: AssetDetail;
    opname?: {
        status: string;
        session_title: string | null;
        verified_at: string | null;
    } | null;
    transfers?: TransferEntry[];
    tenant?: { code: string | number } | null;
};

const CONDITION_STYLES: Record<string, string> = {
    Baik: 'bg-status-act-bg text-status-act-text ring-status-act-border dark:ring-status-act-border/40',
    'Rusak Ringan':
        'bg-status-rpr-bg text-status-rpr-text ring-status-rpr-border dark:ring-status-rpr-border/40',
    'Rusak Berat':
        'bg-status-dsp-bg text-status-dsp-text ring-status-dsp-border dark:ring-status-dsp-border/40',
};

const CONDITION_FALLBACK =
    'bg-surface-sunken text-muted-foreground ring-border-strong dark:bg-muted dark:text-muted-foreground dark:ring-border';

const CHAIN_LEVELS: ClassificationLevel[] = [
    'group',
    'category',
    'cluster',
    'sub-cluster',
];

function formatDate(value: string | null): string {
    if (!value) {
        return '-';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

const FIELD_LABELS: Record<string, string> = {
    status: 'Status',
    condition: 'Kondisi',
    location_id: 'Lokasi',
    department_id: 'Department',
    pic: 'PIC',
    kode_asset: 'Kode Aset',
};

type HistoryCategory = 'created' | 'status' | 'placement' | 'other';

const HISTORY_CATEGORY: Record<string, HistoryCategory> = {
    created: 'created',
    status: 'status',
    location_id: 'placement',
    department_id: 'placement',
    assigned_user_id: 'placement',
    transfer: 'placement',
    condition: 'other',
    pic: 'other',
    kode_asset: 'other',
};

const HISTORY_ICON: Record<
    HistoryCategory,
    React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
    created: PackagePlus,
    status: Activity,
    placement: MapPin,
    other: Pencil,
};

const HISTORY_TINT: Record<HistoryCategory, { icon: string; dot: string }> = {
    /* Kategori riwayat bukan status aset - memakai warna netral/aksen
       chart (Â§3.2 chart ramp), bukan hue status (P1: warna status terkunci). */
    created: {
        icon: 'bg-surface-sunken text-muted-foreground ring-border dark:bg-muted dark:text-muted-foreground',
        dot: 'bg-muted-foreground dark:bg-muted-foreground',
    },
    status: {
        icon: 'bg-status-act-bg text-status-act-text ring-status-act-border dark:ring-status-act-border/40',
        dot: 'bg-status-act-text',
    },
    placement: {
        icon: 'bg-status-loan-bg text-status-loan-text ring-status-loan-border dark:ring-status-loan-border/40',
        dot: 'bg-status-loan-text',
    },
    other: {
        icon: 'bg-surface-sunken text-muted-foreground ring-border dark:bg-muted dark:text-muted-foreground',
        dot: 'bg-muted-foreground/50 dark:bg-muted-foreground/60',
    },
};

const HISTORY_FILTERS: { value: HistoryCategory | 'all'; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'created', label: 'Penambahan' },
    { value: 'status', label: 'Status' },
    { value: 'placement', label: 'Penempatan' },
    { value: 'other', label: 'Perubahan' },
];

function historyCategory(field: string): HistoryCategory {
    return HISTORY_CATEGORY[field] ?? 'other';
}

function historyLabel(field: string): string {
    if (field === 'created') {
        return 'Aset ditambahkan';
    }

    if (field === 'transfer') {
        return 'Mutasi aset';
    }

    return FIELD_LABELS[field] ?? field;
}

function formatHistoryTime(value: string): string {
    return new Date(value).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatHistoryDate(value: string): string {
    return new Date(value).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function formatPrice(value: string | null): string {
    if (value === null || value === '') {
        return '-';
    }

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value));
}

function assetTypeLabel(value: string | null): string {
    if (value === 'fixed_asset') {
        return 'Aktiva Tetap';
    }

    if (value === 'equipment') {
        return 'Peralatan';
    }

    return value ?? '-';
}

function formatShortDate(value: string | null): string {
    if (!value) {
        return '-';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function DetailItem({
    icon: Icon,
    label,
    value,
    mono = false,
}: {
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    label: string;
    value: string;
    mono?: boolean;
}) {
    return (
        <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white text-fc-primary">
                <Icon className="size-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
                <p className="text-xs font-semibold text-fc-ink-muted">
                    {label}
                </p>
                <p
                    className={cn(
                        'mt-0.5 truncate text-[13px] font-medium text-fc-ink',
                        mono && 'font-mono tabular-nums',
                    )}
                >
                    {value}
                </p>
            </div>
        </div>
    );
}

function Section({
    icon: Icon,
    title,
    description,
    children,
}: {
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    title: string;
    description?: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
            <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                    <Icon
                        className="size-4 text-fc-primary"
                        strokeWidth={1.75}
                    />
                </div>
                <div>
                    <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                        {title}
                    </h2>
                    {description ? (
                        <p className="mt-0.5 text-xs text-fc-ink-muted">
                            {description}
                        </p>
                    ) : null}
                </div>
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

export default function AssetShow() {
    const {
        asset,
        opname,
        transfers = [],
        tenant,
    } = usePage().props as unknown as PageProps;
    const tenantCode = tenant?.code as string | number;

    const [photoIndex, setPhotoIndex] = useState(0);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [historyFilter, setHistoryFilter] = useState<HistoryCategory | 'all'>(
        'all',
    );
    const [labelSize, setLabelSize] = useState<'50x30' | '70x40'>('50x30');
    const [transferFilter, setTransferFilter] = useState<
        'all' | 'loan' | 'mutasi'
    >('all');

    const historyGroups = useMemo(() => {
        const filtered = asset.histories.filter(
            (entry) =>
                historyFilter === 'all' ||
                historyCategory(entry.field) === historyFilter,
        );

        return filtered.reduce<{ date: string; entries: HistoryEntry[] }[]>(
            (groups, entry) => {
                const date = formatHistoryDate(entry.created_at);
                const last = groups[groups.length - 1];

                if (last && last.date === date) {
                    last.entries.push(entry);
                } else {
                    groups.push({ date, entries: [entry] });
                }

                return groups;
            },
            [],
        );
    }, [asset.histories, historyFilter]);

    const chain = [
        asset.asset_group,
        asset.asset_category,
        asset.asset_cluster,
        asset.asset_sub_cluster,
    ].filter(Boolean) as Classification[];

    const hasDocuments = (asset.document_url?.length ?? 0) > 0;
    const hasPhotos = (asset.photo_url?.length ?? 0) > 0;

    const transferList = transfers ?? [];
    const loanEvents = asset.histories.filter(
        (entry) =>
            entry.field === 'status' &&
            (entry.new_value === 'LOAN' || entry.old_value === 'LOAN'),
    );
    const serviceEntries = asset.histories.filter(
        (entry) =>
            entry.field === 'condition' ||
            (entry.field === 'status' &&
                (entry.new_value === 'RPR' || entry.old_value === 'RPR')),
    );
    const lastServiceEntry = serviceEntries[0] ?? null;

    type LifecycleLogEntry = {
        key: string;
        createdAt: string;
        activity: string;
        detail: string;
        movement: string;
        pic: string;
        statusLabel: string;
        statusClass: string;
        type: 'loan' | 'mutasi';
    };

    const lifecycleLog: LifecycleLogEntry[] = [
        ...transferList.map((transfer) => ({
            key: transfer.id,
            createdAt: transfer.created_at,
            activity: 'Mutasi Lokasi',
            detail: transfer.notes || `Qty ${transfer.quantity}`,
            movement: `${transfer.from_location?.name ?? '-'} → ${transfer.to_location?.name ?? '-'}`,
            pic: transfer.requester?.name ?? '-',
            statusLabel:
                transfer.status === 'approved'
                    ? 'Disetujui'
                    : transfer.status === 'rejected'
                      ? 'Ditolak'
                      : 'Menunggu',
            statusClass:
                transfer.status === 'approved'
                    ? 'bg-fc-green-tint text-fc-green-ink'
                    : transfer.status === 'rejected'
                      ? 'bg-fc-red-tint text-fc-red-deep'
                      : 'bg-fc-amber-tint text-fc-amber-deep',
            type: 'mutasi' as const,
        })),
        ...loanEvents.map((entry) => ({
            key: entry.id,
            createdAt: entry.created_at,
            activity:
                entry.new_value === 'LOAN'
                    ? 'Peminjaman Unit'
                    : 'Pengembalian Unit',
            detail: `${entry.old_value ?? '-'} → ${entry.new_value ?? '-'}`,
            movement: asset.location?.name ?? '-',
            pic: entry.changed_by_name ?? '-',
            statusLabel: entry.new_value === 'LOAN' ? 'Dipinjam' : 'Selesai',
            statusClass:
                entry.new_value === 'LOAN'
                    ? 'bg-fc-amber-tint text-fc-amber-deep'
                    : 'bg-fc-green-tint text-fc-green-ink',
            type: 'loan' as const,
        })),
    ].sort(
        (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const filteredLifecycleLog =
        transferFilter === 'all'
            ? lifecycleLog
            : lifecycleLog.filter((entry) => entry.type === transferFilter);

    const handleDelete = () => {
        setDeleting(true);

        router.delete(destroy({ tenant: tenantCode, asset: asset.id }).url, {
            onSuccess: () => {
                setDeleting(false);
                setDeleteOpen(false);
                toast.success('Aset berhasil dihapus.');
            },
            onError: () => {
                setDeleting(false);
                toast.error('Gagal menghapus aset.');
            },
        });
    };

    return (
        <div className="relative flex min-h-[100dvh] flex-col bg-fc-canvas p-4 text-fc-ink md:p-8">
            <div className="mx-auto w-full max-w-[1100px]">
                <Link
                    href={assetListUrl()}
                    className="group inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                    <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                    Kembali ke Daftar Aset
                </Link>

                <header className="mt-5 flex flex-col gap-5 rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                    <div className="flex min-w-0 items-center gap-4">
                        <div className="relative size-16 shrink-0">
                            {hasPhotos ? (
                                <img
                                    src={asset.photo_url[0]}
                                    alt="Foto aset"
                                    className="size-14 rounded-[10px] border border-fc-sky/30 object-cover sm:size-16"
                                />
                            ) : (
                                <div className="flex size-14 items-center justify-center rounded-[10px] border border-fc-sky/30 bg-fc-sky-tint text-fc-sky sm:size-16">
                                    <Boxes
                                        className="size-7"
                                        strokeWidth={1.5}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex h-6 items-center rounded-md bg-fc-primary-tint px-2 font-mono text-xs font-semibold text-fc-indigo-ink tabular-nums">
                                    {asset.kode_asset ?? '-'}
                                </span>
                                <StatusBadge value={asset.status} />
                                <span
                                    className={cn(
                                        'inline-flex h-6 items-center rounded-md px-2 text-xs font-medium ring-1 ring-inset',
                                        CONDITION_STYLES[
                                            asset.condition ?? ''
                                        ] ?? CONDITION_FALLBACK,
                                    )}
                                >
                                    Kondisi: {asset.condition ?? '-'}
                                </span>
                                {opname?.status ? (
                                    <span className="inline-flex h-6 items-center gap-1 rounded-md bg-fc-green-tint px-2 text-xs font-medium text-fc-green-ink">
                                        <ShieldCheck className="size-3" />
                                        {opname.status === 'verified'
                                            ? 'Opname Terverifikasi'
                                            : opname.status === 'missing'
                                              ? 'Opname: Tidak ditemukan'
                                              : 'Opname: Menunggu'}
                                    </span>
                                ) : null}
                            </div>
                            <h1 className="mt-2 font-jakarta text-[22px] leading-7 font-semibold tracking-tight text-fc-ink">
                                {asset.item?.name ?? 'Aset'}
                            </h1>
                            <p className="mt-1 truncate text-[13px] text-fc-ink-muted">
                                {[
                                    chain
                                        .map((level) => level.name)
                                        .join(' › '),
                                    asset.serial_number
                                        ? `No. Seri: ${asset.serial_number}`
                                        : null,
                                    `Tipe: ${assetTypeLabel(asset.asset_type)}`,
                                ]
                                    .filter(Boolean)
                                    .join(' Â· ') || '-'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                        <Link
                            href={`${transferCreateRoute({ tenant: tenantCode }).url}?asset_id=${encodeURIComponent(asset.id)}`}
                            className="inline-flex"
                        >
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 w-full gap-2 rounded-lg border-fc-sky bg-fc-sky-tint text-fc-sky-deep hover:bg-fc-sky-tint sm:w-auto"
                            >
                                <ArrowLeftRight className="size-4" />
                                Catat Mutasi
                            </Button>
                        </Link>
                        <Link
                            href={labelsRoute({ tenant: tenantCode }).url}
                            data={{ ids: [asset.id] }}
                            className="inline-flex"
                        >
                            <Button
                                size="sm"
                                className="h-9 w-full gap-2 rounded-lg bg-fc-primary text-white hover:bg-fc-primary-hover sm:w-auto"
                            >
                                <Barcode className="size-4" />
                                Cetak Label QR
                            </Button>
                        </Link>
                        <Link
                            href={
                                editRoute({
                                    tenant: tenantCode,
                                    asset: asset.id,
                                }).url
                            }
                        >
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 w-full gap-2 rounded-lg border-fc-border bg-white text-fc-ink hover:bg-fc-track sm:w-auto"
                            >
                                <Pencil className="size-4" />
                                Edit Aset
                            </Button>
                        </Link>
                        <Button
                            variant="destructive"
                            size="sm"
                            className="h-9 w-full gap-2 rounded-lg sm:w-auto"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 className="size-4" />
                            Hapus
                        </Button>
                    </div>
                </header>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {chain.length > 0 ? (
                        chain.map((level, chainIndex) => {
                            const tint =
                                LEVEL_TINTS[
                                    CHAIN_LEVELS[
                                        chainIndex % CHAIN_LEVELS.length
                                    ]
                                ];

                            return (
                                <span
                                    key={`${level.id}-${chainIndex}`}
                                    className={cn(
                                        'inline-flex max-w-52 items-center gap-1.5 truncate rounded-sm px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                                        tint.bg,
                                        tint.fg,
                                    )}
                                >
                                    <Hash
                                        className="size-3 shrink-0"
                                        strokeWidth={2}
                                    />
                                    <span className="truncate">
                                        {[level.code, level.name]
                                            .filter(Boolean)
                                            .join(' - ')}
                                    </span>
                                </span>
                            );
                        })
                    ) : (
                        <span className="text-xs text-muted-foreground">
                            Belum ada klasifikasi
                        </span>
                    )}
                </div>

                <section
                    aria-label="Ringkasan siklus hidup aset"
                    className="mt-6 grid gap-6 xl:grid-cols-[308px_minmax(0,1fr)]"
                >
                    <div className="space-y-6">
                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="flex items-center gap-2 font-jakarta text-base font-semibold text-fc-ink">
                                    <QrCode className="size-[18px] text-fc-primary" />
                                    Pratinjau Label QR
                                </h2>
                                <span
                                    title="Label fisik memuat kode unik untuk scan opname cepat."
                                    className="inline-flex size-6 items-center justify-center rounded-full text-fc-ink-muted"
                                >
                                    <Hash className="size-4" />
                                </span>
                            </div>

                            <div
                                className={cn(
                                    'mx-auto mt-5 rounded-[10px] border border-fc-border-soft bg-white p-4 shadow-fc transition-all duration-200',
                                    labelSize === '50x30'
                                        ? 'max-w-[260px]'
                                        : 'max-w-[300px]',
                                )}
                            >
                                <div className="flex items-start justify-between gap-3 border-b border-fc-border-soft pb-3">
                                    <p className="text-[11px] leading-4 font-bold tracking-wide text-fc-indigo-ink uppercase">
                                        Opti-Asset
                                    </p>
                                    <p className="text-right text-[11px] leading-4 text-fc-ink-muted">
                                        {labelSize === '50x30'
                                            ? '50 × 30 mm'
                                            : '70 × 40 mm'}
                                    </p>
                                </div>
                                {asset.kode_asset ? (
                                    <>
                                        <AssetBarcode
                                            value={asset.kode_asset}
                                            className="mt-4 h-14"
                                        />
                                        <p className="mt-2 text-center font-mono text-sm font-bold tracking-wide text-fc-ink tabular-nums">
                                            *{asset.kode_asset}*
                                        </p>
                                        <div className="mt-4 border-t border-fc-border-soft pt-3">
                                            <p className="line-clamp-2 text-[13px] leading-5 font-semibold text-fc-ink">
                                                {asset.item?.name ?? 'Aset'}
                                            </p>
                                            <p className="mt-1 line-clamp-2 text-xs text-fc-ink-muted">
                                                {[
                                                    asset.location?.name,
                                                    asset.serial_number
                                                        ? `SN: ${asset.serial_number}`
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <p className="py-8 text-center text-sm text-fc-ink-muted">
                                        Belum ada kode aset untuk label.
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-xs font-medium text-fc-ink-muted">
                                    Ukuran Stiker:
                                </p>
                                <div className="flex rounded-lg bg-fc-track p-1">
                                    {(
                                        [
                                            ['50x30', '50×30 mm'],
                                            ['70x40', '70×40 mm'],
                                        ] as const
                                    ).map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={labelSize === value}
                                            onClick={() => setLabelSize(value)}
                                            className={cn(
                                                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                                labelSize === value
                                                    ? 'bg-white text-fc-ink shadow-fc'
                                                    : 'text-fc-ink-muted hover:text-fc-ink',
                                            )}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-jakarta text-base font-semibold text-fc-ink">
                                    Spesifikasi &amp; Lokasi Unit
                                </h2>
                                <ShieldCheck className="size-[18px] text-fc-teal" />
                            </div>
                            <dl className="mt-4">
                                {[
                                    {
                                        label: 'Lokasi Terkini',
                                        value: asset.location?.name ?? '-',
                                        className: 'text-fc-ink',
                                    },
                                    {
                                        label: 'Pemegang (PIC)',
                                        value:
                                            (asset.pic?.length ?? 0) > 0
                                                ? (asset.pic ?? []).join(', ')
                                                : '-',
                                        className:
                                            (asset.pic?.length ?? 0) > 0
                                                ? 'text-fc-indigo-ink'
                                                : 'text-fc-ink',
                                    },
                                    {
                                        label: 'Tipe Pencatatan',
                                        value: `${assetTypeLabel(asset.asset_type)}${asset.asset_type === 'equipment' ? ' (Non-Kapitalisasi)' : ''}`,
                                        className: 'text-fc-ink',
                                    },
                                    {
                                        label: 'Tanggal Perolehan',
                                        value: formatDate(asset.purchase_date),
                                        className: 'text-fc-ink',
                                    },
                                    {
                                        label: 'Garansi Pabrikan',
                                        value: asset.warranty_expire
                                            ? new Date(asset.warranty_expire) >=
                                              new Date()
                                                ? `Aktif s/d ${formatShortDate(asset.warranty_expire)}`
                                                : formatDate(
                                                      asset.warranty_expire,
                                                  )
                                            : '-',
                                        className:
                                            asset.warranty_expire &&
                                            new Date(asset.warranty_expire) >=
                                                new Date()
                                                ? 'text-fc-green-ink'
                                                : 'text-fc-ink',
                                    },
                                    {
                                        label: 'Opname Terakhir',
                                        value: opname?.verified_at
                                            ? `${formatShortDate(opname.verified_at)} (${opname.status === 'verified' ? 'Cocok' : opname.status})`
                                            : opname
                                              ? 'Belum terverifikasi'
                                              : '-',
                                        className: 'text-fc-ink',
                                    },
                                ].map((row, rowIndex) => (
                                    <div
                                        key={row.label}
                                        className={cn(
                                            'flex items-start justify-between gap-4 py-3',
                                            rowIndex > 0 &&
                                                'border-t border-fc-border-soft',
                                        )}
                                    >
                                        <dt className="shrink-0 text-xs leading-5 font-medium text-fc-ink-muted">
                                            {row.label}
                                        </dt>
                                        <dd
                                            className={cn(
                                                'text-right text-[13px] leading-5 font-medium',
                                                row.className,
                                            )}
                                        >
                                            {row.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    </div>

                    <div className="min-w-0 space-y-6">
                        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                            {[
                                {
                                    label: 'Total Mutasi',
                                    value: String(transferList.length),
                                    unit: 'Kali',
                                    cardClass: 'bg-fc-sky-tint',
                                    labelClass: 'text-fc-sky-deep',
                                    valueClass: 'text-[22px]',
                                },
                                {
                                    label: 'Peminjaman',
                                    value: String(loanEvents.length),
                                    unit: 'Kali',
                                    cardClass: 'bg-fc-amber-tint',
                                    labelClass: 'text-fc-amber-deep',
                                    valueClass: 'text-[22px]',
                                },
                                {
                                    label: 'Riwayat Servis',
                                    value: String(serviceEntries.length),
                                    unit: 'Kali',
                                    cardClass: 'bg-fc-red-tint',
                                    labelClass: 'text-fc-red-deep',
                                    valueClass: 'text-[22px]',
                                },
                                {
                                    label: 'Servis Terakhir',
                                    value: lastServiceEntry
                                        ? formatShortDate(
                                              lastServiceEntry.created_at,
                                          )
                                        : '-',
                                    unit: '',
                                    cardClass: 'bg-fc-green-tint',
                                    labelClass: 'text-fc-green-ink',
                                    valueClass: 'text-[15px]',
                                },
                            ].map((card) => (
                                <div
                                    key={card.label}
                                    className={cn(
                                        'rounded-[10px] border border-fc-border-soft p-4 shadow-fc',
                                        card.cardClass,
                                    )}
                                >
                                    <p
                                        className={cn(
                                            'truncate text-xs font-medium',
                                            card.labelClass,
                                        )}
                                    >
                                        {card.label}
                                    </p>
                                    <p className="mt-1 flex items-baseline gap-1.5">
                                        <span
                                            className={cn(
                                                'font-jakarta leading-7 font-semibold text-fc-ink tabular-nums',
                                                card.valueClass,
                                            )}
                                        >
                                            {card.value}
                                        </span>
                                        {card.unit ? (
                                            <span
                                                className={cn(
                                                    'text-[11px] font-semibold',
                                                    card.labelClass,
                                                )}
                                            >
                                                {card.unit}
                                            </span>
                                        ) : null}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-sky-tint">
                                        <ArrowLeftRight className="size-[18px] text-fc-sky" />
                                    </div>
                                    <div>
                                        <h2 className="font-jakarta text-base font-semibold text-fc-ink">
                                            Log Mutasi &amp; Peminjaman
                                        </h2>
                                        <p className="mt-0.5 text-xs text-fc-ink-muted">
                                            Jejak perpindahan lokasi dan
                                            peminjaman unit
                                        </p>
                                    </div>
                                </div>
                                <div className="flex rounded-lg bg-fc-track p-1">
                                    {(
                                        [
                                            ['all', 'Semua'],
                                            ['loan', 'Peminjaman'],
                                            ['mutasi', 'Mutasi Lokasi'],
                                        ] as const
                                    ).map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={
                                                transferFilter === value
                                            }
                                            onClick={() =>
                                                setTransferFilter(value)
                                            }
                                            className={cn(
                                                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                                transferFilter === value
                                                    ? 'bg-white text-fc-ink shadow-fc'
                                                    : 'text-fc-ink-muted hover:text-fc-ink',
                                            )}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {filteredLifecycleLog.length === 0 ? (
                                <div className="mt-5 rounded-lg border border-dashed border-fc-border bg-white px-6 py-8 text-center">
                                    <p className="text-sm font-medium text-fc-ink">
                                        Belum ada log pada filter ini.
                                    </p>
                                    <p className="mt-1 text-xs text-fc-ink-muted">
                                        Mutasi yang disetujui dan perubahan
                                        status pinjam akan tercatat di sini.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <div className="mt-5 hidden overflow-x-auto rounded-lg border border-fc-border-soft bg-white md:block">
                                        <table className="w-full min-w-[620px] border-collapse text-left">
                                            <thead className="bg-fc-panel text-[11px] tracking-wide text-fc-ink-muted uppercase">
                                                <tr>
                                                    <th className="px-4 py-3 font-semibold">
                                                        Tanggal
                                                    </th>
                                                    <th className="px-4 py-3 font-semibold">
                                                        Aktivitas
                                                    </th>
                                                    <th className="px-4 py-3 font-semibold">
                                                        Perpindahan Lokasi
                                                    </th>
                                                    <th className="px-4 py-3 font-semibold">
                                                        PIC / Pengguna
                                                    </th>
                                                    <th className="px-4 py-3 font-semibold">
                                                        Status
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-fc-border-soft">
                                                {filteredLifecycleLog.map(
                                                    (entry) => (
                                                        <tr key={entry.key}>
                                                            <td className="px-4 py-4 align-top text-[13px] whitespace-nowrap text-fc-ink-muted">
                                                                {formatShortDate(
                                                                    entry.createdAt,
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-4 align-top">
                                                                <p className="text-[13px] font-semibold text-fc-ink">
                                                                    {
                                                                        entry.activity
                                                                    }
                                                                </p>
                                                                <p className="mt-1 text-xs text-fc-ink-muted">
                                                                    {
                                                                        entry.detail
                                                                    }
                                                                </p>
                                                            </td>
                                                            <td className="px-4 py-4 align-top text-[13px] text-fc-ink">
                                                                {entry.movement}
                                                            </td>
                                                            <td className="px-4 py-4 align-top text-[13px] text-fc-ink">
                                                                {entry.pic}
                                                            </td>
                                                            <td className="px-4 py-4 align-top">
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap',
                                                                        entry.statusClass,
                                                                    )}
                                                                >
                                                                    {
                                                                        entry.statusLabel
                                                                    }
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="mt-5 space-y-3 md:hidden">
                                        {filteredLifecycleLog.map((entry) => (
                                            <article
                                                key={entry.key}
                                                className="rounded-lg border border-fc-border-soft bg-white p-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <p className="text-sm font-semibold text-fc-ink">
                                                        {entry.activity}
                                                    </p>
                                                    <span
                                                        className={cn(
                                                            'inline-flex shrink-0 rounded-md px-2 py-1 text-xs font-medium',
                                                            entry.statusClass,
                                                        )}
                                                    >
                                                        {entry.statusLabel}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-fc-ink-muted">
                                                    {formatShortDate(
                                                        entry.createdAt,
                                                    )}{' '}
                                                    · {entry.pic}
                                                </p>
                                                <p className="mt-2 text-[13px] text-fc-ink">
                                                    {entry.movement}
                                                </p>
                                                <p className="mt-1 text-xs text-fc-ink-muted">
                                                    {entry.detail}
                                                </p>
                                            </article>
                                        ))}
                                    </div>
                                </>
                            )}
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-red-tint">
                                        <Wrench className="size-[18px] text-fc-red-deep" />
                                    </div>
                                    <div>
                                        <h2 className="font-jakarta text-base font-semibold text-fc-ink">
                                            Riwayat Servis &amp; Pemeliharaan
                                        </h2>
                                        <p className="mt-0.5 text-xs text-fc-ink-muted">
                                            Perubahan kondisi dan status
                                            perbaikan unit
                                        </p>
                                    </div>
                                </div>
                                <span className="inline-flex rounded-full bg-fc-teal-tint px-3 py-1 text-xs font-medium text-fc-teal-ink">
                                    {serviceEntries.length} catatan
                                </span>
                            </div>

                            {serviceEntries.length === 0 ? (
                                <div className="mt-5 rounded-lg border border-dashed border-fc-border bg-white px-6 py-8 text-center">
                                    <p className="text-sm font-medium text-fc-ink">
                                        Belum ada riwayat servis atau perubahan
                                        kondisi.
                                    </p>
                                    <p className="mt-1 text-xs text-fc-ink-muted">
                                        Kejadian perbaikan akan muncul setelah
                                        status atau kondisi unit berubah.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-5 space-y-4">
                                    {serviceEntries.slice(0, 4).map((entry) => (
                                        <article
                                            key={entry.id}
                                            className="rounded-lg border border-fc-border-soft bg-white p-4"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <p className="text-sm font-semibold text-fc-ink">
                                                    {entry.field === 'condition'
                                                        ? 'Perubahan Kondisi'
                                                        : 'Perubahan Status Perbaikan'}
                                                </p>
                                                <span className="inline-flex rounded-full bg-fc-green-tint px-2 py-1 text-xs font-medium text-fc-green-ink">
                                                    Tercatat
                                                </span>
                                            </div>
                                            <p className="mt-2 text-[13px] leading-6 text-fc-ink-muted">
                                                {[
                                                    entry.old_value
                                                        ? `Dari ${entry.old_value}`
                                                        : null,
                                                    `Menjadi ${entry.new_value ?? '-'}`,
                                                    entry.changed_by_name
                                                        ? `oleh ${entry.changed_by_name}`
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                            <p className="mt-3 text-xs text-fc-ink-muted tabular-nums">
                                                {formatHistoryTime(
                                                    entry.created_at,
                                                )}
                                            </p>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </section>

                <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="space-y-4 lg:col-span-2">
                        <Section
                            icon={Camera}
                            title="Foto Aset"
                            description={
                                hasPhotos
                                    ? `${asset.photo_url.length} foto`
                                    : undefined
                            }
                        >
                            {hasPhotos ? (
                                <div className="space-y-3">
                                    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
                                        <img
                                            src={asset.photo_url[photoIndex]}
                                            alt="Foto aset"
                                            className="aspect-[16/10] w-full object-cover"
                                        />
                                    </div>
                                    {asset.photo_url.length > 1 && (
                                        <div className="flex gap-2">
                                            {asset.photo_url.map(
                                                (photo, index) => (
                                                    <button
                                                        key={photo}
                                                        type="button"
                                                        onClick={() =>
                                                            setPhotoIndex(index)
                                                        }
                                                        className={cn(
                                                            'relative h-16 w-24 shrink-0 overflow-hidden rounded-md border transition-all duration-200',
                                                            index === photoIndex
                                                                ? 'border-primary ring-2 ring-primary/30'
                                                                : 'border-border/70 opacity-70 hover:opacity-100',
                                                        )}
                                                        aria-label={`Lihat foto ${index + 1}`}
                                                    >
                                                        <img
                                                            src={photo}
                                                            alt={`Foto aset ${index + 1}`}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    </button>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface-sunken/40 py-12 text-center">
                                    <div className="flex size-12 items-center justify-center rounded-xl bg-primary-muted text-primary">
                                        <Camera
                                            className="size-5"
                                            strokeWidth={1.75}
                                        />
                                    </div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        Belum ada foto aset
                                    </p>
                                </div>
                            )}
                        </Section>

                        <Section
                            icon={Package}
                            title="Informasi Produk"
                            description="Identitas dan spesifikasi perangkat atau barang."
                        >
                            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                                <DetailItem
                                    icon={Tags}
                                    label="Item"
                                    value={asset.item?.name ?? '-'}
                                />
                                <DetailItem
                                    icon={Hash}
                                    label="Kode Aset"
                                    value={asset.kode_asset ?? '-'}
                                    mono
                                />
                                <DetailItem
                                    icon={Package}
                                    label="Serial Number"
                                    value={asset.serial_number ?? '-'}
                                    mono
                                />
                                <DetailItem
                                    icon={Package}
                                    label="Part Number"
                                    value={asset.part_number ?? '-'}
                                    mono
                                />
                                <DetailItem
                                    icon={ShieldCheck}
                                    label="Brand"
                                    value={asset.brand ?? '-'}
                                />
                                <DetailItem
                                    icon={ShieldCheck}
                                    label="Model"
                                    value={asset.model ?? '-'}
                                />
                            </div>
                        </Section>

                        <Section
                            icon={ShoppingBag}
                            title="Pembelian & Penempatan"
                            description="Detail transaksi serta lokasi pemakaian aset."
                        >
                            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Tanggal Pembelian"
                                    value={formatDate(asset.purchase_date)}
                                />
                                <DetailItem
                                    icon={Wallet}
                                    label="Harga Pembelian"
                                    value={formatPrice(asset.purchase_price)}
                                />
                                <DetailItem
                                    icon={UserRound}
                                    label="Vendor"
                                    value={asset.vendor_name ?? '-'}
                                />
                                <DetailItem
                                    icon={MapPin}
                                    label="Lokasi"
                                    value={asset.location?.name ?? '-'}
                                />
                                <DetailItem
                                    icon={Building2}
                                    label="Department"
                                    value={
                                        asset.department?.nama_department ?? '-'
                                    }
                                />
                            </div>
                        </Section>

                        <Section
                            icon={Wallet}
                            title="Tipe Aset & Data Akuntansi"
                            description="Klasifikasi akuntansi dan perhitungan nilai buku."
                        >
                            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                                <div className="flex items-start gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white text-primary">
                                        <Tags
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                            Tipe Aset
                                        </p>
                                        <span className="mt-1 inline-flex">
                                            <TipeBadge
                                                value={asset.asset_type}
                                            />
                                        </span>
                                    </div>
                                </div>
                                <DetailItem
                                    icon={Wallet}
                                    label="Nilai Perolehan"
                                    value={formatPrice(asset.acquisition_cost)}
                                />
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Masa Manfaat"
                                    value={
                                        asset.useful_life_years
                                            ? `${asset.useful_life_years} Tahun`
                                            : '-'
                                    }
                                />
                                <DetailItem
                                    icon={FileText}
                                    label="Metode Penyusutan"
                                    value={
                                        asset.depreciation_method ===
                                        'straight_line'
                                            ? 'Garis Lurus'
                                            : asset.depreciation_method ===
                                                'declining_balance'
                                              ? 'Saldo Menurun'
                                              : asset.depreciation_method ===
                                                  'none'
                                                ? 'Tidak Disusutkan'
                                                : '-'
                                    }
                                />
                                <DetailItem
                                    icon={Wallet}
                                    label="Akumulasi Penyusutan"
                                    value={formatPrice(
                                        asset.accumulated_depreciation,
                                    )}
                                />
                                <DetailItem
                                    icon={Wallet}
                                    label="Nilai Buku"
                                    value={
                                        asset.asset_type === 'fixed_asset' &&
                                        asset.acquisition_cost
                                            ? formatPrice(
                                                  String(
                                                      Number(
                                                          asset.acquisition_cost,
                                                      ) -
                                                          Number(
                                                              asset.accumulated_depreciation ??
                                                                  0,
                                                          ),
                                                  ),
                                              )
                                            : '-'
                                    }
                                    mono
                                />
                            </div>
                            {asset.type_override_reason ? (
                                <div className="mt-4 rounded-lg border border-status-rpr-border bg-status-rpr-bg p-3 dark:border-status-rpr-border/40">
                                    <p className="text-xs font-semibold text-status-rpr-text">
                                        Alasan Override Manual
                                    </p>
                                    <p className="mt-1 text-sm text-foreground/90">
                                        {asset.type_override_reason}
                                    </p>
                                </div>
                            ) : null}
                            {asset.book_values &&
                            asset.book_values.length > 0 ? (
                                <div className="mt-6">
                                    <BookValueHistory
                                        snapshots={asset.book_values}
                                    />
                                </div>
                            ) : null}
                        </Section>

                        <Section
                            icon={CalendarClock}
                            title="Garansi & Siklus Hidup"
                            description="Tanggal penting untuk pengelolaan dan pemeliharaan."
                        >
                            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Tanggal Masuk"
                                    value={formatDate(asset.in_come_date)}
                                />
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Garansi (habis)"
                                    value={formatDate(asset.warranty_expire)}
                                />
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Garansi Vendor (habis)"
                                    value={formatDate(asset.garansi_exp)}
                                />
                                <DetailItem
                                    icon={CalendarClock}
                                    label="Tanggal Rusak"
                                    value={formatDate(asset.broken_date)}
                                />
                            </div>
                        </Section>
                    </div>

                    <div className="space-y-4">
                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                            <div className="flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                                    <ClipboardList
                                        className="size-4 text-fc-primary"
                                        strokeWidth={1.75}
                                    />
                                </div>
                                <div>
                                    <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                                        Status & Kondisi
                                    </h2>
                                </div>
                            </div>
                            <div className="mt-5 grid grid-cols-2 gap-3">
                                <div className="rounded-lg border border-border bg-surface-sunken/60 p-3.5 dark:bg-muted/40">
                                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Status
                                    </p>
                                    <span className="mt-2 inline-flex">
                                        <StatusBadge value={asset.status} />
                                    </span>
                                </div>
                                <div className="rounded-lg border border-border bg-surface-sunken/60 p-3.5 dark:bg-muted/40">
                                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Kondisi
                                    </p>
                                    <span
                                        className={cn(
                                            'mt-2 inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ring-1',
                                            CONDITION_STYLES[
                                                asset.condition ?? ''
                                            ] ?? CONDITION_FALLBACK,
                                        )}
                                    >
                                        {asset.condition ?? '-'}
                                    </span>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                            <div className="flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                                    <FileText
                                        className="size-4 text-fc-primary"
                                        strokeWidth={1.75}
                                    />
                                </div>
                                <div>
                                    <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                                        Dokumen & Referensi
                                    </h2>
                                </div>
                            </div>
                            <div className="mt-5 space-y-3">
                                <DetailItem
                                    icon={FileText}
                                    label="No. SPB"
                                    value={asset.no_spb ?? '-'}
                                    mono
                                />
                                <DetailItem
                                    icon={FileText}
                                    label="Nomor Dokumen"
                                    value={asset.document_number ?? '-'}
                                    mono
                                />
                                <div>
                                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        Dokumen Pendukung
                                    </p>
                                    {hasDocuments ? (
                                        <div className="mt-2 space-y-1.5">
                                            {asset.document_url.map(
                                                (document, index) => (
                                                    <a
                                                        key={document}
                                                        href={document}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary-muted"
                                                    >
                                                        <FileText
                                                            className="size-3.5 shrink-0"
                                                            strokeWidth={2}
                                                        />
                                                        <span className="truncate">
                                                            Dokumen {index + 1}
                                                        </span>
                                                    </a>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            Tidak ada
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                            <div className="flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                                    <UserRound
                                        className="size-4 text-fc-primary"
                                        strokeWidth={1.75}
                                    />
                                </div>
                                <div>
                                    <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                                        Penanggung Jawab
                                    </h2>
                                </div>
                            </div>
                            <div className="mt-5">
                                {(asset.pic?.length ?? 0) > 0 ? (
                                    <div className="flex flex-wrap gap-1.5">
                                        {asset.pic?.map((person) => (
                                            <span
                                                key={person}
                                                className="inline-flex items-center gap-1.5 rounded bg-primary-muted px-2.5 py-1 text-xs font-semibold text-primary"
                                            >
                                                <UserRound
                                                    className="size-3"
                                                    strokeWidth={2}
                                                />
                                                {person}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Tidak ada
                                    </p>
                                )}
                            </div>
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                            <div className="flex items-center gap-3">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                                    <ClipboardList
                                        className="size-4 text-fc-primary"
                                        strokeWidth={1.75}
                                    />
                                </div>
                                <div>
                                    <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                                        Catatan
                                    </h2>
                                </div>
                            </div>
                            <div className="mt-5">
                                {asset.notes ? (
                                    <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                                        {asset.notes}
                                    </p>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        Tidak ada catatan.
                                    </p>
                                )}
                            </div>
                        </section>
                    </div>
                </div>

                <section className="mt-4 rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-fc-border bg-white">
                                <History
                                    className="size-4 text-fc-primary"
                                    strokeWidth={1.75}
                                />
                            </div>
                            <div>
                                <h2 className="font-jakarta text-base font-semibold tracking-tight text-fc-ink">
                                    Riwayat Siklus Hidup
                                </h2>
                                <p className="mt-0.5 text-xs text-fc-ink-muted">
                                    Penambahan, status, dan penempatan aset
                                    tercatat otomatis di sini.
                                </p>
                            </div>
                        </div>
                        {asset.histories.length > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-sm bg-primary-muted px-3 py-1 text-xs font-semibold text-primary tabular-nums">
                                <History
                                    className="size-3.5"
                                    strokeWidth={1.75}
                                />
                                {asset.histories.length} kejadian
                            </span>
                        )}
                    </div>

                    {asset.histories.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                            {HISTORY_FILTERS.map((filter) => (
                                <button
                                    key={filter.value}
                                    type="button"
                                    onClick={() =>
                                        setHistoryFilter(filter.value)
                                    }
                                    className={cn(
                                        'rounded-sm px-3 py-1 text-xs font-medium transition-colors duration-200',
                                        historyFilter === filter.value
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                    )}
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="mt-5">
                        {asset.histories.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-6 py-8 text-center">
                                <PackagePlus
                                    className="size-6 text-muted-foreground/60"
                                    strokeWidth={1.25}
                                />
                                <p className="text-sm text-muted-foreground">
                                    Belum ada riwayat perubahan pada aset ini.
                                </p>
                            </div>
                        ) : historyGroups.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Tidak ada kejadian pada filter ini.
                            </p>
                        ) : (
                            <div className="space-y-6">
                                {historyGroups.map((group) => (
                                    <div key={group.date}>
                                        <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            {group.date}
                                        </p>
                                        <ol className="relative space-y-3 border-l border-border pl-5">
                                            {group.entries.map((entry) => {
                                                const category =
                                                    historyCategory(
                                                        entry.field,
                                                    );
                                                const Icon =
                                                    HISTORY_ICON[category];
                                                const tint =
                                                    HISTORY_TINT[category];
                                                const isStatus =
                                                    entry.field === 'status';

                                                return (
                                                    <li
                                                        key={entry.id}
                                                        className="group relative"
                                                    >
                                                        <span
                                                            aria-hidden
                                                            className={cn(
                                                                'absolute top-1/2 -left-[25px] flex size-4 -translate-y-1/2 items-center justify-center rounded-full ring-4 ring-background transition-transform duration-150 group-hover:scale-110',
                                                                tint.icon,
                                                            )}
                                                        >
                                                            <Icon
                                                                className="size-2.5"
                                                                strokeWidth={
                                                                    2.5
                                                                }
                                                            />
                                                        </span>
                                                        <div className="rounded-lg border border-border bg-surface-sunken/50 px-3 py-2.5 transition-colors duration-200 hover:bg-surface-sunken dark:bg-muted/30 dark:hover:bg-muted/60">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <p className="text-sm font-semibold text-foreground">
                                                                    {historyLabel(
                                                                        entry.field,
                                                                    )}
                                                                </p>
                                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                                    {formatHistoryTime(
                                                                        entry.created_at,
                                                                    )}
                                                                </span>
                                                            </div>

                                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
                                                                {isStatus ? (
                                                                    <>
                                                                        <StatusBadge
                                                                            value={
                                                                                entry.old_value
                                                                            }
                                                                            withIcon={
                                                                                false
                                                                            }
                                                                        />
                                                                        <ArrowLeftRight className="size-3.5 text-muted-foreground" />
                                                                        <StatusBadge
                                                                            value={
                                                                                entry.new_value
                                                                            }
                                                                            withIcon={
                                                                                false
                                                                            }
                                                                        />
                                                                    </>
                                                                ) : entry.old_value ? (
                                                                    <>
                                                                        <span className="text-muted-foreground line-through decoration-muted-foreground/50">
                                                                            {
                                                                                entry.old_value
                                                                            }
                                                                        </span>
                                                                        <ArrowLeftRight className="size-3.5 text-muted-foreground" />
                                                                        <span className="font-medium text-foreground">
                                                                            {
                                                                                entry.new_value
                                                                            }
                                                                        </span>
                                                                    </>
                                                                ) : (
                                                                    <span className="font-medium text-foreground">
                                                                        {entry.new_value ??
                                                                            '-'}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {entry.changed_by_name && (
                                                                <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                                                                    <UserRound
                                                                        className="size-3"
                                                                        strokeWidth={
                                                                            1.75
                                                                        }
                                                                    />
                                                                    oleh{' '}
                                                                    {
                                                                        entry.changed_by_name
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>

            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="p-6">
                    <DialogHeader>
                        <span className="mb-3 inline-flex size-10 items-center justify-center rounded-md bg-destructive/10 text-destructive">
                            <Trash2 className="size-5" />
                        </span>
                        <DialogTitle className="text-lg font-semibold tracking-tight">
                            Hapus Aset
                        </DialogTitle>
                        <DialogDescription className="mt-1 text-sm leading-relaxed">
                            Yakin ingin menghapus aset &ldquo;
                            {asset.kode_asset ?? asset.item?.name}
                            &rdquo;? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteOpen(false)}
                            disabled={deleting}
                            className="rounded-md"
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="rounded-md font-semibold"
                        >
                            <Trash2 className="mr-2 size-4" />
                            {deleting ? 'Menghapus...' : 'Hapus'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

AssetShow.layout = (props: { tenant?: { code: string | number } | null }) => ({
    breadcrumbs: [
        {
            title: 'Daftar Aset',
            href: props.tenant?.code
                ? indexRoute({ tenant: props.tenant.code }).url
                : '/',
        },
    ],
});
