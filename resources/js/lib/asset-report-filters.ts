import { ASSET_STATUSES, assetStatusLabel } from '@/lib/asset-status';

export type ReportFilterValue = string | string[];

export const FILTER_STATUS_OPTIONS = ASSET_STATUSES.map((status) => ({
    value: status.value,
    label: status.label,
}));

export const FILTER_CONDITION_OPTIONS = [
    { value: 'Baik', label: 'Baik' },
    { value: 'Rusak Ringan', label: 'Rusak Ringan' },
    { value: 'Rusak Berat', label: 'Rusak Berat' },
];

export const FILTER_ASSET_TYPE_OPTIONS = [
    { value: 'fixed_asset', label: 'Aktiva Tetap' },
    { value: 'equipment', label: 'Peralatan' },
];

export const FILTER_DEPRECIATION_OPTIONS = [
    { value: 'straight_line', label: 'Garis Lurus' },
    { value: 'declining_balance', label: 'Saldo Menurun' },
    { value: 'none', label: 'Tidak Disusutkan' },
];

export const FILTER_YES_NO_OPTIONS = [
    { value: 'yes', label: 'Ada' },
    { value: 'no', label: 'Tidak ada' },
];

/**
 * Label Indonesia untuk setiap key filter — selaras dengan
 * AssetReportController::filterSummary() di backend.
 */
export const ASSET_REPORT_FILTER_LABELS: Record<string, string> = {
    search: 'Pencarian',
    classification: 'Klasifikasi',
    kode_asset: 'Kode Aset',
    item_id: 'Item',
    brand: 'Brand',
    model: 'Model',
    serial_number: 'Serial Number',
    part_number: 'Part Number',
    has_photo: 'Foto',
    has_document: 'Dokumen',
    purchase_date_from: 'Pembelian dari',
    purchase_date_to: 'Pembelian sampai',
    purchase_price_min: 'Harga min',
    purchase_price_max: 'Harga maks',
    vendor_name: 'Vendor',
    location_id: 'Lokasi',
    department_id: 'Department',
    asset_type: 'Tipe Aset',
    acquisition_cost_min: 'Nilai perolehan min',
    acquisition_cost_max: 'Nilai perolehan maks',
    useful_life_years_min: 'Masa manfaat min',
    useful_life_years_max: 'Masa manfaat maks',
    depreciation_method: 'Metode Penyusutan',
    accumulated_depreciation_min: 'Akumulasi min',
    accumulated_depreciation_max: 'Akumulasi maks',
    has_type_override: 'Override Tipe',
    type_override_reason: 'Alasan Override',
    in_come_date_from: 'Masuk dari',
    in_come_date_to: 'Masuk sampai',
    warranty_expire_from: 'Garansi dari',
    warranty_expire_to: 'Garansi sampai',
    garansi_exp_from: 'Garansi vendor dari',
    garansi_exp_to: 'Garansi vendor sampai',
    broken_date_from: 'Rusak dari',
    broken_date_to: 'Rusak sampai',
    status: 'Status',
    condition: 'Kondisi',
    no_spb: 'No. SPB',
    document_number: 'Nomor Dokumen',
    pic: 'PIC',
    notes: 'Catatan',
};

const DATE_KEYS = new Set([
    'purchase_date_from',
    'purchase_date_to',
    'in_come_date_from',
    'in_come_date_to',
    'warranty_expire_from',
    'warranty_expire_to',
    'garansi_exp_from',
    'garansi_exp_to',
    'broken_date_from',
    'broken_date_to',
]);

const YES_NO_KEYS = new Set(['has_photo', 'has_document', 'has_type_override']);

const formatDate = (value: string): string => {
    const parsed = new Date(`${value}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
};

/**
 * Nilai filter dalam bentuk terbaca untuk chip filter aktif.
 * Filter berbasis id (item_id/location_id/department_id) diselesaikan
 * oleh pemanggil yang punya daftar master.
 */
export function formatFilterValue(
    key: string,
    value: ReportFilterValue,
): string {
    if (Array.isArray(value)) {
        return value.join(', ');
    }

    if (DATE_KEYS.has(key)) {
        return formatDate(value);
    }

    if (YES_NO_KEYS.has(key)) {
        return value === 'yes' ? 'Ada' : 'Tidak ada';
    }

    switch (key) {
        case 'status':
            return assetStatusLabel(value);
        case 'asset_type':
            return (
                FILTER_ASSET_TYPE_OPTIONS.find((o) => o.value === value)
                    ?.label ?? value
            );
        case 'depreciation_method':
            return (
                FILTER_DEPRECIATION_OPTIONS.find((o) => o.value === value)
                    ?.label ?? value
            );
        default:
            return value;
    }
}
