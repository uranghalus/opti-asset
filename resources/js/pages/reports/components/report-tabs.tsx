import {
    ArrowLeftRight,
    ClipboardCheck,
    FileBarChart2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type ReportTab = {
    key: string;
    fullLabel: string;
    shortLabel: string;
    icon: LucideIcon;
    disabled: boolean;
};

const TABS: ReportTab[] = [
    {
        key: 'assets',
        fullLabel: '1. Laporan Data Aset',
        shortLabel: '1. Data Aset',
        icon: FileBarChart2,
        disabled: false,
    },
    {
        key: 'mutation',
        fullLabel: '2. Mutasi & Disposal',
        shortLabel: '2. Mutasi',
        icon: ArrowLeftRight,
        disabled: true,
    },
    {
        key: 'opname',
        fullLabel: '3. Opname & Pemeliharaan',
        shortLabel: '3. Opname',
        icon: ClipboardCheck,
        disabled: true,
    },
];

/**
 * Menu pilihan laporan. Tab laporan lain belum tersedia sehingga dirender
 * nonaktif dengan keterangan "Segera hadir" — bukan tautan mati.
 */
export function ReportTabs() {
    return (
        <nav aria-label="Menu pilihan laporan">
            <div
                role="tablist"
                aria-label="Menu pilihan laporan"
                className="grid grid-cols-3 gap-1 rounded-[10px] border border-fc-border bg-fc-panel p-1.5 shadow-fc"
            >
                {TABS.map((tab) => {
                    const Icon = tab.icon;

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={!tab.disabled}
                            aria-disabled={tab.disabled}
                            aria-label={
                                tab.disabled
                                    ? `${tab.fullLabel} — Segera hadir`
                                    : tab.fullLabel
                            }
                            title={
                                tab.disabled
                                    ? 'Segera hadir'
                                    : undefined
                            }
                            disabled={tab.disabled}
                            className={cn(
                                'flex h-11 min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 md:text-[13px]',
                                tab.disabled
                                    ? 'cursor-not-allowed text-fc-ink-muted opacity-75'
                                    : 'bg-fc-primary text-white shadow-fc dark:text-fc-canvas',
                            )}
                        >
                            <Icon
                                className="hidden size-[18px] shrink-0 md:block"
                                strokeWidth={1.9}
                                aria-hidden="true"
                            />
                            <span className="md:hidden">
                                {tab.shortLabel}
                            </span>
                            <span className="hidden md:inline">
                                {tab.fullLabel}
                            </span>
                            {tab.disabled && (
                                <span className="hidden rounded-md bg-fc-track px-2 py-0.5 text-xs font-medium text-fc-ink-muted xl:inline">
                                    Segera hadir
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
