import {
    Boxes,
    CircleCheck,
    Layers,
    TriangleAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    numId,
    summaryTones,
} from '@/pages/assets/components/figma-tokens';
import type { ToneName } from '@/pages/assets/components/figma-tokens';
import { cn } from '@/lib/utils';

export type ReportSummary = {
    total_assets: number;
    fixed_assets: number;
    equipment_assets: number;
    good_condition: number;
    damaged_condition: number;
    total_purchase_price: string;
    total_acquisition_cost: string;
};

type SummaryCard = {
    key: string;
    label: string;
    value: string;
    valueLabel: string;
    unit: string;
    meta: string;
    tone: ToneName;
    icon: LucideIcon;
};

/**
 * Empat kartu ringkasan laporan (frame FigCraft Laporan Data Aset).
 * Semua angka berasal dari agregasi backend atas hasil filter yang sama
 * dengan tabel/export — tidak ada angka yang dikarang.
 */
export function ReportSummaryCards({ summary }: { summary: ReportSummary }) {
    const cards: SummaryCard[] = [
        {
            key: 'total',
            label: 'Total Aset Terfilter',
            value: numId(summary.total_assets),
            valueLabel: `Total aset terfilter ${numId(summary.total_assets)} unit`,
            unit: 'Unit',
            meta: 'Sesuai filter aktif',
            tone: 'indigo',
            icon: Layers,
        },
        {
            key: 'type',
            label: 'Aktiva Tetap / Alat',
            value: `${numId(summary.fixed_assets)} / ${numId(summary.equipment_assets)}`,
            valueLabel: `Aktiva tetap ${numId(summary.fixed_assets)} unit, peralatan ${numId(summary.equipment_assets)} unit`,
            unit: 'Unit',
            meta: 'Aktiva tetap / peralatan',
            tone: 'violet',
            icon: Boxes,
        },
        {
            key: 'good',
            label: 'Kondisi Baik',
            value: numId(summary.good_condition),
            valueLabel: `Kondisi baik ${numId(summary.good_condition)} unit`,
            unit: 'Unit',
            meta: 'Kondisi fisik baik',
            tone: 'teal',
            icon: CircleCheck,
        },
        {
            key: 'damaged',
            label: 'Rusak / Non-Aktif',
            value: numId(summary.damaged_condition),
            valueLabel: `Kondisi rusak ringan dan berat ${numId(summary.damaged_condition)} unit`,
            unit: 'Unit',
            meta: 'Rusak ringan & berat',
            tone: 'amber',
            icon: TriangleAlert,
        },
    ];

    return (
        <section aria-label="Ringkasan laporan data aset">
            <div className="grid grid-cols-2 gap-2 md:gap-4 xl:grid-cols-4">
                {cards.map((card) => {
                    const tone = summaryTones[card.tone];
                    const Icon = card.icon;

                    return (
                        <article
                            key={card.key}
                            className={cn(
                                'flex min-w-0 items-center justify-between gap-2 rounded-[10px] border p-3 shadow-fc md:min-h-[82px] md:p-4',
                                tone.card,
                            )}
                        >
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        'text-xs leading-4 font-medium',
                                        tone.label,
                                    )}
                                >
                                    {card.label}
                                </p>
                                <p className="mt-0.5 flex flex-wrap items-baseline gap-1">
                                    <span
                                        aria-label={card.valueLabel}
                                        className="font-jakarta text-[28px] leading-8 font-bold tracking-[-0.5px] text-fc-ink tabular-nums md:text-[22px] md:leading-7 md:font-semibold"
                                    >
                                        {card.value}
                                    </span>
                                    <span
                                        className={cn(
                                            'text-xs leading-4 font-semibold',
                                            tone.meta,
                                        )}
                                    >
                                        {card.unit}
                                    </span>
                                </p>
                                <p
                                    className={cn(
                                        'mt-0.5 truncate text-xs leading-4 font-medium',
                                        tone.meta,
                                    )}
                                >
                                    {card.meta}
                                </p>
                            </div>
                            <span
                                aria-hidden="true"
                                className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-card shadow-fc sm:flex"
                            >
                                <Icon
                                    className={cn('size-5', tone.label)}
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
