import { cn } from '@/lib/utils';
import { num } from './register-types';
import type { AssetTypeSlice, Stats } from './register-types';

function share(count: number, total: number): number {
    if (total <= 0) {
        return 0;
    }

    return Math.round((count / total) * 1000) / 10;
}

function shareLabel(value: number): string {
    return value.toLocaleString('id-ID', {
        maximumFractionDigits: 1,
    });
}

function MetricCell({
    label,
    value,
    unit,
    note,
    tone = 'neutral',
    className,
}: {
    label: string;
    value: string;
    unit?: string;
    note: string;
    tone?: 'success' | 'warning' | 'danger' | 'neutral';
    className?: string;
}) {
    return (
        <div
            className={cn('flex flex-col justify-between gap-3 p-5', className)}
        >
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[26px] leading-8 font-semibold text-foreground tabular-nums">
                    {value}
                    {unit ? (
                        <span className="ml-1 text-sm font-medium text-muted-foreground">
                            {unit}
                        </span>
                    ) : null}
                </span>
                <span
                    className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums',
                        tone === 'success' && 'bg-success/10 text-success',
                        tone === 'warning' && 'bg-warning/10 text-warning',
                        tone === 'danger' &&
                            'bg-destructive/10 text-destructive',
                        tone === 'neutral' && 'bg-muted text-muted-foreground',
                    )}
                >
                    {note}
                </span>
            </div>
        </div>
    );
}

/**
 * Bento hero dashboard: kartu gelap total inventaris (komposisi tipe aset)
 * di kiri dan matriks 2×2 metrik operasional di kanan.
 *
 * Semua angka berasal dari props. Dataset yang belum dimiliki backend
 * (tenggat peminjaman, jadwal servis, sesi stock opname) tampil sebagai
 * catatan netral — bukan angka contoh.
 */
export function InventoryHero({
    stats,
    assetByType,
    integrityScore,
}: {
    stats: Stats;
    assetByType: AssetTypeSlice[];
    integrityScore: number;
}) {
    const total = stats.total_assets;
    const byStatus = stats.asset_by_status;

    const fixedAssets =
        assetByType.find((slice) => slice.type === 'fixed_asset')?.count ?? 0;
    const equipment =
        assetByType.find((slice) => slice.type === 'equipment')?.count ?? 0;
    const unclassified = Math.max(total - fixedAssets - equipment, 0);

    const fixedShare = share(fixedAssets, total);
    const equipmentShare = share(equipment, total);
    const unclassifiedShare = share(unclassified, total);

    return (
        <section
            aria-label="Ringkasan inventaris aset"
            className="grid w-full grid-cols-1 overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-12 print:break-inside-avoid"
        >
            <div className="flex flex-col justify-between gap-6 bg-hero p-5 text-hero-foreground lg:col-span-4">
                <div>
                    <p className="text-[11px] font-medium tracking-wider text-hero-foreground/70 uppercase">
                        Total Inventaris Terkelola
                    </p>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-[44px] leading-12 font-semibold tracking-tight tabular-nums">
                            {num(total)}
                        </span>
                        <span className="text-sm text-hero-foreground/70">
                            Unit Aset
                        </span>
                    </div>
                </div>

                <div className="space-y-3">
                    <div
                        role="img"
                        aria-label={`Komposisi tipe aset: ${num(fixedAssets)} aktiva tetap, ${num(equipment)} peralatan, ${num(unclassified)} belum diklasifikasi`}
                        className="flex h-1.5 w-full overflow-hidden rounded-full bg-hero-foreground/20"
                    >
                        <div
                            className="h-full bg-accent-brand"
                            style={{ width: `${fixedShare}%` }}
                        />
                        <div
                            className="h-full bg-hero-foreground/40"
                            style={{ width: `${equipmentShare}%` }}
                        />
                        <div
                            className="h-full bg-hero-foreground/10"
                            style={{ width: `${unclassifiedShare}%` }}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="size-2 shrink-0 rounded-full bg-accent-brand"
                            />
                            <span className="truncate text-xs text-hero-foreground tabular-nums">
                                {num(fixedAssets)} Aktiva Tetap (
                                {shareLabel(fixedShare)}%)
                            </span>
                        </div>
                        <div className="flex min-w-0 items-center gap-2">
                            <span
                                aria-hidden="true"
                                className="size-2 shrink-0 rounded-full bg-hero-foreground/40"
                            />
                            <span className="truncate text-xs text-hero-foreground/70 tabular-nums">
                                {num(equipment)} Peralatan (
                                {shareLabel(equipmentShare)}%)
                            </span>
                        </div>
                        {unclassified > 0 ? (
                            <div className="col-span-2 flex min-w-0 items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className="size-2 shrink-0 rounded-full bg-hero-foreground/10"
                                />
                                <span className="truncate text-xs text-hero-foreground/70 tabular-nums">
                                    {num(unclassified)} Belum ditentukan (
                                    {shareLabel(unclassifiedShare)}%)
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 bg-card sm:grid-cols-2 lg:col-span-8">
                <MetricCell
                    label="Siap Operasional (ACT)"
                    value={num(byStatus.ACT)}
                    unit="Unit"
                    note={`${num(integrityScore)}% Terklasifikasi`}
                    tone="success"
                    className="border-b border-border sm:border-r"
                />
                <MetricCell
                    label="Sedang Dipinjam (LOAN)"
                    value={num(byStatus.LOAN)}
                    unit="Unit"
                    note={
                        byStatus.LOAN > 0
                            ? 'Tenggat belum dilacak'
                            : 'Tidak ada peminjaman'
                    }
                    tone="neutral"
                    className="border-b border-border"
                />
                <MetricCell
                    label="Dalam Perbaikan (RPR)"
                    value={num(byStatus.RPR)}
                    unit="Unit"
                    note={
                        byStatus.RPR > 0
                            ? 'Jadwal servis belum tersedia'
                            : 'Tidak ada perbaikan'
                    }
                    tone={byStatus.RPR > 0 ? 'warning' : 'neutral'}
                    className="border-b border-border sm:border-r sm:border-b-0"
                />
                <MetricCell
                    label="Akurasi Stock Opname"
                    value="—"
                    note="Belum ada sesi opname"
                    tone="neutral"
                />
            </div>
        </section>
    );
}
