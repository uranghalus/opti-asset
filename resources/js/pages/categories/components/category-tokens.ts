import type { LucideIcon } from 'lucide-react';
import { Boxes, FolderTree, Layers, Tags } from 'lucide-react';

import type { ClassificationLevel } from './types';

/** Konstanta query-string halaman Master Kategori (frame FigCraft 28080/28590). */

export const CATALOG_PARTIAL_PROPS = ['categories', 'stats', 'level_counts', 'groups', 'filters'] as const;

export const PER_PAGE_OPTIONS = [8, 16, 32];

export const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'name', label: 'Nama (A–Z)' },
    { value: '-name', label: 'Nama (Z–A)' },
    { value: 'code', label: 'Kode (A–Z)' },
    { value: '-code', label: 'Kode (Z–A)' },
] as const;

export const STATUS_OPTIONS = [
    { value: '', label: 'Semua status' },
    { value: 'used', label: 'Dipakai item' },
    { value: 'unused', label: 'Belum dipakai' },
] as const;

export const LEVEL_LABELS: Record<ClassificationLevel, string> = {
    GROUP: 'Golongan',
    CATEGORY: 'Kategori',
    CLUSTER: 'Cluster',
    SUBCLUSTER: 'Sub Cluster',
};

export const LEVEL_PILL_LABELS: Record<ClassificationLevel, string> = {
    GROUP: 'Golongan',
    CATEGORY: 'Kategori',
    CLUSTER: 'Cluster',
    SUBCLUSTER: 'Sub Cluster',
};

export const LEVEL_ICONS: Record<ClassificationLevel, LucideIcon> = {
    GROUP: Layers,
    CATEGORY: Tags,
    CLUSTER: FolderTree,
    SUBCLUSTER: Boxes,
};

export const LEVEL_ORDER: ClassificationLevel[] = ['GROUP', 'CATEGORY', 'CLUSTER', 'SUBCLUSTER'];

/** Tanggal format Indonesia (mis. 16 Des 2026). */
export function formatDateId(value: string): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}
