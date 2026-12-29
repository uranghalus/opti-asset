import {
    Armchair,
    Boxes,
    Car,
    Cog,
    Laptop,
    Package,
    Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { numId } from '@/pages/assets/components/figma-tokens';

import type { GroupFacet, ItemRecord } from './types';

export { numId };
export { summaryTones } from '@/pages/assets/components/figma-tokens';

export type ItemTone =
    | 'sky'
    | 'teal'
    | 'violet'
    | 'amber'
    | 'green'
    | 'red'
    | 'indigo'
    | 'neutral';

/**
 * Warna aksen per group klasifikasi mengikuti urutan taksonomi tenant (frame
 * FigCraft: Elektronik & IT sky, Mesin & Utilitas teal, Kendaraan violet,
 * Furnitur amber). Group di luar urutan memakai siklus warna yang sama;
 * item tanpa klasifikasi memakai nada netral.
 */
export const GROUP_TONE_ORDER: ItemTone[] = [
    'sky',
    'teal',
    'violet',
    'amber',
    'green',
    'red',
    'indigo',
];

export const TONE_CHIP: Record<ItemTone, string> = {
    sky: 'bg-fc-sky-tint text-fc-sky-deep',
    teal: 'bg-fc-teal-tint text-fc-teal-ink',
    violet: 'bg-fc-violet-tint text-fc-violet-ink',
    amber: 'bg-fc-amber-tint text-fc-amber-deep',
    green: 'bg-fc-green-tint text-fc-green-ink',
    red: 'bg-fc-red-tint text-fc-red-deep',
    indigo: 'bg-fc-primary-tint text-fc-indigo-ink',
    neutral: 'bg-fc-track text-fc-ink-muted',
};

export const TONE_TILE: Record<ItemTone, string> = {
    sky: 'bg-fc-sky-tint text-fc-sky',
    teal: 'bg-fc-teal-tint text-fc-teal',
    violet: 'bg-fc-violet-tint text-fc-violet',
    amber: 'bg-fc-amber-tint text-fc-amber',
    green: 'bg-fc-green-tint text-fc-green',
    red: 'bg-fc-red-tint text-fc-red',
    indigo: 'bg-fc-primary-tint text-fc-primary',
    neutral: 'bg-fc-track text-fc-ink-muted',
};

export const GROUP_ICONS: Record<ItemTone, LucideIcon> = {
    sky: Laptop,
    teal: Cog,
    violet: Car,
    amber: Armchair,
    green: Boxes,
    red: Wrench,
    indigo: Package,
    neutral: Package,
};

export function buildGroupTones(groups: GroupFacet[]): Map<string, ItemTone> {
    const tones = new Map<string, ItemTone>();
    let index = 0;

    for (const group of groups) {
        if (group.id === 'none') {
            continue;
        }

        tones.set(
            group.id,
            GROUP_TONE_ORDER[index % GROUP_TONE_ORDER.length],
        );
        index += 1;
    }

    return tones;
}

export function itemTone(
    item: Pick<ItemRecord, 'classification'>,
    tones: Map<string, ItemTone>,
): ItemTone {
    const groupId = item.classification?.group_id;

    return groupId ? (tones.get(groupId) ?? 'neutral') : 'neutral';
}

export const USAGE_LABELS = {
    used: 'Digunakan',
    unused: 'Belum dipakai',
} as const;

export const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (A–Z)' },
    { value: '-name', label: 'Nama (Z–A)' },
    { value: 'code', label: 'Kode (A–Z)' },
    { value: '-code', label: 'Kode (Z–A)' },
];

export const AGE_OPTIONS = [
    { value: '', label: 'Semua Umur' },
    { value: '<=4', label: '≤ 4 Tahun' },
    { value: '5-8', label: '5–8 Tahun' },
    { value: '>8', label: '> 8 Tahun' },
    { value: 'none', label: 'Belum diisi' },
];

export const USAGE_OPTIONS = [
    { value: '', label: 'Semua Status' },
    { value: 'used', label: 'Digunakan' },
    { value: 'unused', label: 'Belum dipakai' },
];

export const PER_PAGE_OPTIONS = [8, 16, 32];

/** Label meta merek/model (mis. "Merek: Apple · 18GB/512GB"). */
export function brandModelLabel(
    item: Pick<ItemRecord, 'brand' | 'model'>,
): string | null {
    const brand = item.brand?.trim();
    const model = item.model?.trim();

    if (brand && model) {
        return `Merek: ${brand} · ${model}`;
    }

    if (brand) {
        return `Merek: ${brand}`;
    }

    if (model) {
        return `Tipe: ${model}`;
    }

    return null;
}

/** Nilai merek + model tanpa prefiks label (untuk kartu mobile). */
export function brandModelMeta(
    item: Pick<ItemRecord, 'brand' | 'model'>,
): string | null {
    const parts = [item.brand?.trim(), item.model?.trim()].filter(
        (part): part is string => Boolean(part),
    );

    return parts.length > 0 ? parts.join(' · ') : null;
}

export function usefulLifeLabel(years: number | null): string | null {
    return years !== null && years !== undefined ? `${years} Thn` : null;
}

export function classificationLabel(
    item: Pick<ItemRecord, 'classification' | 'category'>,
): string {
    return (
        item.classification?.path ??
        item.classification?.category_name ??
        item.category?.name ??
        'Tanpa klasifikasi'
    );
}

/** Klik-pill kecil tetap punya area sentuh 44px lewat pseudo-element. */
export const compactHitArea =
    "relative after:absolute after:-inset-x-0.5 after:-inset-y-[11px] after:content-['']" as const;
