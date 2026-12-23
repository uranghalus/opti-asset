import { Boxes, FolderTree, Inbox, Layers } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

import { numId, summaryTones } from './item-tokens';
import type { ItemTone } from './item-tokens';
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
 * Empat kartu ringkasan katalog master item (frame FigCraft desktop `27072`
 * & mobile `27823`): total item, node klasifikasi terhubung, unit aktif
 * terkait, dan item yang belum dipakai. Seluruh angka berasal dari server.
 */
export function ItemSummaryCards({
    stats,
    compact = false,
}: {
    stats: CatalogStats;
    compact?: boolean;
}) {
    const cards: SummaryCard[] = [
        {
            key: 'total',
            label: compact ? 'Total Item' : 'Total Master Item',
            value: numId(stats.total_items),
            unit: 'Item',
            meta: `${numId(stats.group_count)} group klasifikasi utama`,
            tone: 'teal',
            icon: Layers,
        },
        {
            key: 'classification',
            label: compact ? 'Klasifikasi' : 'Klasifikasi Terhubung',
            value: numId(stats.classification_nodes),
            unit: 'Node',
            meta: 'Tersinkron ke taksonomi',
            tone: 'indigo',
            icon: FolderTree,
        },
        {
            key: 'active-units',
            label: compact ? 'Unit Terkait' : 'Unit Aktif Terkait',
            value: numId(stats.active_units),
            unit: 'Unit',
            meta: `Tersebar di ${numId(stats.active_locations)} lokasi`,
            tone: 'sky',
            icon: Boxes,
        },
        {
            key: 'unused',
            label: compact ? 'Belum Dipakai' : 'Item Belum Dipakai',
            value: numId(stats.unused_items),
            unit: 'Item',
            meta: 'Siap untuk registrasi aset',
            tone: 'amber',
            icon: Inbox,
        },
    ];

    return (
        <section aria-label="Ringkasan master item">
            <div
                className={cn(
                    'grid gap-2 md:gap-4',
                    compact
                        ? 'grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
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
                                compact
                                    ? 'gap-2 p-3'
                                    : 'gap-3 p-4 lg:min-h-[100px]',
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
                                    <span className="flex items-baseline gap-1">
                                        <span
                                            className={cn(
                                                'font-jakarta text-[28px] leading-8 font-bold tracking-[-0.5px] text-fc-ink tabular-nums',
                                            )}
                                        >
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
                                ) : (
                                    <>
                                        <span
                                            className="font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink tabular-nums"
                                        >
                                            {card.value}{' '}
                                            <span className="font-jakarta text-[22px] leading-7 font-semibold">
                                                {card.unit}
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                'truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                                tone.meta,
                                            )}
                                        >
                                            {card.meta}
                                        </span>
                                    </>
                                )}
                            </div>

                            <span
                                className={cn(
                                    'flex shrink-0 items-center justify-center bg-card shadow-fc',
                                    compact
                                        ? 'size-8 rounded-md'
                                        : 'size-11 rounded-lg',
                                )}
                                aria-hidden="true"
                            >
                                <Icon
                                    className={cn(
                                        tone.label,
                                        compact ? 'size-[18px]' : 'size-[22px]',
                                    )}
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
