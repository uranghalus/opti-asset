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
    activeFilterCount: number;
    filtersOpen: boolean;
    onToggleFilters: () => void;
    /** Rentang hasil yang sedang ditampilkan, mis. "Menampilkan 1–25 dari 128". */
    rangeLabel: string;
    /** Jumlah baris yang akan diekspor = total seluruh hasil filter. */
    exportTotal: number;
    onExport: (format: 'xlsx' | 'pdf') => void;
    onPrint: () => void;
    /** Slot kolom picker agar toolbar tetap satu baris tindakan. */
    children?: ReactNode;
};

/**
 * Toolbar laporan: rentang hasil + aksi utama (Filter, Kolom, Ekspor,
 * Cetak) dalam satu permukaan. Indikator proses berupa progress tipis di
 * kaki toolbar (bukan overlay yang menutup halaman) — konten lama tetap
 * terlihat saat partial reload berjalan.
 */
export function ReportToolbar({
    isProcessing,
    activeFilterCount,
    filtersOpen,
    onToggleFilters,
    rangeLabel,
    exportTotal,
    onExport,
    onPrint,
    children,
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
        <div className="rounded-lg border border-fc-border bg-fc-panel">
            <div className="flex flex-wrap items-center gap-2 p-3 sm:gap-3 sm:p-4">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate text-sm text-fc-ink-muted tabular-nums">
                        {rangeLabel}
                    </span>
                    {isProcessing && (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-fc-primary">
                            <Spinner className="size-3.5" />
                            Memuat data…
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onToggleFilters}
                        aria-expanded={filtersOpen}
                        aria-controls="report-filter-panel"
                        className="h-9 gap-1.5 rounded-lg border-fc-border bg-white px-3.5 text-fc-ink hover:bg-fc-track dark:bg-fc-panel"
                    >
                        <Filter className="size-4" aria-hidden />
                        Filter
                        {activeFilterCount > 0 && (
                            <span className="rounded-sm border border-fc-primary/20 bg-fc-primary-tint px-1.5 text-xs font-semibold text-fc-primary tabular-nums">
                                {activeFilterCount}
                            </span>
                        )}
                    </Button>

                    {children}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                size="sm"
                                className="h-9 gap-1.5 rounded-lg bg-fc-primary px-3.5 text-white shadow-sm hover:bg-fc-primary-hover dark:text-fc-canvas"
                            >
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
                            <DropdownMenuItem onSelect={() => onExport('xlsx')}>
                                <FileSpreadsheet
                                    className="mr-2 size-4"
                                    aria-hidden
                                />
                                Excel (.xlsx)
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => onExport('pdf')}>
                                <FileText className="mr-2 size-4" aria-hidden />
                                PDF
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={onPrint}>
                                <Printer className="mr-2 size-4" aria-hidden />
                                Halaman cetak…
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Progress tipis: hanya transform/opacity, muncul saat proses. */}
            <div
                aria-hidden={!isProcessing}
                className={cn(
                    'h-0.5 origin-top overflow-hidden transition-transform duration-200',
                    isProcessing ? 'scale-y-100' : 'scale-y-0',
                )}
            >
                <Progress
                    value={isProcessing ? progress : 0}
                    className="h-0.5 rounded-none bg-fc-primary/15"
                />
            </div>
        </div>
    );
}
