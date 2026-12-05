import type { LucideIcon } from 'lucide-react';
import { Clock, MoveRight, Package, ShieldCheck, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ActionButton } from './register-section';
import { num } from './register-types';
import type { Stats, WarrantyAlerts } from './register-types';

/**
 * Rekaan aksen KPI (DESIGN.md v3): tile ikon netral (bg-muted), hanya makna
 * semantik yang memakai warna status — garansi kedaluwarsa = merah DSP,
 * menunggu persetujuan = amber RPR. Kartu KPI: label 12px gray, angka
 * 30px bold tabular-nums, sub 12px.
 */
const ACCENT = {
    neutral: {
        iconWrap: 'border-border bg-muted text-muted-foreground',
        value: 'text-foreground',
    },
    rpr: {
        iconWrap:
            'border-status-rpr-border bg-status-rpr-bg text-status-rpr-text',
        value: 'text-foreground',
    },
    dsp: {
        iconWrap:
            'border-status-dsp-border bg-status-dsp-bg text-status-dsp-text',
        value: 'text-status-dsp-text',
    },
} as const;

type AccentKey = keyof typeof ACCENT;

type KpiDef = {
    key: string;
    label: string;
    value: number;
    /** Awalan/sufiks pada angka (mis. "%" untuk skor integritas). */
    suffix?: string;
    sub: string;
    href?: string | null;
    accent: AccentKey;
    icon: LucideIcon;
    tooltip: string;
    /** Bila true, tampilkan progress bar proporsional di bawah angka. */
    bar?: number | null;
    barClass?: string;
};

function integrityLevel(score: number): {
    label: string;
    /** Class utilitas penuh (harus literal agar ter-scan Tailwind). */
    bar: string;
} {
    if (score >= 80) {
        return {
            label: 'Baik',
            bar: '[&_[data-slot=progress-indicator]]:bg-success',
        };
    }

    if (score >= 50) {
        return {
            label: 'Perlu perhatian',
            bar: '[&_[data-slot=progress-indicator]]:bg-warning',
        };
    }

    return {
        label: 'Rendah',
        bar: '[&_[data-slot=progress-indicator]]:bg-destructive',
    };
}

/**
 * Strip KPI operasional: lima kartu — Total Aset, Integritas Klasifikasi
 * (dengan progress bar), Mutasi & Penghapusan belum disetujui, dan Garansi
 * akan habis (≤30 hari, termasuk yang sudah habis). Semua angka berasal
 * dari props — tidak ada perkiraan/trend yang dikarang.
 *
 * Adaptasi: di mobile strip menjadi carousel horizontal scroll-snap
 * (edge-bleed, snap-mandatory); dari sm menjadi grid 2 kolom, lg 3 kolom,
 * xl 5 kolom. Tombol "Kelola" disembunyikan saat print.
 */
