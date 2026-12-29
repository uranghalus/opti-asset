import type { LucideIcon } from 'lucide-react';
import { Boxes, FolderTree, Inbox, Tags } from 'lucide-react';

import { cn } from '@/lib/utils';
import { numId, summaryTones } from '@/pages/items/components/item-tokens';
import type { ItemTone } from '@/pages/items/components/item-tokens';

import type { CatalogStats } from './types';

type SummaryCard = {
    key: string;
    label: string;
    value: string;
    unit: string;
    meta: string;
    tone: ItemTone;
    icon: LucideIcon;
};

/**
 * Empat kartu ringkasan katalog master kategori (frame FigCraft desktop
 * `28080` & mobile `28590`): total kategori, node klasifikasi terhubung,
 * kategori dipakai item, dan kategori belum dipakai. Seluruh angka berasal
 * dari server (prop `stats`), bukan dihitung dari halaman aktif.
 */
export function CategorySummaryCards({
    stats,
    compact = false,
}: {
    stats: CatalogStats;
    compact?: boolean;
}) {
    const total = Math.max(stats.total_categories, 0);
    const pct = (value: number) => (total === 0 ? 0 : Math.round((value / total) * 100));

    const cards: SummaryCard[] = [
        {
            key: 'total',
            label: compact ? 'Total Kategori' : 'Total Kategori',
            value: numId(stats.total_categories),
            unit: 'Kategori',
            meta: 'Seluruh master kategori',
            tone: 'teal',
            icon: Tags,
        },
        {
            key: 'linked',
            label: compact ? 'Terhubung' : 'Terhubung Klasifikasi',
            value: numId(stats.linked_classification),
            unit: 'Kategori',
            meta: `${pct(stats.linked_classification)}% dari total`,
            tone: 'indigo',
            icon: FolderTree,
        },
        {
            key: 'used',
            label: compact ? 'Dipakai Item' : 'Dipakai Item',
            value: numId(stats.used_categories),
            unit: 'Kategori',
            meta: `${numId(stats.linked_items)} item terhubung`,
            tone: 'sky',
            icon: Boxes,
        },
        {
            key: 'unused',
            label: compact ? 'Belum Dipakai' : 'Belum Dipakai',
            value: numId(stats.unused_categories),
            unit: 'Kategori',
            meta: `${pct(stats.unused_categories)}% belum dipakai`,
            tone: 'amber',
            icon: Inbox,
        },
    ];

    return (
        <section aria-label="Ringkasan master kategori">
            <div
                className={cn(
                    'grid gap-2 md:gap-4',
                    compact ? 'grid-cols-2' : 'grid-cols-2 xl:grid-cols-4',
                )}
            >
                {cards.map((card) => {
                    const tone = summaryTones[card.tone];
                    const Icon = card.icon;

                    return (
                        <article
                            key={card.key}
                            className={cn(
                                'flex items-center justify-between rounded-[10px] border shadow-fc',
                                compact ? 'gap-2 p-3' : 'gap-3 p-4 lg:min-h-[100px]',
                                tone.card,
                            )}
                        >
                            <div className="flex min-w-0 flex-col gap-1">
                                <span
                                    className={cn(
                                        'truncate font-medium',
                                        compact
                                            ? 'text-[11px] leading-[14px] font-semibold tracking-[0.3px]'
                                            : 'text-[12px] leading-4 tracking-[0.1px]',
                                        tone.label,
                                    )}
                                >
                                    {card.label}
                                </span>
                                {compact ? (
                                    <span className="font-jakarta text-[22px] leading-7 font-bold tracking-[-0.4px] text-fc-ink tabular-nums">
                                        {card.value}
                                    </span>
                                ) : (
                                    <span className="flex items-baseline gap-1">
                                        <span className="font-jakarta text-[28px] leading-8 font-bold tracking-[-0.5px] text-fc-ink tabular-nums">
                                            {card.value}
                                        </span>
                                        <span
                                            className={cn(
                                                'text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                                tone.meta,
                                            )}
                                        >
                                            {card.unit}
                                        </span>
                                    </span>
                                )}
                                {!compact ? (
                                    <span
                                        className={cn(
                                            'truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                            tone.meta,
                                        )}
                                    >
                                        {card.meta}
                                    </span>
                                ) : null}
                            </div>
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'flex shrink-0 items-center justify-center rounded-lg',
                                    compact ? 'size-8' : 'size-9',
                                    tone.card,
                                )}
                            >
                                <Icon
                                    className={cn(tone.label, compact ? 'size-[18px]' : 'size-[22px]')}
                                    strokeWidth={1.9}
                                />
                            </span>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
