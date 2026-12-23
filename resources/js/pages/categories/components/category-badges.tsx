import { cn } from '@/lib/utils';
import { ItemGroupTile } from '@/pages/items/components/item-badges';
import type { ItemTone } from '@/pages/items/components/item-tokens';
import { compactHitArea } from '@/pages/items/components/item-tokens';
import { TONE_CHIP } from '@/pages/items/components/item-tokens';
import { LEVEL_LABELS } from './category-tokens';
import type { CategoryRecord, ChainNode } from './types';

/**
 * Badge level klasifikasi bergaya netral (ikon + teks) — bukan warna status,
 * sesuai keputusan desain #10/#11 (tidak ada badge palsu).
 */
export function CategoryLevelBadge({
    level,
    className,
}: {
    level: CategoryRecord['classification_type'];
    className?: string;
}) {
    if (!level) {
        return <span className={cn('text-[12px] leading-4 text-fc-ink-muted', className)}>—</span>;
    }

    return (
        <span
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-track px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted',
                className,
            )}
        >
            {LEVEL_LABELS[level]}
        </span>
    );
}

/** Rantai klasifikasi ` › ` dengan `title` teks lengkap; fallback jujur. */
export function classificationPath(chain: ChainNode[]): string {
    if (chain.length === 0) {
        return 'Tanpa klasifikasi';
    }

    return chain.map((node) => node.name).join(' › ');
}

/** Chip jalur klasifikasi (tile group + nama rantai terpotong, tone dari group). */
export function CategoryPathChip({
    category,
    tone,
    className,
}: {
    category: CategoryRecord;
    tone: ItemTone;
    className?: string;
}) {
    const label = classificationPath(category.chain);

    return (
        <span
            title={label}
            className={cn(
                'inline-flex h-[22px] max-w-full items-center gap-1.5 rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
            TONE_CHIP[tone],
                className,
            )}
        >
            <span className="truncate">{label}</span>
        </span>
    );
}

export { ItemGroupTile };

/**
 * Tautan usage count: angka item pemakai menuju Master Item terfilter
 * (`/items?category=<id>`); 0 tampil teks muted non-tautan (tanpa tautan mati).
 */
export function CategoryUsageLink({
    category,
    itemsUrl,
    className,
}: {
    category: CategoryRecord;
    itemsUrl: string;
    className?: string;
}) {
    if (category.item_count <= 0) {
        return (
            <span
                title="Belum dipakai item"
                className={cn(
                    'inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-track px-2 font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums',
                    className,
                )}
            >
                0
            </span>
        );
    }

    return (
        <a
            href={itemsUrl}
            title={`${category.item_count} item memakai kategori ini — lihat Master Item`}
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-sky-tint px-2 font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-sky-deep transition-colors duration-150 outline-none hover:bg-fc-sky/20 focus-visible:ring-2 focus-visible:ring-fc-primary/40 tabular-nums',
                compactHitArea,
                className,
            )}
        >
            {category.item_count}
        </a>
    );
}
