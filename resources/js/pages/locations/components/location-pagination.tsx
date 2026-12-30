import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { buildPageWindow } from '@/pages/items/components/item-pagination';
import { compactHitArea } from '@/pages/items/components/item-tokens';

import { numId } from './location-tokens';

type PageItem = number | 'ellipsis';

const pageButtonClass = cn(
    'inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border px-1.5 text-[12px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50 lg:h-8 lg:min-h-8 lg:min-w-8',
    compactHitArea,
);

function PaginationNav({
    currentPage,
    lastPage,
    label,
    onPageChange,
    size = 'desktop',
}: {
    currentPage: number;
    lastPage: number;
    label: string;
    onPageChange: (page: number) => void;
    size?: 'desktop' | 'mobile';
}) {
    const pages: PageItem[] = buildPageWindow(currentPage, lastPage);

    return (
        <nav aria-label={`Navigasi halaman ${label}`} className="flex items-center gap-1.5">
            <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className={pageButtonClass}
            >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span
                    className={cn(
                        'text-[12px] font-semibold',
                        size === 'mobile' ? 'hidden sm:inline' : 'inline',
                    )}
                >
                    Sebelumnya
                </span>
            </button>
            <div className="flex items-center gap-1">
                {pages.map((page, index) =>
                    page === 'ellipsis' ? (
                        <span
                            key={`ellipsis-${index}`}
                            aria-hidden="true"
                            className="inline-flex size-8 items-center justify-center text-[12px] text-fc-ink-muted"
                        >
                            …
                        </span>
                    ) : (
                        <button
                            key={page}
                            type="button"
                            onClick={() => onPageChange(page)}
                            aria-label={`Halaman ${page}`}
                            aria-current={page === currentPage ? 'page' : undefined}
                            className={cn(
                                pageButtonClass,
                                page === currentPage
                                    ? 'border-fc-primary bg-fc-primary text-white dark:text-fc-canvas'
                                    : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                            )}
                        >
                            {page}
                        </button>
                    ),
                )}
            </div>
            <button
                type="button"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= lastPage}
                aria-label="Halaman berikutnya"
                className={pageButtonClass}
            >
                <span
                    className={cn(
                        'text-[12px] font-semibold',
                        size === 'mobile' ? 'hidden sm:inline' : 'inline',
                    )}
                >
                    Berikutnya
                </span>
                <ChevronRight className="size-4" aria-hidden="true" />
            </button>
        </nav>
    );
}

export function locationRangeLabel(
    from: number | null,
    to: number | null,
    total: number,
    noun: string,
): string {
    if (total > 0 && from !== null && to !== null) {
        return `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} ${noun}`;
    }

    return `Menampilkan 0 dari ${numId(total)} ${noun}`;
}

export function LocationDesktopPagination({
    from,
    to,
    total,
    noun,
    currentPage,
    lastPage,
    onPageChange,
}: {
    from: number | null;
    to: number | null;
    total: number;
    noun: string;
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted tabular-nums">
                {locationRangeLabel(from, to, total, noun)}
            </span>
            <PaginationNav
                currentPage={currentPage}
                lastPage={lastPage}
                label={noun}
                onPageChange={onPageChange}
                size="desktop"
            />
        </div>
    );
}

export function LocationMobilePagination({
    currentPage,
    lastPage,
    noun,
    onPageChange,
}: {
    currentPage: number;
    lastPage: number;
    noun: string;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="flex items-center justify-center rounded-[10px] border border-fc-border bg-fc-panel px-3 py-2">
            <PaginationNav
                currentPage={currentPage}
                lastPage={lastPage}
                label={noun}
                onPageChange={onPageChange}
                size="mobile"
            />
        </div>
    );
}
