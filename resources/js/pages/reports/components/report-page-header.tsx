import { Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useCountUp } from '@/hooks/use-count-up';
import { cn } from '@/lib/utils';

type Props = {
    /** Jumlah aset pada seluruh hasil filter — bukan hanya halaman ini. */
    totalAssets: number;
    /** String numerik dari backend (bukan angka yang dikarang). */
    totalPurchasePrice: string;
    totalAcquisitionCost?: string;
    /** Batasan akses department (dari AssetReportQuery). */
    departmentScoped: boolean;
};

/** Bilangan bulat dengan pemisah ribuan id-ID — aman untuk null/NaN. */
const numInt = (value: number | null | undefined): string =>
    Math.round(value ?? 0).toLocaleString('id-ID');

/** Rupiah penuh sesuai DESIGN.md: `Rp1.250.000`. */
const rpFull = (value: string | number | null | undefined): string => {
    const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));

    return `Rp${numInt(Number.isFinite(parsed) ? parsed : 0)}`;
};

/** Rupiah ringkas untuk angka hero: `Rp12,5 jt`. Nilai penuh tetap di tooltip. */
const rpCompact = (value: string | number | null | undefined): string => {
    const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
    const amount = Number.isFinite(parsed) ? parsed : 0;

    if (amount === 0) {
        return 'Rp0';
    }

    const formatted = new Intl.NumberFormat('id-ID', {
        notation: 'compact',
        maximumFractionDigits: 1,
    }).format(amount);

    return `Rp${formatted}`;
};

function MoneyStat({
    label,
    value,
    scope,
    className,
}: {
    label: string;
    value: string | undefined;
    scope: string;
    className?: string;
}) {
    if (!value) {
        return null;
    }

    return (
        <div className={className}>
            <dt className="text-xs font-medium text-fc-ink-muted">{label}</dt>
            <dd>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <p className="mt-0.5 w-fit font-mono text-lg font-semibold text-fc-ink tabular-nums">
                            {rpCompact(value)}
                        </p>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                        <span className="font-mono tabular-nums">
                            {rpFull(value)}
                        </span>{' '}
                        — {scope}
                    </TooltipContent>
                </Tooltip>
            </dd>
        </div>
    );
}

/**
 * Masthead laporan: kartu opaque (tanpa glass), judul + deskripsi +
 * chip batasan akses, lalu kluster angka asimetris — satu angka hero
 * (total aset hasil filter) dan dua angka nilai dengan tooltip penjelas.
 * Semua angka berasal dari props; tidak ada angka yang dikarang.
 */
export function ReportPageHeader({
    totalAssets,
    totalPurchasePrice,
    totalAcquisitionCost,
    departmentScoped,
}: Props) {
    const count = useCountUp(totalAssets);

    return (
        <Card className="animate-in gap-6 rounded-xl border-fc-border bg-fc-panel p-5 shadow-fc duration-300 fade-in-0 fill-mode-both slide-in-from-bottom-2 sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-fc-ink-muted uppercase">
                        Laporan · Aset
                    </p>
                    <h1 className="mt-1.5 font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                        Laporan Daftar Aset
                    </h1>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-fc-ink-muted">
                        Saring, tinjau, dan ekspor daftar aset. Tabel, Excel,
                        PDF, dan halaman cetak selalu memakai satu hasil yang
                        sama sesuai filter aktif.
                    </p>
                    {departmentScoped && (
                        <p className="mt-3 inline-flex items-center gap-2 rounded-sm border border-fc-primary/20 bg-fc-primary-tint px-2.5 py-1.5 text-xs font-medium text-fc-primary">
                            <Info className="size-3.5 shrink-0" aria-hidden />
                            Anda hanya melihat aset pada department Anda.
                        </p>
                    )}
                </div>

                <div className="w-full shrink-0 lg:w-auto">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
                        <div>
                            <p className="text-xs font-medium tracking-wide text-fc-ink-muted uppercase">
                                Aset hasil filter
                            </p>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <p
                                        aria-label={`Total aset hasil filter: ${numInt(totalAssets)}`}
                                        className="mt-1 w-fit font-jakarta text-[26px] leading-none font-bold tracking-tight text-fc-ink tabular-nums sm:text-[32px] lg:text-[36px]"
                                    >
                                        {numInt(count)}
                                    </p>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    Jumlah aset pada seluruh hasil filter —
                                    bukan hanya baris halaman ini.
                                </TooltipContent>
                            </Tooltip>
                        </div>

                        <div
                            aria-hidden
                            className="hidden w-px self-stretch bg-border sm:block"
                        />

                        <dl className="flex gap-6">
                            <MoneyStat
                                label="Nilai pembelian"
                                value={totalPurchasePrice}
                                scope="total harga pembelian hasil filter"
                            />
                            <MoneyStat
                                label="Nilai perolehan"
                                value={totalAcquisitionCost}
                                scope="total nilai perolehan hasil filter"
                                className={cn(
                                    totalPurchasePrice &&
                                        'border-l border-fc-border pl-6',
                                )}
                            />
                        </dl>
                    </div>
                </div>
            </div>
        </Card>
    );
}
