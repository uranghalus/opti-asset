import type { LucideIcon } from 'lucide-react';
import { Building, Building2, MapPin, Users } from 'lucide-react';

import { cn } from '@/lib/utils';
import { numId, summaryTones } from '@/pages/items/components/item-tokens';
import type { ItemTone } from '@/pages/items/components/item-tokens';

import type { LocationStats } from './types';

type SummaryCard = {
    key: string;
    label: string;
    value: string;
    unit: string;
    tone: ItemTone;
    icon: LucideIcon;
};

/**
 * Kartu ringkasan Master Lokasi & Unit Kerja (frame FigCraft desktop `17398`
 * & mobile `18065`): empat kartu di desktop, dua kartu di mobile. Seluruh
 * angka berasal dari server (prop `stats`).
 */
export function LocationSummaryCards({
    stats,
    compact = false,
}: {
    stats: LocationStats;
    compact?: boolean;
}) {
    const cards: SummaryCard[] = [
        {
            key: 'total-locations',
            label: 'Total Lokasi',
            value: numId(stats.total_locations),
            unit: 'Lokasi',
            tone: 'sky',
            icon: Building2,
        },
        {
            key: 'total-buildings',
            label: compact ? 'Gedung' : 'Gedung / Cabang',
            value: numId(stats.total_buildings),
            unit: 'Gedung',
            tone: 'indigo',
            icon: Building,
        },
        {
            key: 'total-departments',
            label: compact ? 'Unit Kerja' : 'Unit Kerja / Divisi',
            value: numId(stats.total_departments),
            unit: 'Departemen',
            tone: 'teal',
            icon: Users,
        },
        {
            key: 'mapped-assets',
            label: compact ? 'Aset' : 'Aset Terpetakan',
            value: numId(stats.mapped_assets),
            unit: 'Unit',
            tone: 'amber',
            icon: MapPin,
        },
    ];

    const visibleCards = compact
        ? cards.filter((card) => ['total-locations', 'total-departments'].includes(card.key))
        : cards;

    return (
        <section aria-label="Ringkasan master lokasi dan unit kerja">
            <div
                className={cn(
                    'grid gap-2 md:gap-4',
                    compact ? 'grid-cols-2' : 'grid-cols-2 xl:grid-cols-4',
                )}
            >
                {visibleCards.map((card) => {
                    const tone = summaryTones[card.tone];
                    const Icon = card.icon;

                    return (
                        <article
                            key={card.key}
                            className={cn(
                                'flex items-center justify-between rounded-[10px] border shadow-fc',
                                compact ? 'min-h-[78px] gap-2 p-3' : 'min-h-[82px] gap-3 px-4 py-4',
                                tone.card,
                            )}
                        >
                            <div className="flex min-w-0 flex-col gap-1">
                                <span
                                    className={cn(
                                        'truncate font-medium',
                                        compact
                                            ? 'text-[11px] leading-[14px] font-semibold tracking-[0.3px]'
                                            : 'text-[12px] leading-4 font-semibold tracking-[0.1px]',
                                        tone.label,
                                    )}
                                >
                                    {card.label}
                                </span>
                                <span
                                    className={cn(
                                        'flex flex-wrap items-baseline gap-1',
                                        compact
                                            ? 'font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5px]'
                                            : 'font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5px]',
                                    )}
                                >
                                    <span className="text-fc-ink tabular-nums">{card.value}</span>
                                    <span
                                        className={cn(
                                            'font-jakarta text-[15px] leading-5 font-semibold tracking-[-0.2px]',
                                            tone.meta,
                                        )}
                                    >
                                        {card.unit}
                                    </span>
                                </span>
                            </div>
                            <span aria-hidden="true" className="flex shrink-0 items-center justify-center">
                                <Icon
                                    className={cn(tone.label, compact ? 'size-[20px]' : 'size-[22px]')}
                                    strokeWidth={1.8}
                                />
                            </span>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
