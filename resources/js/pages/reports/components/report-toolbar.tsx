import {
    ChevronDown,
    FileDown,
    FileSpreadsheet,
    FileText,
    Filter,
    Printer,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

type Props = {
    isProcessing: boolean;
    /** Rentang hasil yang sedang ditampilkan, mis. "Menampilkan 1–25 dari 128". */
    rangeLabel: string;
    onPrint: () => void;
    /** Slot kolom picker agar toolbar tetap satu baris tindakan. */
    children?: ReactNode;
    /* Props mode lama (halaman legacy) — opsional. */
    activeFilterCount?: number;
    filtersOpen?: boolean;
    onToggleFilters?: () => void;
    exportTotal?: number;
    onExport?: (format: 'xlsx' | 'pdf') => void;
};

/**
 * Toolbar laporan: rentang hasil, pemilih kolom, aksi cetak (dan di halaman
 * lama: toggle filter + menu ekspor). Indikator proses berupa progress tipis
 * di kaki toolbar (bukan overlay yang menutup halaman) — konten lama tetap
 * terlihat saat partial reload berjalan.
 */
export function ReportToolbar({
    isProcessing,
    rangeLabel,
    onPrint,
    children,
    activeFilterCount = 0,
    filtersOpen,
    onToggleFilters,
    exportTotal = 0,
    onExport,
}: Props) {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (!isProcessing) {
            return;
        }

        // Nilai hanya diubah dari dalam interval (bukan sinkron di body
        // effect) — hindari cascading render tiap kali proses dimulai.
        let firstTick = true;

        const interval = window.setInterval(() => {
            setProgress((current) => {
                if (firstTick) {
                    firstTick = false;

                    return 8;
                }

                return Math.min(92, current + 5 + Math.random() * 9);
            });
        }, 300);

        return () => window.clearInterval(interval);
    }, [isProcessing]);

    return (
        <div className="rounded-[10px] border border-fc-border bg-fc-panel shadow-fc">
            <div className="flex flex-wrap items-center gap-2 p-3 sm:gap-3 sm:p-4">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate text-xs font-medium text-fc-ink-muted tabular-nums md:text-[13px]">
                        {rangeLabel}
                    </span>
                    {isProcessing && (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-fc-indigo-ink">
                            <Spinner className="size-3.5" />
                            Memuat data…
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {onToggleFilters && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onToggleFilters}
                            aria-expanded={filtersOpen}
                            aria-controls="report-filter-panel"
                            className="h-9 gap-1.5"
                        >
                            <Filter className="size-4" aria-hidden />
                            Filter
                            {activeFilterCount > 0 && (
                                <span className="rounded-sm border border-primary-muted-border bg-primary-muted px-1.5 text-xs font-semibold text-primary tabular-nums">
                                    {activeFilterCount}
                                </span>
                            )}
                        </Button>
                    )}

                    {children}

                    {onExport && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button size="sm" className="h-9 gap-1.5">
                                    <FileDown className="size-4" aria-hidden />
                                    Ekspor
                                    <ChevronDown
                                        className="size-4 opacity-70"
                                        aria-hidden
                                    />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                                <DropdownMenuLabel>
                                    Mengekspor{' '}
                                    <span className="tabular-nums">
                                        {exportTotal.toLocaleString('id-ID')}
                                    </span>{' '}
                                    hasil terfilter
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onSelect={() => onExport('xlsx')}
                                >
                                    <FileSpreadsheet
                                        className="mr-2 size-4"
                                        aria-hidden
                                    />
                                    Excel (.xlsx)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onSelect={() => onExport('pdf')}
                                >
                                    <FileText
                                        className="mr-2 size-4"
                                        aria-hidden
                                    />
                                    PDF
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={onPrint}>
                                    <Printer
                                        className="mr-2 size-4"
                                        aria-hidden
                                    />
                                    Halaman cetak…
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onPrint}
                        disabled={isProcessing}
                        className="h-11 min-h-11 gap-1.5 rounded-lg border-fc-border bg-card px-3 text-xs font-semibold text-fc-ink shadow-none hover:bg-fc-track md:h-9 md:min-h-9 md:text-[13px]"
                    >
                        <Printer className="size-4" aria-hidden />
                        Cetak
                    </Button>
                </div>
            </div>

            {/* Progress tipis: hanya transform/opacity, muncul saat proses. */}
            <div
                aria-hidden={!isProcessing}
                className={cn(
                    'h-0.5 origin-top overflow-hidden rounded-b-[10px] transition-transform duration-200',
                    isProcessing ? 'scale-y-100' : 'scale-y-0',
                )}
            >
                <Progress
                    value={isProcessing ? progress : 0}
                    className="h-0.5 rounded-none bg-primary/15"
                />
            </div>
        </div>
    );
}
