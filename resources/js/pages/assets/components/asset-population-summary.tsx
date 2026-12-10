import { Info } from 'lucide-react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { numId, percentOf, pctId, summaryTones } from './figma-tokens';
import type { ToneName } from './figma-tokens';

export type PopulationSummary = {
    total: number;
    fixed_asset: number;
    equipment: number;
    fixed_asset_pct: number;
    equipment_pct: number;
};

type Card = {
    key: string;
    label: string;
    tone: ToneName;
    value: string;
    unit: string;
    tooltip: string;
};

/**
 * Ringkasan populasi data aset — 4 kartu (frame FigCraft `573` section `744`):
 * Total Unit Terdaftar, Aktiva Tetap, Peralatan Operasional, Unit Tersaring.
 * Semua angka dari database; kartu 4 = jumlah baris hasil filter aktif.
 */
export function AssetPopulationSummary({
    summary,
    filteredTotal,
    compact = false,
}: {
    summary: PopulationSummary;
    filteredTotal: number;
    compact?: boolean;
}) {
    const s = {
        total: summary?.total ?? 0,
        fixed: summary?.fixed_asset ?? 0,
        equipment: summary?.equipment ?? 0,
        fixedPct: percentOf(summary?.fixed_asset ?? 0, summary?.total ?? 0),
        equipmentPct: percentOf(summary?.equipment ?? 0, summary?.total ?? 0),
    };

    const cards: Card[] = [
        {
            key: 'total',
            label: 'Total Unit Terdaftar',
            tone: 'teal',
            value: numId(s.total),
            unit: 'Unit',
            tooltip: 'Seluruh aset terdaftar pada tenant ini (tanpa filter).',
        },
        {
            key: 'fixed',
            label: 'Aktiva Tetap (Tipe Aset)',
            tone: 'indigo',
            value: numId(s.fixed),
            unit: `Unit (${pctId(s.fixedPct)})`,
            tooltip:
                'Aset bertipe Aktiva Tetap dan persentase dari total populasi.',
        },
        {
            key: 'equipment',
            label: 'Peralatan Operasional',
            tone: 'sky',
            value: numId(s.equipment),
            unit: `Unit (${pctId(s.equipmentPct)})`,
            tooltip:
                'Aset bertipe Peralatan / Perlengkapan dan persentase dari total populasi.',
        },
        {
            key: 'filtered',
            label: 'Unit Tersaring',
            tone: 'violet',
            value: numId(filteredTotal),
            unit: 'ditampilkan',
            tooltip:
                'Jumlah aset yang lolos filter lanjutan yang sedang aktif.',
        },
    ];

    return (
        <div
            className={cn(
                'grid gap-3',
                compact
                    ? 'grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
            )}
        >
            {cards.map((card) => {
                const tone = summaryTones[card.tone];

                return (
                    <article
                        key={card.key}
                        className={cn(
                            'flex flex-col gap-2 rounded-[10px] border p-4 shadow-fc',
                            tone.card,
                        )}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <span
                                className={cn(
                                    'text-[13px] leading-[18px] font-semibold',
                                    tone.label,
                                )}
                            >
                                {card.label}
                            </span>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        aria-label={`Info: ${card.label}`}
                                        className="-m-1 shrink-0 rounded-full p-1 transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                                    >
                                        <Info
                                            className={cn(
                                                'size-[15px]',
                                                tone.label,
                                            )}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-64 text-xs leading-relaxed">
                                    {card.tooltip}
                                </TooltipContent>
                            </Tooltip>
                        </div>

                        <div className="flex items-baseline gap-1.5">
                            <span
                                className={cn(
                                    'font-jakarta text-[26px] leading-none font-bold tracking-tight tabular-nums sm:text-[32px] lg:text-[36px]',
                                    tone.value,
                                )}
                            >
                                {card.value}
                            </span>
                            <span
                                className={cn(
                                    'text-[13px] leading-[18px]',
                                    tone.meta,
                                )}
                            >
                                {card.unit}
                            </span>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
