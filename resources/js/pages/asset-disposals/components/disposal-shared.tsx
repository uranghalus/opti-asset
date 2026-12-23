import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Clock3,
    FileText,
    Info,
    Package,
    XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type DisposalStatusValue = 'pending' | 'approved' | 'rejected';

export type DisposalAsset = {
    id: string;
    kode_asset: string | null;
    serial_number: string | null;
    brand: string | null;
    model: string | null;
    status?: string | null;
    item?: { id: string; name: string; code: string } | null;
};

export type AssetOption = {
    id: string;
    kode_asset: string | null;
    serial_number: string | null;
    brand: string | null;
    model: string | null;
    status?: string | null;
    item: { id: string; name: string; code: string } | null;
};

export type Disposal = {
    id: number;
    asset_id?: string;
    asset: DisposalAsset | null;
    disposedBy: { id: number; name: string } | null;
    reason: string | null;
    disposal_date: string | null;
    status: DisposalStatusValue;
    created_at: string;
    updated_at?: string;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

export type DisposalStats = {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
};

export type DisposalFilters = {
    search: string;
    status: string;
};

export type TenantProp = {
    id?: string;
    code: string | number;
    name?: string;
} | null;

export type DisposalFormValues = {
    asset_id: string;
    reason: string;
    disposal_date: string;
};

type StatusMeta = {
    label: string;
    full: string;
    hint: string;
    chipClass: string;
    icon: LucideIcon;
    iconClass: string;
};

export const STATUS_META: Record<string, StatusMeta> = {
    pending: {
        label: 'Menunggu',
        full: 'Menunggu Persetujuan',
        hint: 'Pengajuan menunggu keputusan Manajemen. Status aset belum berubah.',
        chipClass: 'bg-fc-amber-tint text-fc-amber-deep',
        icon: Clock3,
        iconClass: 'text-fc-amber-deep',
    },
    approved: {
        label: 'Disetujui',
        full: 'Disetujui — Aset Disposed',
        hint: 'Pengajuan disetujui. Aset ditandai Disposed dan terkunci dari mutasi serta transaksi aktif (FR-07.6).',
        chipClass: 'bg-fc-green-tint text-fc-green-ink',
        icon: CheckCircle2,
        iconClass: 'text-fc-green',
    },
    rejected: {
        label: 'Ditolak',
        full: 'Ditolak',
        hint: 'Pengajuan ditolak. Aset tetap pada status sebelumnya dan dapat diajukan ulang.',
        chipClass: 'bg-fc-red-tint text-fc-red-ink',
        icon: XCircle,
        iconClass: 'text-fc-red',
    },
};

export const STATUS_FALLBACK: StatusMeta = {
    label: 'Tidak diketahui',
    full: 'Status tidak diketahui',
    hint: 'Status pengajuan tidak dikenali.',
    chipClass: 'bg-fc-track text-fc-ink-muted',
    icon: AlertTriangle,
    iconClass: 'text-fc-ink-muted',
};

export const ASSET_STATUS_LABEL: Record<string, string> = {
    ACT: 'Aktif (ACT)',
    LOAN: 'Dipinjamkan (LOAN)',
    RPR: 'Dalam Perbaikan (RPR)',
    MUT: 'Dimutasi (MUT)',
    DSP: 'Disposed (DSP)',
};

export function statusMeta(status: string): StatusMeta {
    return STATUS_META[status] ?? STATUS_FALLBACK;
}

export function assetStatusLabel(status: string | null | undefined): string {
    if (!status) {
        return '—';
    }

    return ASSET_STATUS_LABEL[status] ?? status;
}

export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
}

export function disposalNumber(id: number): string {
    return `#${id}`;
}

export function toDateInputValue(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    return value.slice(0, 10);
}

export function assetDisplayName(
    asset: DisposalAsset | AssetOption | null | undefined,
): string {
    if (!asset) {
        return 'Aset';
    }

    const itemName = asset.item?.name?.trim();

    if (itemName) {
        return itemName;
    }

    const brandModel = [asset.brand, asset.model]
        .filter(Boolean)
        .join(' ')
        .trim();

    return (
        brandModel ||
        asset.kode_asset?.trim() ||
        asset.serial_number?.trim() ||
        'Aset'
    );
}

