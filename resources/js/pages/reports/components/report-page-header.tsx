import { FileSpreadsheet, FileText, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
    onExport?: (format: 'xlsx' | 'pdf') => void;
    isProcessing?: boolean;
    /** Batasan akses department (dari AssetReportQuery). */
    departmentScoped: boolean;
};

const exportButtonClass =
    'h-11 min-h-11 gap-2 rounded-lg px-3 text-xs font-semibold shadow-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-fc-primary/40 md:h-9 md:min-h-9 md:text-[13px]';

/**
 * Header konten laporan (frame FigCraft Laporan Data Aset): judul, subjudul,
 * dan aksi ekspor langsung. Shell/topbar tetap milik AppLayout — tidak
 * menduplikasi tema atau avatar.
 */
export function ReportPageHeader({
    onExport,
    isProcessing = false,
    departmentScoped,
}: Props) {
    return (
        <header className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink md:text-[22px] md:leading-7 md:tracking-[-0.5px]">
                        <span className="md:hidden">Laporan Aset</span>
                        <span className="hidden md:inline">
                            Pusat Laporan Aset
                        </span>
                    </h1>
                    <p className="mt-1 max-w-prose text-xs leading-4 font-medium text-fc-ink-muted md:text-[12px]">
                        Rekapitulasi data aset, mutasi, disposal, stock opname,
                        dan pemeliharaan (FR-10)
                    </p>
                </div>

                {onExport && (
                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            type="button"
                            onClick={() => onExport('xlsx')}
                            disabled={isProcessing}
                            aria-label="Ekspor Excel"
                            className={cn(
                                exportButtonClass,
                                'bg-fc-green text-white hover:bg-fc-green/90 dark:text-fc-canvas',
                            )}
                        >
                            <FileSpreadsheet
                                className="size-4"
                                aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                                Ekspor Excel
                            </span>
                            <span className="sm:hidden">XLS</span>
                        </Button>
                        <Button
                            type="button"
                            onClick={() => onExport('pdf')}
                            disabled={isProcessing}
                            aria-label="Ekspor PDF"
                            className={cn(
                                exportButtonClass,
                                'bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas',
                            )}
                        >
                            <FileText className="size-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Ekspor PDF</span>
                            <span className="sm:hidden">PDF</span>
                        </Button>
                    </div>
                )}
            </div>

            {departmentScoped && (
                <p className="inline-flex w-fit items-center gap-2 rounded-lg border border-fc-sky/25 bg-fc-sky-tint px-3 py-2 text-xs font-medium text-fc-sky-deep">
                    <Info className="size-4 shrink-0" aria-hidden="true" />
                    Anda hanya melihat aset pada department Anda.
                </p>
            )}
        </header>
    );
}
