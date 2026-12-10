import { ClipboardCheck, Info } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { num, pct } from './register-types';
import type { StockOpnameSummary } from './register-types';

/**
 * Kartu ringkasan Stock Opname / Audit Fisik gaya Figcraft (tint teal).
 *
 * Modul opname belum ada di backend, sehingga controller mengirim `null` dan
 * kartu merender empty state jujur — tanpa persentase atau angka contoh. Saat
 * sesi opname tersedia, bentuk `StockOpnameSummary` sudah siap dipakai.
 */
export function OpnameSummary({
    session,
    className,
}: {
    session: StockOpnameSummary | null;
    className?: string;
}) {
    const scannedPct = session ? pct(session.scanned, session.total) : 0;

    return (
        <section
            aria-labelledby="opname-title"
            className={cn(
                'flex h-full flex-col gap-4 rounded-xl border border-fc-teal/20 bg-fc-teal-tint p-5 shadow-fc',
                className,
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3
                        id="opname-title"
                        className="font-jakarta text-[13px] font-bold tracking-tight text-fc-ink sm:text-sm"
                    >
                        Ringkasan Stock Opname
                    </h3>
                    <p className="mt-0.5 text-[12px] text-fc-ink-muted">
                        Audit fisik & pencocokan aset
                    </p>
                </div>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            type="button"
                            aria-label="Info: Ringkasan Stock Opname"
                            className="-m-1.5 shrink-0 rounded-full p-1.5 text-fc-ink-muted transition-colors outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-teal/50"
                        >
                            <Info
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                        </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-64 text-xs leading-relaxed">
                        Ringkasan sesi stock opname berjalan: jumlah unit
                        terpindai, yang cocok, dan selisih lokasi/keberadaan.
                    </TooltipContent>
                </Tooltip>
            </div>

            {session ? (
                <>
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-fc-teal/20 bg-fc-canvas/70 px-2 py-1 text-[11px] font-semibold text-fc-teal-ink">
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-fc-teal"
                        />
                        {session.session_name}
                    </span>

                    <div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="font-jakarta text-3xl leading-none font-bold tracking-tight text-fc-ink tabular-nums">
                                {scannedPct}%
                            </span>
                            <span className="text-xs font-medium text-fc-ink-muted">
                                terpindai dari {num(session.total)} unit
                            </span>
                        </div>
                        <Progress
                            value={scannedPct}
                            aria-label={`Progres opname ${scannedPct} persen`}
                            className="mt-3 h-2 bg-fc-canvas/60 [&_[data-slot=progress-indicator]]:bg-fc-teal"
                        />
                    </div>

                    <dl className="flex flex-col gap-2 text-[13px]">
                        <div className="flex items-center justify-between gap-3">
                            <dt className="text-fc-ink-muted">
                                Matched (Sesuai)
                            </dt>
                            <dd className="font-semibold text-fc-ink tabular-nums">
                                {num(session.matched)}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <dt className="text-fc-ink-muted">
                                Belum Dipindai
                            </dt>
                            <dd className="font-semibold text-fc-ink tabular-nums">
                                {num(session.unscanned)}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                            <dt className="text-fc-ink-muted">
                                Selisih / Missing
                            </dt>
                            <dd className="font-semibold text-fc-red-ink tabular-nums">
                                {num(session.discrepancy)}
                            </dd>
                        </div>
                    </dl>
                </>
            ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-fc-teal/30 bg-fc-canvas/50 px-4 py-8 text-center">
                    <span className="flex size-11 items-center justify-center rounded-full bg-fc-teal/10 text-fc-teal">
                        <ClipboardCheck
                            aria-hidden="true"
                            className="size-5.5"
                        />
                    </span>
                    <div className="space-y-1">
                        <p className="text-[13px] font-semibold text-fc-ink">
                            Belum ada sesi stock opname
                        </p>
                        <p className="max-w-[15rem] text-[12px] leading-snug text-fc-ink-muted">
                            Ringkasan audit fisik akan tampil di sini setelah
                            sesi opname dibuat dan mulai memindai unit.
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
}
