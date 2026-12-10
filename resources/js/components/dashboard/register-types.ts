/**
 * Kontrak data & util bersama untuk blok dashboard (`@/components/dashboard/*`).
 *
 * Nama prop dan bentuk data di sini WAJIB sama dengan payload
 * `DashboardController@__invoke` — jangan diubah tanpa memperbarui backend.
 */

export type AssetByStatus = {
    ACT: number;
    LOAN: number;
    RPR: number;
    MUT: number;
    DSP: number;
};

export type Stats = {
    total_assets: number;
    created_this_month: number;
    fixed_asset_count: number;
    equipment_count: number;
    asset_by_status: AssetByStatus;
    pending_transfers: number;
    pending_disposals: number;
};

export type ClassificationSlice = {
    name: string;
    count: number;
    tipe?: string | null;
};

export type AssetTypeSlice = {
    type: string;
    label: string;
    count: number;
    value: string;
    book_value: string;
};

export type ConditionSlice = {
    condition: string;
    count: number;
};

export type NeedsAction = {
    rusak_berat: number;
    warranty_due: number;
    total: number;
};

export type LoanedAsset = {
    id: string;
    kode_asset: string | null;
    name: string | null;
    location: string | null;
    pic: string | null;
    since: string | null;
};

export type PriorityItem = {
    id: string;
    title: string;
    subtitle: string;
    tag: string;
    tone: 'danger' | 'warning';
};

/** Baris persetujuan mutasi yang masih `pending`. */
export type PendingTransferRow = {
    id: string;
    asset_kode: string;
    asset_name: string | null;
    from: string;
    to: string;
    date: string;
};

export type WarrantyAsset = {
    id: string;
    kode_asset: string | null;
    name: string | null;
    brand: string | null;
    model: string | null;
    asset_type: string | null;
    asset_type_label: string;
    location: string | null;
    condition: string | null;
    warranty_expire: string;
    days_until: number;
};

export type WarrantyAlerts = {
    expired: number;
    expiring_soon: number;
    expiring_30: number;
    assets: WarrantyAsset[];
};

/**
 * Ringkasan sesi stock opname. Saat ini modul opname belum ada di backend,
 * jadi controller selalu mengirim `null` — bentuk ini disiapkan agar kartu
 * bisa menampilkan data nyata begitu modul tersedia tanpa mengubah kontrak.
 */
export type StockOpnameSummary = {
    session_name: string;
    status: string;
    scanned: number;
    total: number;
    matched: number;
    unscanned: number;
    discrepancy: number;
};

export type DashboardPageProps = {
    tenant?: { code: string; name?: string } | null;
    stats: Stats;
    asset_by_classification: ClassificationSlice[];
    asset_by_type: AssetTypeSlice[];
    condition_breakdown: ConditionSlice[];
    needs_action: NeedsAction;
    loaned_assets: LoanedAsset[];
    priority_items: PriorityItem[];
    pending_transfer_rows: PendingTransferRow[];
    warranty_alerts: WarrantyAlerts;
    stock_opname: StockOpnameSummary | null;
};

/* ------------------------------------------------------------------ */
/* Formatter (id-ID) — semua aman terhadap null/NaN                   */
/* ------------------------------------------------------------------ */

/** Bilangan bulat dengan pemisah ribuan id-ID (aman untuk null/NaN). */
export function num(value: number | null | undefined): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return '0';
    }

    return Math.round(value).toLocaleString('id-ID');
}

/** Persen aman: total 0 tidak pernah menghasilkan NaN. */
export function pct(part: number | null | undefined, total: number): number {
    if (!part || !total || total <= 0) {
        return 0;
    }

    return Math.round((part / total) * 100);
}

/**
 * Persentase bulat untuk satu rangkaian nilai, memakai metode largest
 * remainder supaya baris selalu berjumlah tepat sama dengan porsinya
 * (tidak pernah 101% / 102% karena pembulatan terpisah).
 */
export function share(values: number[], total: number): number[] {
    if (!total || total <= 0) {
        return values.map(() => 0);
    }

    const positive = values.map((value) => (value > 0 ? value : 0));
    const sum = positive.reduce((carry, value) => carry + value, 0);

    if (sum <= 0) {
        return values.map(() => 0);
    }

    const target = Math.min(100, Math.round((sum / total) * 100));
    const raw = positive.map((value) => (value / total) * 100);
    const result = raw.map((value) => Math.floor(value));
    let remainder = target - result.reduce((carry, value) => carry + value, 0);

    const order = raw
        .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
        .filter((entry) => positive[entry.index] > 0)
        .sort((a, b) => b.fraction - a.fraction);

    let cursor = 0;

    while (remainder > 0 && order.length > 0) {
        result[order[cursor % order.length].index] += 1;
        remainder -= 1;
        cursor += 1;
    }

    return result;
}

/** Format nilai uang ringkas (id-ID). `null` bila bukan angka valid. */
export function money(
    value: string | number | null | undefined,
): string | null {
    const numeric = typeof value === 'string' ? Number(value) : value;

    if (numeric === null || numeric === undefined || Number.isNaN(numeric)) {
        return null;
    }

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(numeric);
}

/** `30 Nov 2026`. */
export function dueDate(iso: string | null | undefined): string {
    if (!iso) {
        return '—';
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}