export function assetSecondary(
    asset: DisposalAsset | AssetOption | null | undefined,
): string {
    if (!asset) {
        return '—';
    }

    const parts: string[] = [];
    const code = asset.kode_asset ?? asset.item?.code;

    if (code) {
        parts.push(code);
    }

    if (asset.serial_number) {
        parts.push(`SN ${asset.serial_number}`);
    }

    return parts.length > 0 ? parts.join(' · ') : '—';
}

export function assetBrandModel(
    asset: DisposalAsset | AssetOption | null | undefined,
): string {
    if (!asset) {
        return '';
    }

    return [asset.brand, asset.model].filter(Boolean).join(' ').trim();
}

export function InfoHint({
    label,
    children,
    className,
}: {
    label: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    aria-label={label}
                    className={cn(
                        'relative inline-flex size-7 shrink-0 items-center justify-center rounded-md text-fc-ink-muted transition-colors outline-none after:absolute after:-inset-2 hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                        className,
                    )}
                >
                    <Info className="size-3.5" aria-hidden="true" />
                </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-xs leading-relaxed">
                {children}
            </TooltipContent>
        </Tooltip>
    );
}

export function DisposalStatusBadge({
    status,
    className,
}: {
    status: string;
    className?: string;
}) {
    const meta = statusMeta(status);
    const Icon = meta.icon;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    aria-label={`Status: ${meta.full}`}
                    className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-[3px] text-[11px] leading-[14px] font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                        meta.chipClass,
                        className,
                    )}
                >
                    <Icon
                        className={cn('size-3.5 shrink-0', meta.iconClass)}
                        aria-hidden="true"
                    />
                    {meta.label}
                </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-xs leading-relaxed">
                {meta.hint}
            </TooltipContent>
        </Tooltip>
    );
}

