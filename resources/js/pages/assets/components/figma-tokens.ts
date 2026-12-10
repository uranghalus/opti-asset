/**
 * Token bersama halaman Data Aset & Detail Aset (frame FigCraft `573`, `1556`,
 * `1955`, `2457`). Semua warna/spacing lewat utility `fc-*` — tanpa hex literal.
 */

export const pillBase =
    'rounded-[10px] border p-5 shadow-fc sm:p-5' as const;

/** Kartu ringkasan populasi (frame: 4 kartu, radius 10, padding 20/16). */
export const summaryTones = {
    teal: {
        card: 'border-fc-teal/15 bg-fc-teal-tint',
        label: 'text-fc-teal-ink',
        value: 'text-fc-teal-ink',
        meta: 'text-fc-teal-ink',
    },
    indigo: {
        card: 'border-fc-primary/15 bg-fc-primary-tint',
        label: 'text-fc-indigo-ink',
        value: 'text-fc-indigo-ink',
        meta: 'text-fc-indigo-ink',
    },
    sky: {
        card: 'border-fc-sky/15 bg-fc-sky-tint',
        label: 'text-fc-sky-deep',
        value: 'text-fc-sky-deep',
        meta: 'text-fc-sky-deep',
    },
    violet: {
        card: 'border-fc-violet/15 bg-fc-violet-tint',
        label: 'text-fc-violet',
        value: 'text-fc-violet',
        meta: 'text-fc-violet',
    },
    amber: {
        card: 'border-fc-amber/15 bg-fc-amber-tint',
        label: 'text-fc-amber-deep',
        value: 'text-fc-amber-deep',
        meta: 'text-fc-amber-deep',
    },
    red: {
        card: 'border-fc-red/20 bg-fc-red-tint',
        label: 'text-fc-red-deep',
        value: 'text-fc-red-deep',
        meta: 'text-fc-red-deep',
    },
    green: {
        card: 'border-fc-green/20 bg-fc-green-tint',
        label: 'text-fc-green-ink',
        value: 'text-fc-green-ink',
        meta: 'text-fc-green-ink',
    },
    neutral: {
        card: 'border-fc-border bg-fc-track',
        label: 'text-fc-ink-muted',
        value: 'text-fc-ink',
        meta: 'text-fc-ink-muted',
    },
} as const;

export type ToneName = keyof typeof summaryTones;

/** Input & select gaya frame: 44px, radius 13, putih, border `fc-border`. */
export const fieldControl =
    'h-11 w-full rounded-[13px] border border-fc-border bg-card px-3 text-[13px] text-fc-ink outline-none transition-colors duration-150 placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30' as const;

/** Tombol aksi panel (36px, radius 8, padding 8/12). */
export const actionButton =
    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40' as const;

/** Badge kecil radius 6 (24px) gaya frame. */
export const chip =
    'inline-flex h-6 items-center gap-1 rounded-md px-2 text-[12px] font-medium' as const;

/** Status siklus hidup — label + tone dari enum backend. */
export const STATUS_TONES: Record<string, ToneName> = {
    ACT: 'green',
    LOAN: 'sky',
    RPR: 'red',
    MUT: 'sky',
    DSP: 'neutral',
};

export const STATUS_LABELS: Record<string, string> = {
    ACT: 'Aktif (ACT)',
    LOAN: 'Dipinjamkan (LOAN)',
    RPR: 'Dalam Perbaikan (RPR)',
    MUT: 'Dimutasi (MUT)',
    DSP: 'Dihapus (DSP)',
};

export const CONDITION_TONES: Record<string, ToneName> = {
    Baik: 'green',
    'Rusak Ringan': 'amber',
    'Rusak Berat': 'red',
};

export const CONDITION_LABELS: Record<string, string> = {
    Baik: 'Baik',
    'Rusak Ringan': 'Rusak Ringan',
    'Rusak Berat': 'Rusak Berat',
};

export const ASSET_TYPE_TONES: Record<string, ToneName> = {
    fixed_asset: 'indigo',
    equipment: 'sky',
};

export const ASSET_TYPE_LABELS: Record<string, string> = {
    fixed_asset: 'Aktiva Tetap',
    equipment: 'Peralatan',
};

export function numId(value: number): string {
    return value.toLocaleString('id-ID');
}

export function pctId(value: number): string {
    return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

export function percentOf(part: number, total: number): number {
    return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}