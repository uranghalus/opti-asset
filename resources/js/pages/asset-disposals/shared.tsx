export type DisposalStatus = 'pending' | 'approved' | 'rejected';

export type DisposalAsset = {
    id: string;
    kode_asset: string | null;
    serial_number?: string | null;
    item_id?: string | null;
    item?: { id: string; name: string; code?: string | null } | null;
};

export type DisposalRecord = {
    id: number;
    asset: DisposalAsset | null;
    disposedBy: { id: number; name: string } | null;
    reason: string | null;
    disposal_date: string | null;
    status: DisposalStatus | string;
    created_at: string;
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

export const STATUS_META: Record<
    string,
    { label: string; full: string; className: string; dot: string }
> = {
    pending: {
        label: 'Menunggu',
        full: 'Menunggu Persetujuan',
        className: 'bg-fc-amber-tint text-fc-amber-deep',
        dot: 'bg-fc-amber-deep',
    },
    approved: {
        label: 'Disetujui',
        full: 'Disetujui',
        className: 'bg-fc-green-tint text-fc-green-ink',
        dot: 'bg-fc-green-ink',
    },
    rejected: {
        label: 'Ditolak',
        full: 'Ditolak',
        className: 'bg-fc-red-tint text-fc-red-ink',
        dot: 'bg-fc-red-ink',
    },
};

export function statusMeta(status: string) {
    return (
        STATUS_META[status] ?? {
            label: status,
            full: status,
            className: 'bg-fc-track text-fc-ink-muted',
            dot: 'bg-fc-ink-muted',
        }
    );
}

export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '—';
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
}

export function toDateInputValue(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    return value.slice(0, 10);
}

export function assetName(asset: DisposalAsset | null | undefined): string {
    return asset?.item?.name ?? asset?.kode_asset ?? 'Aset';
}

export function assetCode(asset: DisposalAsset | null | undefined): string {
    return asset?.kode_asset ?? asset?.item?.code ?? '—';
}
