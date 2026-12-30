import type { ReactNode } from 'react';
import { StatusBadge, TipeBadge } from '@/lib/asset-status';
import { cn } from '@/lib/utils';

export type AssetRow = {
    id: string;
    kode_asset: string | null;
    item: { code: string | null; name: string } | null;
    brand: string | null;
    model: string | null;
    serial_number: string | null;
    part_number: string | null;
    photo_url: string[] | null;
    document_url: string[] | null;
    purchase_date: string | null;
    purchase_price: string | null;
    vendor_name: string | null;
    location: { name: string } | null;
    department: { nama_department: string } | null;
    asset_type: 'fixed_asset' | 'equipment' | null;
    acquisition_cost: string | null;
    useful_life_years: number | null;
    depreciation_method: string | null;
    accumulated_depreciation: string | null;
    type_override_reason: string | null;
    in_come_date: string | null;
    warranty_expire: string | null;
    garansi_exp: string | null;
    broken_date: string | null;
    status: string;
    condition: string | null;
    no_spb: string | null;
    document_number: string | null;
    pic: string[] | string | null;
    notes: string | null;
    asset_group?: { code: string | null; name: string } | null;
    asset_category?: { code: string | null; name: string } | null;
    asset_cluster?: { code: string | null; name: string } | null;
    asset_sub_cluster?: { code: string | null; name: string } | null;
};

export type AssetReportColumn = {
    key: string;
    label: string;
    group: string;
    align?: 'left' | 'right' | 'center';
    mono?: boolean;
    sortable?: boolean;
    /** Kolom backend yang dipakai saat sorting (default: key). */
    sortKey?: string;
    sticky?: boolean;
    render: (asset: AssetRow) => ReactNode;
};

