import { cn } from '@/lib/utils';

import {
    GROUP_ICONS,
    TONE_CHIP,
    TONE_TILE,
    classificationLabel,
} from './item-tokens';
import type { ItemTone } from './item-tokens';
import type { ItemRecord } from './types';

/**
 * Status penggunaan item: titik + teks (bukan hanya warna) supaya tetap
 * terbaca tanpa persepsi warna. `is_used` dihitung server dari populasi aset.
 */
export function ItemStatusPill({
    isUsed,
    className,
}: {
    isUsed: boolean;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center gap-[4px] rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                isUsed
                    ? 'bg-fc-green-tint text-fc-green-ink'
                    : 'bg-fc-track text-fc-ink-muted',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    isUsed ? 'bg-fc-green-ink' : 'bg-fc-neutral',
                )}
            />
            {isUsed ? 'Digunakan' : 'Belum dipakai'}
        </span>
    );
}

/** Chip klasifikasi (group › kategori) dengan warna aksen group. */
export function ItemClassificationChip({
    item,
    tone,
    className,
}: {
    item: Pick<ItemRecord, 'classification' | 'category'>;
    tone: ItemTone;
    className?: string;
}) {
    const label = classificationLabel(item);

    return (
        <span
            title={label}
            className={cn(
                'inline-flex h-[22px] max-w-full items-center truncate rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                TONE_CHIP[tone],
                className,
            )}
        >
            <span className="truncate">{label}</span>
        </span>
    );
}

/** Tile ikon 32/36px sesuai aksen group klasifikasi item. */
export function ItemGroupTile({
    tone,
    size = 'md',
    className,
}: {
    tone: ItemTone;
    size?: 'md' | 'lg';
    className?: string;
}) {
    const Icon = GROUP_ICONS[tone];

    return (
        <span
            aria-hidden="true"
            className={cn(
                'flex shrink-0 items-center justify-center rounded-lg',
                size === 'lg' ? 'size-9' : 'size-8',
                TONE_TILE[tone],
                className,
            )}
        >
            <Icon
                className={size === 'lg' ? 'size-[18px]' : 'size-[17px]'}
                strokeWidth={1.9}
            />
        </span>
    );
}
