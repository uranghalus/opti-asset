import { Info } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { num, share } from './register-types';
import type {
    ClassificationSlice,
    ConditionSlice,
    Stats,
} from './register-types';

const shell =
    'flex h-full flex-col gap-4 rounded-xl border border-fc-border bg-fc-panel p-5 shadow-fc';

function CardHeader({ title, tooltip }: { title: string; tooltip: string }) {
    return (
        <div className="flex items-center justify-between gap-2">
            <h3 className="font-jakarta text-[13px] font-bold tracking-tight text-fc-ink sm:text-sm">
                {title}
            </h3>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Info: ${title}`}
                        className="-m-1.5 shrink-0 rounded-full p-1.5 text-fc-ink-muted transition-colors outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                    >
                        <Info
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                    </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-64 text-xs leading-relaxed">
                    {tooltip}
                </TooltipContent>
            </Tooltip>
        </div>
    );
}

function SegmentedBar({
    segments,
    ariaLabel,
}: {
    segments: { value: number; percent: number; color: string }[];
    ariaLabel: string;
}) {
    return (
        <div
            role="img"
            aria-label={ariaLabel}
            className="flex h-3 w-full overflow-hidden rounded-full bg-fc-track"
        >
            {segments.map((segment) =>
                segment.percent > 0 ? (
                    <div
                        key={`${segment.color}-${segment.value}`}
                        style={{
                            width: `${segment.percent}%`,
                            backgroundColor: segment.color,
                        }}
                        className="h-full"
                    />
                ) : null,
            )}
        </div>
    );
}

type LegendRow = {
    key: string;
    dot: string;
    label: string;
    count: number;
    percent: number;
    hint?: string;
};

function LegendList({ rows }: { rows: LegendRow[] }) {
    return (
        <ul className="flex flex-col gap-2.5">
            {rows.map((row) => (
                <li
                    key={row.key}
                    className="flex items-center justify-between gap-3 text-[13px]"
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: row.dot }}
                        />
                        <span className="min-w-0">
                            <span className="block truncate font-medium text-fc-ink">
                                {row.label}
                            </span>
                            {row.hint ? (
                                <span className="block text-[11px] leading-tight text-fc-ink-muted">
                                    {row.hint}
                                </span>
                            ) : null}
                        </span>
                    </span>
                    <span className="shrink-0 font-semibold text-fc-ink tabular-nums">
                        {num(row.count)}{' '}
                        <span className="font-medium text-fc-ink-muted">
                            Unit ({row.percent}%)
                        </span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

const LIFECYCLE_SEGMENTS = [
    { status: 'ACT', label: 'Aktif (ACT)', color: 'var(--fc-green)' },
    { status: 'LOAN', label: 'Dipinjamkan (LOAN)', color: 'var(--fc-amber)' },
    { status: 'RPR', label: 'Dalam Perbaikan (RPR)', color: 'var(--fc-red)' },
    { status: 'MUT', label: 'Dimutasi (MUT)', color: 'var(--fc-sky)' },
    { status: 'DSP', label: 'Dihapus (DSP)', color: 'var(--fc-violet)' },
] as const;

export function LifecycleStatusCard({ stats }: { stats: Stats }) {
    const total = stats.total_assets;
    const values = LIFECYCLE_SEGMENTS.map(
        (segment) => stats.asset_by_status[segment.status],
    );
    const percents = share(values, total);

    const rows: LegendRow[] = LIFECYCLE_SEGMENTS.map((segment, index) => ({
        key: segment.status,
        dot: segment.color,
        label: segment.label,
        count: values[index],
        percent: percents[index],
    })).filter((row) => row.count > 0);

    return (
        <section aria-label="Status siklus hidup aset" className={shell}>
            <CardHeader
                title="Status Siklus Hidup Aset"
                tooltip="Sebaran unit berdasarkan status siklus hidup: Aktif, Dipinjamkan, Dalam Perbaikan, Dimutasi, dan Dihapus (Disposed)."
            />
            {rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-fc-ink-muted">
                    Belum ada aset yang tercatat.
                </p>
            ) : (
                <>
                    <SegmentedBar
                        segments={rows.map((row) => ({
                            value: row.count,
                            percent: row.percent,
                            color: row.dot,
                        }))}
                        ariaLabel="Proporsi status siklus hidup aset"
                    />
                    <LegendList rows={rows} />
                </>
            )}
        </section>
    );
}

const CONDITION_META: Record<string, { color: string; hint?: string }> = {
    Baik: { color: 'var(--fc-green)', hint: 'Layak operasional' },
    'Rusak Ringan': {
        color: 'var(--fc-amber)',
        hint: 'Butuh perawatan ringan',
    },
    'Rusak Berat': {
        color: 'var(--fc-red)',
        hint: 'Rekomendasi perbaikan/disposal',
    },
    'Tidak dicatat': { color: 'var(--fc-neutral)' },
};

const CONDITION_FALLBACK = { color: 'var(--fc-neutral)' };

export function ConditionCard({
    breakdown,
    total,
}: {
    breakdown: ConditionSlice[];
    total: number;
}) {
    const percents = share(
        breakdown.map((slice) => slice.count),
        total,
    );

    const rows: LegendRow[] = breakdown
        .map((slice, index) => ({
            key: slice.condition,
            dot:
                CONDITION_META[slice.condition]?.color ??
                CONDITION_FALLBACK.color,
            label: slice.condition,
            hint: CONDITION_META[slice.condition]?.hint,
            count: slice.count,
            percent: percents[index],
        }))
        .filter((row) => row.count > 0);

    return (
        <section aria-label="Kondisi fisik aset" className={shell}>
            <CardHeader
                title="Kondisi Fisik Aset"
                tooltip="Kondisi Fisik dicatat terpisah dan diperbarui saat Stock Opname atau inspeksi lapangan."
            />
            {rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-fc-ink-muted">
                    Belum ada catatan kondisi fisik aset.
                </p>
            ) : (
                <>
                    <SegmentedBar
                        segments={rows.map((row) => ({
                            value: row.count,
                            percent: row.percent,
                            color: row.dot,
                        }))}
                        ariaLabel="Proporsi kondisi fisik aset"
                    />
                    <LegendList rows={rows} />
                </>
            )}
        </section>
    );
}

const CLASSIFICATION_COLORS = [
    'var(--fc-primary)',
    'var(--fc-teal)',
    'var(--fc-amber)',
    'var(--fc-sky)',
];

export function ClassificationCard({
    slices,
}: {
    slices: ClassificationSlice[];
}) {
    const max = Math.max(...slices.map((slice) => slice.count), 0);

    return (
        <section
            aria-label="Sebaran klasifikasi aset"
            className={cn(shell, 'gap-5')}
        >
            <CardHeader
                title="Sebaran Klasifikasi"
                tooltip="Empat grup klasifikasi aset terbesar tenant ini, diurutkan dari populasi terbanyak."
            />
            {slices.length === 0 ? (
                <p className="py-6 text-center text-sm text-fc-ink-muted">
                    Belum ada klasifikasi aset yang terisi.
                </p>
            ) : slices.length === 1 ? (
                <div className="flex flex-1 flex-col justify-center gap-1">
                    <span className="text-[13px] font-medium text-fc-ink">
                        {slices[0].name}
                    </span>
                    <span className="font-jakarta text-2xl font-bold text-fc-ink tabular-nums">
                        {num(slices[0].count)}{' '}
                        <span className="text-xs font-medium text-fc-ink-muted">
                            Unit
                        </span>
                    </span>
                    <span className="text-[12px] text-fc-ink-muted">
                        Seluruh populasi aset tercatat pada satu grup
                        klasifikasi.
                    </span>
                </div>
            ) : (
                <ul className="flex flex-col gap-4">
                    {slices.map((slice, index) => (
                        <li key={slice.name} className="flex flex-col gap-1.5">
                            <div className="flex items-baseline justify-between gap-3 text-[13px]">
                                <span className="min-w-0 truncate font-medium text-fc-ink">
                                    {slice.name}
                                </span>
                                <span className="shrink-0 font-semibold text-fc-ink tabular-nums">
                                    {num(slice.count)}{' '}
                                    <span className="font-medium text-fc-ink-muted">
                                        Unit
                                    </span>
                                </span>
                            </div>
                            <div
                                aria-hidden="true"
                                className="h-2 w-full overflow-hidden rounded-full bg-fc-track"
                            >
                                <div
                                    className="h-full rounded-full"
                                    style={{
                                        width: `${max > 0 ? (slice.count / max) * 100 : 0}%`,
                                        backgroundColor:
                                            CLASSIFICATION_COLORS[
                                                index %
                                                    CLASSIFICATION_COLORS.length
                                            ],
                                    }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