export function DisposalFormFields({
    assets,
    data,
    errors,
    disabled = false,
    onChange,
}: {
    assets: AssetOption[];
    data: DisposalFormValues;
    errors: Partial<Record<keyof DisposalFormValues, string>>;
    disabled?: boolean;
    onChange: (key: keyof DisposalFormValues, value: string) => void;
}) {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                        <Label
                            htmlFor="asset_id"
                            className="text-[12px] font-semibold tracking-[0.3px] text-fc-ink"
                        >
                            Aset
                        </Label>
                        <InfoHint label="Info pemilihan aset">
                            Hanya aset berstatus aktif tanpa pengajuan
                            menunggu/disetujui yang tersedia.
                        </InfoHint>
                    </div>
                    <span className="text-[11px] text-fc-ink-muted">Wajib</span>
                </div>
                <Select
                    value={data.asset_id || undefined}
                    onValueChange={(value) => onChange('asset_id', value)}
                    disabled={disabled || assets.length === 0}
                >
                    <SelectTrigger
                        id="asset_id"
                        aria-invalid={Boolean(errors.asset_id)}
                        aria-describedby={
                            errors.asset_id ? 'asset_id-error' : 'asset_id-hint'
                        }
                        className={cn(
                            'h-11 w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink outline-none focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30',
                            errors.asset_id && 'border-destructive',
                        )}
                    >
                        <SelectValue placeholder="Pilih aset yang akan dihapus" />
                    </SelectTrigger>
                    <SelectContent>
                        {assets.map((asset) => (
                            <SelectItem
                                key={asset.id}
                                value={asset.id}
                                className="py-2"
                            >
                                <span className="text-[13px] font-medium text-fc-ink">
                                    {assetDisplayName(asset)}
                                </span>
                                <span className="ml-1.5 text-[11px] text-fc-ink-muted">
                                    {assetSecondary(asset)}
                                </span>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {assets.length === 0 ? (
                    <p
                        id="asset_id-hint"
                        role="status"
                        className="text-[12px] leading-[18px] text-fc-amber-deep"
                    >
                        Tidak ada aset aktif yang dapat diajukan saat ini.
                    </p>
                ) : (
                    !errors.asset_id && (
                        <p
                            id="asset_id-hint"
                            className="text-[12px] leading-[18px] text-fc-ink-muted"
                        >
                            Pilih satu aset aktif yang belum memiliki pengajuan
                            menunggu atau disetujui.
                        </p>
                    )
                )}
                {errors.asset_id && (
                    <p
                        id="asset_id-error"
                        role="alert"
                        className="text-[12px] leading-[18px] font-medium text-destructive"
                    >
                        {errors.asset_id}
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                        <Label
                            htmlFor="reason"
                            className="text-[12px] font-semibold tracking-[0.3px] text-fc-ink"
                        >
                            Alasan Penghapusan
                        </Label>
                        <InfoHint label="Info alasan penghapusan">
                            Jelaskan kondisi atau pertimbangan penghapusan agar
                            Manajemen dapat menilai pengajuan.
                        </InfoHint>
                    </div>
                    <span className="text-[11px] text-fc-ink-muted tabular-nums">
                        {data.reason.length}/1000 · Opsional
                    </span>
                </div>
                <div className="relative">
                    <FileText
                        className="pointer-events-none absolute top-3 left-3 size-4 text-fc-ink-muted"
                        aria-hidden="true"
                    />
                    <Textarea
                        id="reason"
                        value={data.reason}
                        onChange={(event) =>
                            onChange('reason', event.target.value)
                        }
                        placeholder="Contoh: kompresor rusak berat dan tidak layak perbaikan..."
                        rows={5}
                        maxLength={1000}
                        disabled={disabled}
                        aria-invalid={Boolean(errors.reason)}
                        aria-describedby={
                            errors.reason ? 'reason-error' : 'reason-hint'
                        }
                        className={cn(
                            'min-h-[120px] resize-y rounded-lg border-fc-border bg-card pl-10 text-[13px] leading-[20px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30',
                            errors.reason && 'border-destructive',
                        )}
                    />
                </div>
                {errors.reason ? (
                    <p
                        id="reason-error"
                        role="alert"
                        className="text-[12px] leading-[18px] font-medium text-destructive"
                    >
                        {errors.reason}
                    </p>
                ) : (
                    <p
                        id="reason-hint"
                        className="text-[12px] leading-[18px] text-fc-ink-muted"
                    >
                        Maksimal 1000 karakter. Alasan ditampilkan pada daftar
                        dan detail pengajuan.
                    </p>
                )}
            </div>

            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                        <Label
                            htmlFor="disposal_date"
                            className="text-[12px] font-semibold tracking-[0.3px] text-fc-ink"
                        >
                            Tanggal Penghapusan
                        </Label>
                        <InfoHint label="Info tanggal penghapusan">
                            Tanggal rencana atau pelaksanaan penghapusan aset.
                            Boleh dikosongkan.
                        </InfoHint>
                    </div>
                    <span className="text-[11px] text-fc-ink-muted">
                        Opsional
                    </span>
                </div>
                <Input
                    id="disposal_date"
                    type="date"
                    value={data.disposal_date}
                    onChange={(event) =>
                        onChange('disposal_date', event.target.value)
                    }
                    disabled={disabled}
                    aria-invalid={Boolean(errors.disposal_date)}
                    aria-describedby={
                        errors.disposal_date
                            ? 'disposal_date-error'
                            : 'disposal_date-hint'
                    }
                    className={cn(
                        'h-11 w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30',
                        errors.disposal_date && 'border-destructive',
                    )}
                />
                {errors.disposal_date ? (
                    <p
                        id="disposal_date-error"
                        role="alert"
                        className="text-[12px] leading-[18px] font-medium text-destructive"
                    >
                        {errors.disposal_date}
                    </p>
                ) : (
                    <p
                        id="disposal_date-hint"
                        className="text-[12px] leading-[18px] text-fc-ink-muted"
                    >
                        Format tanggal mengikuti perangkat Anda
                        (hari/bulan/tahun).
                    </p>
                )}
            </div>
        </div>
    );
}

export function DisposalFormSummary({
    selectedAsset,
}: {
    selectedAsset: DisposalAsset | AssetOption | null;
}) {
    const brandModel = assetBrandModel(selectedAsset);

    return (
        <aside className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc md:p-5">
            <h2 className="font-jakarta text-[15px] leading-5 font-semibold text-fc-ink">
                Ringkasan Aset
            </h2>

            {selectedAsset ? (
                <div className="flex flex-col gap-1.5 rounded-lg border border-fc-border-soft bg-card p-3.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                                {assetDisplayName(selectedAsset)}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] leading-[16px] text-fc-ink-muted">
                                {assetSecondary(selectedAsset)}
                            </p>
                        </div>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary">
                            <Package className="size-4" aria-hidden="true" />
                        </span>
                    </div>
                    {brandModel && (
                        <p className="text-[12px] text-fc-ink-muted">
                            Merek/Model: {brandModel}
                        </p>
                    )}
                    {selectedAsset.status && (
                        <p className="text-[12px] text-fc-ink-muted">
                            Status aset saat ini:{' '}
                            <span className="font-semibold text-fc-ink">
                                {assetStatusLabel(selectedAsset.status)}
                            </span>
                        </p>
                    )}
                </div>
            ) : (
                <p className="rounded-lg border border-dashed border-fc-border px-3 py-5 text-center text-[12px] leading-[18px] text-fc-ink-muted">
                    Pilih aset untuk melihat ringkasan unit yang akan diajukan
                    penghapusannya.
                </p>
            )}

            <div className="rounded-lg border border-fc-border-soft bg-card p-3.5">
                <p className="flex items-center gap-1 text-[12px] font-semibold text-fc-ink">
                    Ketentuan Penghapusan
                    <InfoHint label="Info ketentuan penghapusan">
                        Aturan FR-07.6: hanya aset aktif yang dapat dihapus;
                        setelah disetujui aset berstatus Disposed dan terkunci
                        dari mutasi serta transaksi aktif.
                    </InfoHint>
                </p>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12px] leading-[18px] text-fc-ink-muted">
                    <li>Hanya aset berstatus aktif yang dapat diajukan.</li>
                    <li>
                        Satu aset hanya boleh memiliki satu pengajuan yang
                        menunggu atau disetujui.
                    </li>
                    <li>
                        Jika disetujui, status aset menjadi Disposed dan
                        terkunci dari mutasi (FR-07.6).
                    </li>
                </ul>
            </div>
        </aside>
    );
}

/**
 * Tombol ikon aksi dengan aria-label dan tooltip penjelas. Dipakai pada
 * daftar dan detail pengajuan penghapusan.
 */
export function IconActionButton({
    label,
    hint,
    icon: Icon,
    href,
    onClick,
    tone = 'neutral',
    disabled = false,
    className,
}: {
    label: string;
    hint?: string;
    icon: LucideIcon;
    href?: string;
    onClick?: () => void;
    tone?: 'neutral' | 'approve' | 'warn' | 'danger' | 'primary';
    disabled?: boolean;
    className?: string;
}) {
    const toneClass = {
        neutral:
            'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
        primary:
            'border-fc-primary/20 bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary/15',
        approve:
            'border-fc-green/25 bg-fc-green-tint text-fc-green-ink hover:bg-fc-green-tint/80',
        warn: 'border-fc-amber/25 bg-fc-amber-tint text-fc-amber-deep hover:bg-fc-amber-tint/80',
        danger: 'border-fc-red/25 bg-fc-red-tint text-fc-red-ink hover:bg-fc-red-tint/80',
    }[tone];

    const classes = cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:pointer-events-none disabled:opacity-40',
        toneClass,
        className,
    );

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                {href ? (
                    <Link href={href} aria-label={label} className={classes}>
                        <Icon className="size-4" aria-hidden="true" />
                    </Link>
                ) : (
                    <button
                        type="button"
                        onClick={onClick}
                        disabled={disabled}
                        aria-label={label}
                        className={classes}
                    >
                        <Icon className="size-4" aria-hidden="true" />
                    </button>
                )}
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-xs leading-relaxed">
                <span className="font-semibold">{label}</span>
                {hint ? (
                    <span className="mt-0.5 block opacity-90">{hint}</span>
                ) : null}
            </TooltipContent>
        </Tooltip>
    );
}
