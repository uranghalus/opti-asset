import { History, PencilLine, PlusCircle, Trash2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { numId, summaryTones } from '@/pages/assets/components/figma-tokens';
import type { ToneName } from '@/pages/assets/components/figma-tokens';

import type { AuditLogSummary } from './audit-log-tokens';

type SummaryCard = {
    key: string;
    label: string;
    mobileLabel?: string;
    value: number;
    tone: ToneName;
    icon: LucideIcon;
    desktopOnly?: boolean;
};

/**
 * Empat kartu ringkasan Audit Trail (frame FigCraft desktop `25482`):
 * aktivitas hari ini, tambah, ubah, dan hapus/disposal. Mobile menampilkan
 * dua kartu utama (Hari Ini dan Hapus / Disposal) sesuai frame `26735`.
 */
export function AuditLogSummaryCards({
    summary,
}: {
    summary: AuditLogSummary;
}) {
    const cards: SummaryCard[] = [
        {
            key: 'today',
            label: 'Aktivitas Hari Ini',
            mobileLabel: 'Hari Ini',
            value: summary.total_today,
            tone: 'indigo',
            icon: History,
        },
        {
            key: 'created',
            label: 'Tambah Data',
            value: summary.created_today,
            tone: 'teal',
            icon: PlusCircle,
            desktopOnly: true,
        },
        {
            key: 'updated',
            label: 'Ubah Data',
            value: summary.updated_today,
            tone: 'amber',
            icon: PencilLine,
            desktopOnly: true,
        },
        {
            key: 'deleted',
            label: 'Hapus / Disposal',
            value: summary.deleted_today,
            tone: 'red',
            icon: Trash2,
        },
    ];

    return (
        <section aria-label="Ringkasan audit trail">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {cards.map((card) => {
                    const tone = summaryTones[card.tone];
                    const Icon = card.icon;

                    return (
                        <article
                            key={card.key}
                            className={cn(
                                'flex min-h-[78px] min-w-0 items-center justify-between gap-2 rounded-[10px] border p-3 shadow-fc md:min-h-[82px] md:p-4',
                                tone.card,
                                card.desktopOnly && 'hidden md:flex',
                            )}
                        >
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        'text-[12px] leading-4 font-medium',
                                        tone.label,
                                    )}
                                >
                                    {card.mobileLabel ? (
                                        <>
                                            <span className="md:hidden">
                                                {card.mobileLabel}
                                            </span>
                                            <span className="hidden md:inline">
                                                {card.label}
                                            </span>
                                        </>
                                    ) : (
                                        card.label
                                    )}
                                </p>
                                <p className="mt-0.5 flex items-baseline gap-1.5">
                                    <span className="font-jakarta text-[28px] leading-8 font-bold tracking-[-0.5px] text-fc-ink tabular-nums md:text-[22px] md:leading-7 md:font-semibold">
                                        {numId(card.value)}
                                    </span>
                                    <span className="font-jakarta text-[28px] leading-8 font-bold tracking-[-0.5px] text-fc-ink md:text-[22px] md:leading-7 md:font-semibold">
                                        Log
                                    </span>
                                </p>
                            </div>
                            <Icon
                                aria-hidden="true"
                                strokeWidth={1.9}
                                className={cn(
                                    'hidden size-5 shrink-0 md:block',
                                    tone.label,
                                )}
                            />
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
