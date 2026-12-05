import { cn } from '@/lib/utils';
import { num, pct } from './register-types';
import type { ConditionSlice, Stats } from './register-types';

const STATUS_SEGMENTS = [
    {
        key: 'ACT',
        label: 'Aktif (ACT)',
        color: 'bg-success',
        dot: 'bg-success',
    },
    {
        key: 'LOAN',
        label: 'Dipinjam (LOAN)',
        color: 'bg-chart-2',
        dot: 'bg-chart-2',
    },
    {
        key: 'RPR',
        label: 'Perbaikan (RPR)',
        color: 'bg-warning',
        dot: 'bg-warning',
    },
    {
        key: 'MUT',
        label: 'Mutasi (MUT)',
        color: 'bg-primary',
        dot: 'bg-primary',
    },
    {
        key: 'DSP',
        label: 'Disposed (DSP)',
        color: 'bg-border-strong',
        dot: 'bg-border-strong',
    },
] as const;

const CONDITION_TONE: Record<string, { bar: string; dot: string }> = {
    Baik: { bar: 'bg-success', dot: 'bg-success' },
    'Rusak Ringan': { bar: 'bg-warning', dot: 'bg-warning' },
    'Rusak Berat': { bar: 'bg-destructive', dot: 'bg-destructive' },
    'Tidak dicatat': { bar: 'bg-border-strong', dot: 'bg-border-strong' },
};

/**
 * Kartu telemetri "Siklus Status & Kondisi Fisik Aset": bar multi-segmen
 * status aset (ACT/LOAN/RPR/MUT/DSP) + chip legenda, lalu tiga baris kondisi
 * fisik dari kolom `condition` aset. Persentase dihitung dari total nyata;
 * total nol tidak pernah menghasilkan NaN.
 */
export function StatusConditionCard({
    stats,
    conditions,
    className,
}: {
    stats: Stats;
    conditions: ConditionSlice[];
    className?: string;
}) {
    const total = stats.total_assets;
    const byStatus = stats.asset_by_status;
    const conditionTotal = conditions.reduce(
        (sum, slice) => sum + slice.count,
        0,
    );

    return (
        <section
            aria-labelledby="status-condition-title"
            className={cn(
                'flex flex-col justify-between rounded-lg border border-border bg-card print:break-inside-avoid',
                className,
            )}
        >
            <div className="space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                    <h2
                        id="status-condition-title"
                        className="text-base font-semibold text-foreground"
                    >
                        Siklus Status &amp; Kondisi Fisik Aset
                    </h2>
                    <span className="text-[11px] tracking-wider text-muted-foreground uppercase tabular-nums">
                        {num(total)} Total
                    </span>
                </div>

                <div
                    role="img"
                    aria-label={STATUS_SEGMENTS.map(
                        (segment) =>
                            `${segment.label}: ${num(byStatus[segment.key])}`,
                    ).join(', ')}
                    className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
                >
                    {STATUS_SEGMENTS.map((segment) => {
                        const value = byStatus[segment.key];
                        const width = pct(value, total);

                        return value > 0 ? (
                            <div
                                key={segment.key}
                                className={cn('h-full', segment.color)}
                                style={{ width: `${width}%` }}
                                title={`${segment.label}: ${num(value)}`}
                            />
                        ) : null;
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_SEGMENTS.map((segment) => (
                        <span
                            key={segment.key}
                            className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground tabular-nums"
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'size-2 rounded-full',
                                    segment.dot,
                                )}
                            />
                            {segment.label} {num(byStatus[segment.key])}
                        </span>
                    ))}
                </div>
            </div>

            <div className="space-y-3 border-t border-border p-5">
                <p className="text-sm font-semibold text-foreground tabular-nums">
                    Kondisi Fisik ({num(conditionTotal)} Unit)
                </p>

                {conditions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                        Belum ada data kondisi fisik aset.
                    </p>
                ) : (
                    <div className="space-y-2.5">
                        {conditions.map((slice) => {
                            const tone =
                                CONDITION_TONE[slice.condition] ??
                                CONDITION_TONE['Tidak dicatat'];
                            const value = pct(slice.count, conditionTotal);

                            return (
                                <div
                                    key={slice.condition}
                                    className="grid grid-cols-12 items-center gap-2"
                                >
                                    <span className="col-span-4 text-xs text-foreground sm:col-span-3">
                                        {slice.condition}
                                    </span>
                                    <div className="col-span-5 h-2 overflow-hidden rounded-full bg-muted sm:col-span-6">
                                        <div
                                            className={cn(
                                                'h-full rounded-full',
                                                tone.bar,
                                            )}
                                            style={{ width: `${value}%` }}
                                        />
                                    </div>
                                    <span className="col-span-3 text-right text-[11px] font-medium text-foreground tabular-nums">
                                        {num(slice.count)} unit ({value}%)
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}
