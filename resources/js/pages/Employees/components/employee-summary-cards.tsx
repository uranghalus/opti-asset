import { ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { summaryTones } from '@/pages/assets/components/figma-tokens';
import type { ToneName } from '@/pages/assets/components/figma-tokens';

import { numId } from './employee-tokens';
import type { EmployeeStats } from './types';

type SummaryCard = {
    key: string;
    label: string;
    value: string;
    unit: string;
    tone: ToneName;
    icon: LucideIcon;
};

/**
 * Empat kartu ringkasan halaman Karyawan & Pengguna (frame FigCraft desktop
 * `30587` & mobile `30357`): total karyawan, akun user terhubung, karyawan
 * tanpa akun, dan jumlah peran RBAC. Seluruh angka berasal dari server.
 */
export function EmployeeSummaryCards({
    stats,
    compact = false,
}: {
    stats: EmployeeStats;
    compact?: boolean;
}) {
    const cards: SummaryCard[] = [
        {
            key: 'total-employees',
            label: 'Total Karyawan',
            value: numId(stats.total_employees),
            unit: 'Orang',
            tone: 'indigo',
            icon: Users,
        },
        {
            key: 'linked-accounts',
            label: compact ? 'Terhubung Akun' : 'Terhubung Akun User',
            value: numId(stats.linked_accounts),
            unit: 'Akun',
            tone: 'green',
            icon: UserCheck,
        },
        {
            key: 'unlinked-accounts',
            label: 'Belum Punya Akun',
            value: numId(stats.unlinked_accounts),
            unit: 'Orang',
            tone: 'amber',
            icon: UserX,
        },
        {
            key: 'rbac-roles',
            label: 'Peran RBAC',
            value: numId(stats.total_roles),
            unit: 'Peran',
            tone: 'sky',
            icon: ShieldCheck,
        },
    ];

    return (
        <section aria-label="Ringkasan karyawan dan akun">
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
                                compact
                                    ? 'min-h-[78px] gap-2 p-3'
                                    : 'min-h-[82px] gap-3 px-4 py-4',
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
                                <span className="flex flex-wrap items-baseline gap-1">
                                    <span className="font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink tabular-nums">
                                        {card.value}
                                    </span>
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
                            <span
                                aria-hidden="true"
                                className="flex shrink-0 items-center justify-center"
                            >
                                <Icon
                                    className={cn(
                                        tone.label,
                                        compact ? 'size-[20px]' : 'size-[22px]',
                                    )}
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