const fmtDate = (v: string | null) => {
    if (!v) {
        return '—';
    }

    const d = new Date(`${v}T00:00:00`);

    if (Number.isNaN(d.getTime())) {
        return '—';
    }

    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

/** Umur aset: selisih tahun dari purchase_date sampai tahun berjalan. */
export const assetAgeYears = (purchaseDate: string | null): number | null => {
    if (!purchaseDate) {
        return null;
    }

    const date = new Date(`${purchaseDate}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return Math.max(0, new Date().getFullYear() - date.getFullYear());
};

const classificationPathParts = (asset: AssetRow): string[] =>
    [
        asset.asset_group?.name,
        asset.asset_category?.name,
        asset.asset_cluster?.name,
        asset.asset_sub_cluster?.name,
    ].filter((part): part is string => Boolean(part));

/** Path klasifikasi lengkap: Group › Category › Cluster › Sub-cluster. */
export const assetClassificationPath = (asset: AssetRow): string | null => {
    const parts = classificationPathParts(asset);

    return parts.length > 0 ? parts.join(' › ') : null;
};

/** Label klasifikasi paling spesifik (nama cluster/sub-cluster) untuk tabel. */
export const assetClassificationPrimary = (asset: AssetRow): string | null => {
    const parts = classificationPathParts(asset);

    return parts.at(-1) ?? null;
};

export const assetTypeLabel = (
    value: AssetRow['asset_type'],
): string | null => {
    if (value === 'fixed_asset') {
        return 'Aktiva Tetap';
    }

    if (value === 'equipment') {
        return 'Peralatan';
    }

    return null;
};

/** Normalisasi PIC: data lama bisa tersimpan sebagai string tunggal. */
export const assetPics = (
    pic: AssetRow['pic'] | undefined,
): string[] => {
    if (Array.isArray(pic)) {
        return pic.filter((value): value is string => typeof value === 'string' && value.trim() !== '');
    }

    if (typeof pic === 'string') {
        return pic.trim() !== '' ? [pic] : [];
    }

    return [];
};

const itemLabel = (asset: AssetRow): string => {
    if (!asset.item) {
        return '—';
    }

    return asset.item.code
        ? `${asset.item.code} - ${asset.item.name}`
        : asset.item.name;
};

const conditionChipFigcraft: Record<string, string> = {
    Baik: 'bg-fc-green-tint text-fc-green-ink ring-fc-green/20',
    'Rusak Ringan': 'bg-fc-amber-tint text-fc-amber-deep ring-fc-amber/20',
    'Rusak Berat': 'bg-fc-red-tint text-fc-red-deep ring-fc-red/20',
};

const ConditionLabel = ({ value }: { value: string | null }) => {
    if (!value) {
        return <span className="text-xs text-fc-ink-muted">—</span>;
    }

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
                conditionChipFigcraft[value] ??
                    'bg-fc-track text-fc-ink-muted ring-fc-border',
            )}
        >
            {value}
        </span>
    );
};

const fmtCurrency = (v: string | null) => {
    if (!v) {
        return '—';
    }

    const n = Number(v);

    if (Number.isNaN(n)) {
        return '—';
    }

    // DESIGN.md: format Indonesia tanpa spasi — Rp1.250.000
    return (
        'Rp' +
        new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(n)
    );
};

const depLabel: Record<string, string> = {
    straight_line: 'Garis Lurus',
    declining_balance: 'Saldo Menurun',
    none: 'Tidak Disusutkan',
};

const conditionChip: Record<string, string> = {
    Baik: 'bg-success/10 text-success ring-success/30',
    'Rusak Ringan': 'bg-warning/10 text-warning ring-warning/30',
    'Rusak Berat': 'bg-destructive/10 text-destructive ring-destructive/30',
};

/**
 * Urutan kolom kanonik — harus sama persis dengan
 * AssetReportExporter::COLUMNS (backend) agar tabel, XLSX, PDF,
 * dan halaman print selalu konsisten.
 */
export const ASSET_REPORT_COLUMNS: AssetReportColumn[] = [
    // Item Aset
    {
        key: 'kode_asset',
        label: 'Kode Aset',
        group: 'Item Aset',
        align: 'left',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono tabular-nums">
                {a.kode_asset ?? '—'}
            </span>
        ),
    },
    {
        key: 'item',
        label: 'Item',
        group: 'Item Aset',
        render: (a) => {
            if (!a.item) {
                return '—';
            }

            const code = a.item.code ? `${a.item.code} - ` : '';

            return (
                <span>
                    {code}
                    {a.item.name}
                </span>
            );
        },
    },
    // Informasi Produk
    {
        key: 'brand',
        label: 'Brand',
        group: 'Informasi Produk',
        sortable: true,
        render: (a) => a.brand ?? '—',
    },
    {
        key: 'model',
        label: 'Model',
        group: 'Informasi Produk',
        sortable: true,
        render: (a) => a.model ?? '—',
    },
    {
        key: 'serial_number',
        label: 'Serial Number',
        group: 'Informasi Produk',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono">{a.serial_number ?? '—'}</span>
        ),
    },
    {
        key: 'part_number',
        label: 'Part Number',
        group: 'Informasi Produk',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono">{a.part_number ?? '—'}</span>
        ),
    },
    // Foto & Dokumen
    {
        key: 'photo_url',
        label: 'Foto Aset',
        group: 'Foto & Dokumen',
        align: 'center',
        render: (a) => (a.photo_url && a.photo_url.length > 0 ? 'Ya' : 'Tidak'),
    },
    {
        key: 'document_url',
        label: 'Dokumen Pendukung',
        group: 'Foto & Dokumen',
        align: 'center',
        render: (a) =>
            a.document_url && a.document_url.length > 0 ? 'Ya' : 'Tidak',
    },
    // Pembelian & Penempatan
    {
        key: 'purchase_date',
        label: 'Tanggal Pembelian',
        group: 'Pembelian & Penempatan',
        sortable: true,
        render: (a) => fmtDate(a.purchase_date),
    },
    {
        key: 'purchase_price',
        label: 'Harga Pembelian',
        group: 'Pembelian & Penempatan',
        align: 'right',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono tabular-nums">
                {fmtCurrency(a.purchase_price)}
            </span>
        ),
    },
    {
        key: 'vendor_name',
        label: 'Vendor',
        group: 'Pembelian & Penempatan',
        sortable: true,
        render: (a) => a.vendor_name ?? '—',
    },
    {
        key: 'location',
        label: 'Lokasi',
        group: 'Pembelian & Penempatan',
        render: (a) => a.location?.name ?? '—',
    },
    {
        key: 'department',
        label: 'Department',
        group: 'Pembelian & Penempatan',
        render: (a) => a.department?.nama_department ?? '—',
    },
    // Tipe Aset & Data Akuntansi
    {
        key: 'asset_type',
        label: 'Tipe Aset',
        group: 'Tipe Aset & Data Akuntansi',
        sortable: true,
        render: (a) => <TipeBadge value={a.asset_type} />,
    },
    {
        key: 'acquisition_cost',
        label: 'Nilai Perolehan',
        group: 'Tipe Aset & Data Akuntansi',
        align: 'right',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono tabular-nums">
                {fmtCurrency(a.acquisition_cost)}
            </span>
        ),
    },
    {
        key: 'useful_life_years',
        label: 'Masa Manfaat (Tahun)',
        group: 'Tipe Aset & Data Akuntansi',
        align: 'right',
        mono: true,
        sortable: true,
        render: (a) =>
            a.useful_life_years != null ? `${a.useful_life_years} thn` : '—',
    },
    {
        key: 'depreciation_method',
        label: 'Metode Penyusutan',
        group: 'Tipe Aset & Data Akuntansi',
        sortable: true,
        render: (a) =>
            depLabel[a.depreciation_method ?? ''] ??
            a.depreciation_method ??
            '—',
    },
    {
        key: 'accumulated_depreciation',
        label: 'Akumulasi Penyusutan',
        group: 'Tipe Aset & Data Akuntansi',
        align: 'right',
        mono: true,
        sortable: true,
        render: (a) => (
            <span className="font-mono tabular-nums">
                {fmtCurrency(a.accumulated_depreciation)}
            </span>
        ),
    },
    {
        key: 'type_override_reason',
        label: 'Alasan Override Tipe',
        group: 'Tipe Aset & Data Akuntansi',
        render: (a) => {
            if (!a.type_override_reason) {
                return '—';
            }

            return (
                <span
                    title={a.type_override_reason}
                    className="block max-w-[240px] truncate"
                >
                    {a.type_override_reason}
                </span>
            );
        },
    },
    // Garansi & Siklus Hidup
    {
        key: 'in_come_date',
        label: 'Tanggal Masuk',
        group: 'Garansi & Siklus Hidup',
        sortable: true,
        render: (a) => fmtDate(a.in_come_date),
    },
    {
        key: 'warranty_expire',
        label: 'Masa Garansi (habis)',
        group: 'Garansi & Siklus Hidup',
        sortable: true,
        render: (a) => fmtDate(a.warranty_expire),
    },
    {
        key: 'garansi_exp',
        label: 'Garansi Vendor (habis)',
        group: 'Garansi & Siklus Hidup',
        sortable: true,
        render: (a) => fmtDate(a.garansi_exp),
    },
    {
        key: 'broken_date',
        label: 'Tanggal Rusak',
        group: 'Garansi & Siklus Hidup',
        sortable: true,
        render: (a) => fmtDate(a.broken_date),
    },
    // Status & Kondisi
    {
        key: 'status',
        label: 'Status',
        group: 'Status & Kondisi',
        sortable: true,
        render: (a) => <StatusBadge value={a.status} />,
    },
    {
        key: 'condition',
        label: 'Kondisi',
        group: 'Status & Kondisi',
        sortable: true,
        render: (a) => {
            if (!a.condition) {
                return '—';
            }

            return (
                <span
                    className={cn(
                        'inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                        conditionChip[a.condition] ??
                            'bg-surface-sunken text-muted-foreground ring-border',
                    )}
                >
                    {a.condition}
                </span>
            );
        },
    },
    // Dokumen & Penanggung Jawab
    {
        key: 'no_spb',
        label: 'No. SPB',
        group: 'Dokumen & Penanggung Jawab',
        sortable: true,
        render: (a) => <span className="font-mono">{a.no_spb ?? '—'}</span>,
    },
    {
        key: 'document_number',
        label: 'Nomor Dokumen',
        group: 'Dokumen & Penanggung Jawab',
        sortable: true,
        render: (a) => (
            <span className="font-mono">{a.document_number ?? '—'}</span>
        ),
    },
    {
        key: 'pic',
        label: 'PIC',
        group: 'Dokumen & Penanggung Jawab',
        render: (a) => {
            const pics = assetPics(a.pic);

            if (pics.length === 0) {
                return '—';
            }

            const txt = pics.join(', ');

            return (
                <span title={txt} className="block max-w-[200px] truncate">
                    {txt}
                </span>
            );
        },
    },
    // Catatan Tambahan
    {
        key: 'notes',
        label: 'Catatan',
        group: 'Catatan Tambahan',
        render: (a) => {
            if (!a.notes) {
                return '—';
            }

            return (
                <span
                    title={a.notes}
                    className="line-clamp-2 block max-w-[320px]"
                >
                    {a.notes}
                </span>
            );
        },
    },
];

/** Enam kolom gabungan default (frame FigCraft Laporan Data Aset). */
export const ASSET_REPORT_COMPACT_COLUMNS: AssetReportColumn[] = [
    {
        key: 'ringkas_kode_nama',
        label: 'Kode & Nama Aset',
        group: 'Tampilan Ringkas',
        sticky: true,
        sortable: true,
        sortKey: 'kode_asset',
        render: (a) => (
            <div className="min-w-0">
                <span className="block font-mono text-xs font-semibold text-fc-indigo-ink tabular-nums">
                    {a.kode_asset ?? '—'}
                </span>
                <p
                    title={itemLabel(a)}
                    className="mt-0.5 truncate text-[13px] leading-[18px] font-semibold text-fc-ink"
                >
                    {itemLabel(a)}
                </p>
            </div>
        ),
    },
    {
        key: 'ringkas_tipe_klasifikasi',
        label: 'Tipe & Klasifikasi',
        group: 'Tampilan Ringkas',
        sortable: true,
        sortKey: 'asset_type',
        render: (a) => {
            const classification = assetClassificationPrimary(a);
            const fullPath = assetClassificationPath(a);

            return (
                <div className="min-w-0">
                    <span className="block text-[13px] leading-[18px] text-fc-ink">
                        {assetTypeLabel(a.asset_type) ?? '—'}
                    </span>
                    <span
                        title={fullPath ?? undefined}
                        className="mt-0.5 block max-w-[170px] truncate text-xs leading-4 font-medium text-fc-ink-muted"
                    >
                        {classification ?? 'Tanpa klasifikasi'}
                    </span>
                </div>
            );
        },
    },
    {
        key: 'ringkas_merek_seri',
        label: 'Merek & No. Seri',
        group: 'Tampilan Ringkas',
        sortable: true,
        sortKey: 'brand',
        render: (a) => {
            const brandModel =
                [a.brand, a.model].filter(Boolean).join(' · ') || '—';

            return (
                <div className="min-w-0">
                    <span
                        title={brandModel}
                        className="block max-w-[180px] truncate text-[13px] leading-[18px] text-fc-ink"
                    >
                        {brandModel}
                    </span>
                    <span
                        title={a.serial_number ?? undefined}
                        className="mt-0.5 block max-w-[180px] truncate font-mono text-xs leading-4 font-medium text-fc-ink-muted tabular-nums"
                    >
                        SN: {a.serial_number ?? '—'}
                    </span>
                </div>
            );
        },
    },
    {
        key: 'ringkas_perolehan_umur',
        label: 'Perolehan & Umur',
        group: 'Tampilan Ringkas',
        sortable: true,
        sortKey: 'purchase_date',
        render: (a) => {
            const age = assetAgeYears(a.purchase_date);

            return (
                <div className="min-w-0">
                    <span className="block text-[13px] leading-[18px] whitespace-nowrap text-fc-ink">
                        {fmtDate(a.purchase_date)}
                    </span>
                    <span className="mt-0.5 block text-xs leading-4 font-medium whitespace-nowrap text-fc-ink-muted">
                        Umur: {age !== null ? `${age} Tahun` : '—'}
                    </span>
                </div>
            );
        },
    },
    {
        key: 'ringkas_lokasi_pic',
        label: 'Lokasi & PIC',
        group: 'Tampilan Ringkas',
        render: (a) => {
            const picList = assetPics(a.pic);
            const pics = picList.length > 0 ? picList.join(', ') : '—';

            return (
                <div className="min-w-0">
                    <span
                        title={a.location?.name ?? undefined}
                        className="block max-w-[160px] truncate text-[13px] leading-[18px] text-fc-ink"
                    >
                        {a.location?.name ?? '—'}
                    </span>
                    <span
                        title={pics}
                        className="mt-0.5 block max-w-[160px] truncate text-xs leading-4 font-medium text-fc-ink-muted"
                    >
                        PIC: {pics}
                    </span>
                </div>
            );
        },
    },
    {
        key: 'ringkas_status_kondisi',
        label: 'Status & Kondisi',
        group: 'Tampilan Ringkas',
        sortable: true,
        sortKey: 'status',
        render: (a) => (
            <div className="flex flex-col items-start gap-1">
                <StatusBadge value={a.status} />
                <ConditionLabel value={a.condition} />
            </div>
        ),
    },
];

export const ASSET_REPORT_ALL_COLUMNS: AssetReportColumn[] = [
    ...ASSET_REPORT_COMPACT_COLUMNS,
    ...ASSET_REPORT_COLUMNS,
];

export const ASSET_REPORT_COLUMN_KEYS = ASSET_REPORT_ALL_COLUMNS.map(
    (c) => c.key,
);

export const ASSET_REPORT_COMPACT_COLUMN_KEYS = ASSET_REPORT_COMPACT_COLUMNS.map(
    (c) => c.key,
);

/** Pemetaan kolom ringkas → kolom kanonik exporter (untuk ekspor & cetak). */
const COMPACT_EXPORT_MAP: Record<string, string[]> = {
    ringkas_kode_nama: ['kode_asset', 'item'],
    ringkas_tipe_klasifikasi: ['asset_type'],
    ringkas_merek_seri: ['brand', 'model', 'serial_number'],
    ringkas_perolehan_umur: ['purchase_date'],
    ringkas_lokasi_pic: ['location', 'pic'],
    ringkas_status_kondisi: ['status', 'condition'],
};

/**
 * Default tampilan tabel: 6 kolom gabungan ringkas.
 * Kolom individual tetap tersedia lewat column picker.
 */
export const DEFAULT_COLUMN_KEYS = [...ASSET_REPORT_COMPACT_COLUMN_KEYS];

/** Default kolom ekspor kompatibel backend (11 kolom inti). */
export const DEFAULT_EXPORT_COLUMN_KEYS = [
    'kode_asset',
    'item',
    'brand',
    'model',
    'serial_number',
    'status',
    'condition',
    'location',
    'department',
    'purchase_date',
    'purchase_price',
];

/**
 * Terjemahkan pilihan kolom tampilan (boleh gabungan ringkas) menjadi
 * key kanonik yang diterima AssetReportExporter, urut kanonik.
 */
export function resolveExportColumns(columns: string[]): string[] {
    const requested = new Set<string>();

    for (const key of columns) {
        const mapped = COMPACT_EXPORT_MAP[key];

        if (mapped) {
            mapped.forEach((item) => requested.add(item));
            continue;
        }

        requested.add(key);
    }

    const ordered = ASSET_REPORT_COLUMNS.map((c) => c.key).filter((key) =>
        requested.has(key),
    );

    return ordered.length > 0 ? ordered : [...DEFAULT_EXPORT_COLUMN_KEYS];
}

/** v3: default 6 kolom gabungan ringkas. */
export const LOCAL_STORAGE_KEY = 'asset-report:columns:v3';