export function RegisterStrip({
    stats,
    warranty,
    integrityScore,
    hrefs,
}: {
    stats?: Stats | null;
    warranty?: WarrantyAlerts | null;
    integrityScore?: number | null;
    hrefs?: {
        transfers?: string | null;
        disposals?: string | null;
        assets?: string | null;
    };
}) {
    const total = stats?.total_assets ?? 0;
    const pendingTransfers = stats?.pending_transfers ?? 0;
    const pendingDisposals = stats?.pending_disposals ?? 0;
    const expired = warranty?.expired ?? 0;
    const expiring30 = warranty?.expiring_30 ?? 0;
    const score = Math.min(
        100,
        Math.max(
            0,
            Number.isFinite(integrityScore) ? (integrityScore ?? 0) : 0,
        ),
    );
    const level = integrityLevel(score);

    const kpis: KpiDef[] = [
        {
            key: 'total-assets',
            label: 'Total Aset',
            value: total,
            sub: 'tercatat di tenant ini',
            href: hrefs?.assets,
            accent: 'neutral',
            icon: Package,
            tooltip: 'Jumlah seluruh aset tercatat dalam tenant ini.',
        },
        {
            key: 'integrity',
            label: 'Integritas Klasifikasi',
            value: score,
            suffix: '%',
            sub: level.label,
            accent: 'neutral',
            icon: ShieldCheck,
            tooltip:
                'Persentase aset yang sudah memiliki klasifikasi (golongan) lengkap.',
            bar: score,
            barClass: level.bar,
        },
        {
            key: 'pending-transfers',
            label: 'Mutasi Belum Disetujui',
            value: pendingTransfers,
            sub:
                pendingTransfers > 0
                    ? 'Menunggu persetujuan'
                    : 'Tidak ada pengajuan',
            href: hrefs?.transfers,
            accent: 'rpr',
            icon: MoveRight,
            tooltip: 'Pengajuan mutasi dengan status menunggu persetujuan.',
        },
        {
            key: 'pending-disposals',
            label: 'Penghapusan Belum Disetujui',
            value: pendingDisposals,
            sub:
                pendingDisposals > 0
                    ? 'Menunggu persetujuan'
                    : 'Tidak ada pengajuan',
            href: hrefs?.disposals,
            accent: 'rpr',
            icon: Trash2,
            tooltip: 'Pengajuan disposal dengan status menunggu persetujuan.',
        },
        {
            key: 'warranty-30',
            label: 'Garansi Akan Habis',
            value: expiring30,
            sub:
                expiring30 > 0
                    ? 'Termasuk yang sudah habis'
                    : 'Tidak ada dalam 30 hari',
            href: hrefs?.assets,
            accent: expired > 0 ? 'dsp' : 'neutral',
            icon: Clock,
            tooltip:
                'Aset dengan garansi berakhir dalam 30 hari ke depan, termasuk yang sudah habis.',
        },
    ];

    return (
        <div
            className={cn(
                // Mobile: carousel horizontal scroll-snap (kartu tetap
                // terbaca penuh, ada peek kartu berikutnya) — grid baru dari
                // sm (2 kolom), lg (3 kolom), xl (5 kolom). Tidak ada
                // overflow halaman: scroll terkurung di container ini.
                '-mx-4 no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-5',
            )}
        >
            {kpis.map((kpi) => {
                const zero = kpi.value === 0;
                const Icon = kpi.icon;
                const accent = ACCENT[kpi.accent];

                return (
                    <Card
                        key={kpi.key}
                        className={cn(
                            'min-w-[15.5rem] shrink-0 snap-center gap-3 rounded-lg border-border bg-card p-4 transition-[border-color] duration-200 sm:min-w-0',
                            'contrast-more:border-border-strong',
                            '[@media(hover:hover)]:hover:border-border-strong',
                            'print:break-inside-avoid',
                        )}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-muted-foreground">
                                    {kpi.label}
                                </p>

                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <p
                                            aria-label={`${kpi.label}: ${num(kpi.value)}${kpi.suffix ?? ''}`}
                                            className={cn(
                                                'mt-2 w-fit text-[30px] leading-none font-bold tracking-tight tabular-nums',
                                                zero && kpi.key !== 'integrity'
                                                    ? 'text-muted-foreground'
                                                    : accent.value,
                                            )}
                                        >
                                            {num(kpi.value)}
                                            {kpi.suffix ? (
                                                <span className="text-base font-semibold text-muted-foreground">
                                                    {kpi.suffix}
                                                </span>
                                            ) : null}
                                        </p>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">
                                        {kpi.tooltip}
                                    </TooltipContent>
                                </Tooltip>
                            </div>

                            <span
                                aria-hidden="true"
                                className={cn(
                                    'flex size-10 shrink-0 items-center justify-center rounded-md border',
                                    accent.iconWrap,
                                    zero && 'opacity-60',
                                )}
                            >
                                <Icon
                                    className="size-5"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                />
                            </span>
                        </div>

                        {kpi.bar !== null && kpi.bar !== undefined ? (
                            <Progress
                                value={kpi.bar}
                                aria-label={`${kpi.label} ${num(kpi.bar)} persen`}
                                className={cn(
                                    'h-1.5 bg-muted [&_[data-slot=progress-indicator]]:rounded-full [&_[data-slot=progress-indicator]]:transition-[width] [&_[data-slot=progress-indicator]]:duration-200',
                                    kpi.barClass,
                                )}
                            />
                        ) : null}

                        <div className="flex items-center justify-between gap-2">
                            <p className="min-w-0 text-xs break-words text-muted-foreground">
                                {kpi.sub}
                            </p>

                            {kpi.href ? (
                                <ActionButton
                                    href={kpi.href}
                                    className="px-2.5 text-xs print:hidden"
                                >
                                    Kelola
                                </ActionButton>
                            ) : null}
                        </div>
                    </Card>
                );
            })}
        </div>
    );
}
