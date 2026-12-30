import { numId } from '@/pages/assets/components/figma-tokens';

export type ActivityLogChange = {
    old?: unknown;
    new?: unknown;
};

export type ActivityLogEntry = {
    id: string;
    user_id?: string | number | null;
    user_name: string | null;
    user_role: string | null;
    action: string;
    subject_type: string;
    subject_id?: string | null;
    subject_label: string | null;
    properties: Record<string, ActivityLogChange> | null;
    created_at: string;
};

export type AuditLogSummary = {
    total_today: number;
    created_today: number;
    updated_today: number;
    deleted_today: number;
};

export type AuditLogFilters = {
    search: string;
    action: string;
    type: string;
};

export type PaginatedAuditLogs = {
    data: ActivityLogEntry[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type AuditLogPageProps = {
    logs: PaginatedAuditLogs;
    filters: AuditLogFilters;
    summary: AuditLogSummary;
    types: string[];
    tenant?: {
        code?: string | number;
        name?: string;
    } | null;
};

export const ACTION_LABELS: Record<string, string> = {
    created: 'Tambah Data',
    updated: 'Ubah Data',
    deleted: 'Hapus / Disposal',
};

export const COMPACT_ACTION_LABELS: Record<string, string> = {
    created: 'Tambah',
    updated: 'Ubah',
    deleted: 'Hapus',
};

export const ACTION_BADGE_TONES: Record<string, string> = {
    created: 'bg-fc-teal-tint text-fc-teal-ink',
    updated: 'bg-fc-amber-tint text-fc-amber-deep',
    deleted: 'bg-fc-red-tint text-fc-red-deep',
};

export const ACTION_FALLBACK_TONE = 'bg-fc-track text-fc-ink-muted';

export const ACTION_FILTER_OPTIONS = [
    { value: 'created', label: 'Tambah Data' },
    { value: 'updated', label: 'Ubah Data' },
    { value: 'deleted', label: 'Hapus / Disposal' },
];

const MODULE_LABELS: Record<string, string> = {
    Asset: 'Aset',
    Item: 'Item',
    Location: 'Lokasi',
    Category: 'Kategori',
    AssetGroup: 'Golongan',
    AssetCategory: 'Kategori Aset',
    AssetCluster: 'Cluster',
    AssetSubCluster: 'Sub Cluster',
    CapitalizationThreshold: 'Batas Kapitalisasi',
    AssetTransfer: 'Mutasi',
    AssetDisposal: 'Disposal',
    StockOpname: 'Opname',
};

const ROLE_LABELS: Record<string, string> = {
    'super-admin': 'Super Admin',
    administrator: 'Admin Aset',
    manager: 'Manajer Aset',
    'staff-asset': 'Staf Aset',
    akunting: 'Akunting',
    guest: 'Tamu',
};

const FIELD_LABELS: Record<string, string> = {
    kode_asset: 'Kode Aset',
    name: 'Nama',
    brand: 'Merek',
    model: 'Model',
    serial_number: 'Nomor Seri',
    status: 'Status',
    condition: 'Kondisi',
    location_id: 'Lokasi',
    department_id: 'Departemen',
    assigned_user_id: 'Pengguna',
    asset_group_id: 'Golongan',
    asset_category_id: 'Kategori Aset',
    asset_cluster_id: 'Cluster',
    asset_sub_cluster_id: 'Sub Cluster',
    purchase_date: 'Tanggal Pembelian',
    purchase_price: 'Harga Pembelian',
    acquisition_cost: 'Nilai Perolehan',
    notes: 'Catatan',
    is_active: 'Status Aktif',
};

export function moduleLabel(type: string): string {
    return MODULE_LABELS[type] ?? type.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

export function roleLabel(role: string | null): string | null {
    if (!role) {
        return null;
    }

    return ROLE_LABELS[role] ?? role;
}

export function actionLabel(action: string, compact = false): string {
    return (compact ? COMPACT_ACTION_LABELS : ACTION_LABELS)[action] ?? action;
}

export function fieldLabel(field: string): string {
    return (
        FIELD_LABELS[field] ??
        field
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
}

export function formatValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    if (typeof value === 'boolean') {
        return value ? 'Ya' : 'Tidak';
    }

    if (typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }

    return String(value);
}

export type DetailEntry = {
    field: string;
    label: string;
    oldValue: string;
    newValue: string;
};

export function detailEntries(log: ActivityLogEntry): DetailEntry[] {
    return Object.entries(log.properties ?? {}).map(([field, change]) => ({
        field,
        label: fieldLabel(field),
        oldValue: formatValue(change?.old),
        newValue: formatValue(change?.new),
    }));
}

export function detailFallback(log: ActivityLogEntry): string {
    if (log.action === 'created') {
        return 'Data baru ditambahkan';
    }

    if (log.action === 'deleted') {
        return 'Data dihapus';
    }

    return 'Tidak ada detail perubahan';
}

export function formatDateTime(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    const datePart = date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
    const timePart = date
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        })
        .replace(/\./g, ':');

    return `${datePart} · ${timePart}`;
}

export function auditRangeLabel(
    from: number | null,
    to: number | null,
    total: number,
): string {
    if (total > 0 && from !== null && to !== null) {
        return `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} aktivitas`;
    }

    return `Menampilkan 0 dari ${numId(total)} aktivitas`;
}
