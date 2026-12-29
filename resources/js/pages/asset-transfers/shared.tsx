export type FlowKey = 'department' | 'division';

export type AssetOption = {
    id: string;
    kode_asset: string | null;
    serial_number: string | null;
    brand: string | null;
    model: string | null;
    status?: string | null;
    condition?: string | null;
    location_id?: string | null;
    department_id?: string | null;
    assigned_user_id?: string | null;
};

export type LocationOption = {
    id: string;
    name: string;
};

export type DepartmentOption = {
    id_department: string;
    nama_department: string;
};

export type EmployeeOption = {
    id_employee: string;
    nama_employee: string;
};

export type TenantOption = {
    id: string;
    code: string | null;
    name: string;
};

export type TransferRecord = {
    id: string;
    to_tenant_id: string | null;
    asset_id: string;
    to_asset_id: string | null;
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
    flow_type: FlowKey;
    asset: AssetOption | null;
    to_asset: AssetOption | null;
    to_tenant: TenantOption | null;
    from_location: LocationOption | null;
    to_location: LocationOption | null;
    from_department: DepartmentOption | null;
    to_department: DepartmentOption | null;
    from_employee: EmployeeOption | null;
    to_employee: EmployeeOption | null;
    requester: { id: string; name: string; email?: string | null } | null;
    approver: { id: string; name: string; email?: string | null } | null;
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

export const FLOW_META: Record<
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

export const ASSET_STATUS_LABELS: Record<string, string> = {
    ACT: 'Aktif',
    LOAN: 'Dipinjamkan',
    RPR: 'Dalam Perbaikan',
    MUT: 'Dimutasi',
    DSP: 'Dihapus',
};

export const CONDITION_META: Record<
    string,
    { label: string; className: string }
> = {
    Baik: {
        label: 'Baik',
        className: 'bg-fc-green-tint text-fc-green-ink',
    },
    'Rusak Ringan': {
        label: 'Rusak Ringan',
        className: 'bg-fc-amber-tint text-fc-amber-deep',
    },
    'Rusak Berat': {
        label: 'Rusak Berat',
        className: 'bg-fc-red-tint text-fc-red-ink',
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

export function flowMeta(flow: FlowKey | string) {
    return FLOW_META[flow as FlowKey] ?? FLOW_META.division;
}

export function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatNumber(value: number): string {
    return value.toLocaleString('id-ID');
}

export function assetName(asset: AssetOption | null | undefined): string {
    if (!asset) {
        return 'Tanpa nama aset';
    }

    const name = [asset.brand, asset.model].filter(Boolean).join(' ');

    return name || asset.kode_asset || asset.serial_number || 'Tanpa nama aset';
}

export function assetCode(asset: AssetOption | null | undefined): string {
    return asset?.kode_asset ?? asset?.serial_number ?? '—';
}

export function assetStatusLabel(status: string | null | undefined): string {
    if (!status) {
        return 'Tidak dicatat';
    }

    return ASSET_STATUS_LABELS[status] ?? status;
}

export function originLabel(transfer: TransferRecord): string {
    return (
        transfer.from_location?.name ??
        transfer.from_department?.nama_department ??
        '—'
    );
}

export function destinationLabel(transfer: TransferRecord): string {
    return (
        transfer.to_location?.name ??
        transfer.to_department?.nama_department ??
        '—'
    );
}

export function isCrossTenantTransfer(transfer: TransferRecord): boolean {
    return Boolean(transfer.to_tenant_id && transfer.to_tenant);
}

export function picFrom(transfer: TransferRecord): string {
    return (
        transfer.from_employee?.nama_employee ?? transfer.requester?.name ?? '—'
    );
}

export function picTo(transfer: TransferRecord): string {
    return transfer.to_employee?.nama_employee ?? '—';
}
