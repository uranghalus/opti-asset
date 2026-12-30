import { CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { summaryTones } from '@/pages/assets/components/figma-tokens';
import type { ToneName } from '@/pages/assets/components/figma-tokens';

import { numId } from './employee-tokens';
import { permissionCountLabel } from './role-tokens';
import type { RoleStats } from './role-types';

type SummaryCard = {
    key: string;
    label: string;
    value: string;
    unit: string;
    tone: ToneName;
    icon: LucideIcon;
};

/**
 * Kartu ringkasan matriks peran (frame FigCraft desktop `31132` / mobile
 * `31687`): total peran, modul terlindungi, izin aktif peran terpilih, dan
 * akun terikat. Seluruh angka berasal dari server/draft aktif.
 */
export function RoleSummaryCards({
    stats,
    activePermissions,
    compact = false,
}: {
    stats: RoleStats;
    activePermissions: number;
    compact?: boolean;
}) {
    const cards: SummaryCard[] = [
        {
            key: 'total-roles',
            label: 'Total Peran',
            value: numId(stats.total_roles),
            unit: 'Peran',
            tone: 'indigo',
            icon: ShieldCheck,
        },
        {
            key: 'protected-modules',
            label: 'Modul Terlindungi',
            value: numId(stats.protected_modules),
            unit: 'Modul',
            tone: 'sky',
            icon: Layers,
        },
        {
            key: 'active-permissions',
            label: compact ? 'Izin Aktif' : 'Izin Aktif (Peran Ini)',
            value: permissionCountLabel(
                activePermissions,
                stats.total_permissions,
            ),
            unit: 'Izin',
            tone: 'green',
            icon: CheckCircle2,
        },
        {
            key: 'linked-accounts',
            label: 'Akun Terikat',
            value: numId(stats.linked_accounts),
            unit: 'Akun',
            tone: 'amber',
            icon: Users,
        },
    ];

    const visibleCards = compact ? [cards[0], cards[2]] : cards;

    return (
        <section aria-label="Ringkasan hak akses RBAC">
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
