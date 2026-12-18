import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowUpRight,
    CheckCircle2,
    FolderTree,
    Info,
    Layers,
} from 'lucide-react';
import type { ComponentType } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
    numId,
    pctId,
    percentOf,
    summaryTones,
} from '@/pages/assets/components/figma-tokens';
import type { ToneName } from '@/pages/assets/components/figma-tokens';
import { index as assetsIndex } from '@/routes/tenant/assets';
import type {
    ClassificationStats,
    TreeMetrics,
} from './classification-utils';

type KpiItem = {
    key: string;
    label: string;
    value: string;
    unit: string;
    sub: string;
    tone: ToneName;
    icon: ComponentType<{ className?: string }>;
    tooltip: string;
    href?: string | null;
    hrefLabel?: string;
};

/**
 * Strip 4 kartu KPI halaman Klasifikasi Aset (gaya FigCraft):
 * Total Klasifikasi, Aset Terklasifikasi, Belum Terklasifikasi, Status Struktur Aktif.
 */
export function ClassificationKpiStrip({
    stats,
    metrics,
    tenantCode,
    compact = false,
}: {
    stats: ClassificationStats;
    metrics: TreeMetrics;
    tenantCode: string | number;
    compact?: boolean;
}) {
    const classifiedPct = percentOf(stats.classified_assets, stats.total_assets);
    const unclassifiedPct = percentOf(
        stats.unclassified_assets,
        stats.total_assets,
    );
    const totalNodes = metrics.activeCount + metrics.inactiveCount;

    const unclassifiedHref =
        stats.unclassified_assets > 0 && tenantCode
            ? assetsIndex.url(
                  { tenant: tenantCode },
                  { query: { level: 'group', node: 'unclassified' } },
              )
            : null;

    const cards: KpiItem[] = [
        {
            key: 'total',
            label: 'Total Klasifikasi',
            value: numId(stats.total_classifications),
            unit: 'Simpul',
            sub: `${numId(metrics.groupCount)} Group · ${numId(metrics.categoryCount)} Category · ${numId(metrics.clusterCount)} Cluster`,
            tone: 'teal',
            icon: FolderTree,
            tooltip:
                'Akumulasi seluruh simpul klasifikasi aktif dan nonaktif di 4 tingkat (Group, Category, Cluster, Sub-cluster).',
        },
        {
            key: 'classified',
            label: 'Aset Terklasifikasi',
            value: numId(stats.classified_assets),
            unit: `Unit (${pctId(classifiedPct)})`,
            sub: `Dari ${numId(stats.total_assets)} aset terdaftar (FR-02.5)`,
            tone: 'green',
            icon: CheckCircle2,
            tooltip:
                'Jumlah aset yang telah tertaut pada minimal satu klasifikasi Group/Category/Cluster/Sub-cluster.',
        },
        {
            key: 'unclassified',
            label: 'Belum Terklasifikasi',
            value: numId(stats.unclassified_assets),
            unit: `Unit (${pctId(unclassifiedPct)})`,
            sub:
                stats.unclassified_assets > 0
                    ? 'Perlu ditautkan ke klasifikasi aktif'
                    : 'Seluruh aset sudah terklasifikasi',
            tone: 'amber',
            icon: AlertCircle,
            tooltip:
                'Aset yang belum memiliki relasi klasifikasi aktif. Klik tautan untuk melihat daftar aset tanpa klasifikasi.',
            href: unclassifiedHref,
            hrefLabel: 'Lihat di Data Aset',
        },
        {
            key: 'active',
            label: 'Struktur Efektif Aktif',
            value: numId(metrics.activeCount),
            unit: `/ ${numId(totalNodes)}`,
            sub:
                metrics.inactiveCount > 0
                    ? `${numId(metrics.inactiveCount)} simpul berstatus nonaktif`
                    : 'Seluruh simpul aktif siap digunakan',
            tone: 'indigo',
            icon: Layers,
            tooltip:
                'Simpul aktif dengan seluruh induk di atasnya juga aktif sehingga tersedia pada pilihan form aset.',
        },
    ];

    return (
        <section
            aria-label="Ringkasan statistik klasifikasi aset"
            className={cn(
                'grid gap-3',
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
                            'flex flex-col justify-between gap-2.5 rounded-[10px] border p-4 shadow-fc',
                            tone.card,
                        )}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                                <span
                                    className={cn(
                                        'flex size-7 shrink-0 items-center justify-center rounded-lg bg-fc-canvas',
                                        tone.label,
                                    )}
                                >
                                    <Icon
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span
                                    className={cn(
                                        'text-[12px] leading-4 font-semibold break-words',
                                        tone.label,
                                    )}
                                >
                                    {card.label}
                                </span>
                            </div>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        aria-label={`Info ${card.label}`}
                                        className={cn(
                                            '-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-md opacity-75 transition-opacity duration-150 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-fc-primary/40 focus-visible:outline-none',
                                            tone.label,
                                        )}
                                    >
                                        <Info
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs text-xs">
                                    {card.tooltip}
                                </TooltipContent>
                            </Tooltip>
                        </div>

                        <div>
                            <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="font-jakarta text-[24px] leading-none font-bold tracking-[-0.5px] text-fc-ink tabular-nums sm:text-[26px]">
                                    {card.value}
                                </span>
                                <span
                                    className={cn(
                                        'text-[12px] font-semibold tabular-nums',
                                        tone.meta,
                                    )}
                                >
                                    {card.unit}
                                </span>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                                <p className="text-[12px] leading-4 text-fc-ink-muted">
                                    {card.sub}
                                </p>
                                {card.href && card.hrefLabel && (
                                    <Link
                                        href={card.href}
                                        className={cn(
                                            'inline-flex items-center gap-0.5 text-[12px] font-semibold underline-offset-2 hover:underline',
                                            tone.label,
                                        )}
                                    >
                                        <span>{card.hrefLabel}</span>
                                        <ArrowUpRight
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </article>
                );
            })}
        </section>
    );
}
