import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { numId } from '@/pages/assets/components/figma-tokens';
import { buildPageWindow } from '@/pages/items/components/item-pagination';
import { compactHitArea } from '@/pages/items/components/item-tokens';

type PageItem = number | 'ellipsis';

const pageButtonClass = cn(
    'inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border px-1.5 text-[12px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
);

export function categoryRangeLabel(from: number | null, to: number | null, total: number): string {
    if (total > 0 && from !== null && to !== null) {
        return `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} kategori`;
    }

    return `Menampilkan 0 dari ${numId(total)} kategori`;
}

type PaginationNavProps = {
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
    size?: 'desktop' | 'mobile';
};

function PaginationNav({ currentPage, lastPage, onPageChange, size = 'desktop' }: PaginationNavProps) {
    const pages: PageItem[] = buildPageWindow(currentPage, lastPage);

    return (
        <nav aria-label="Navigasi halaman kategori" className="flex items-center gap-1.5">
            <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className={pageButtonClass}
            >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className={cn('text-[12px] font-semibold', size === 'mobile' ? 'hidden sm:inline' : 'inline')}>
                    Sebelumnya
                </span>
            </button>
            <div className="flex items-center gap-1">
                {pages.map((page, index) =>
                    page === 'ellipsis' ? (
                        <span
                            key={`ellipsis-${index}`}
                            aria-hidden="true"
                            className={cn(
                                'inline-flex items-center justify-center text-[12px] text-fc-ink-muted',
                                size === 'desktop' ? 'size-8' : 'size-7',
                            )}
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
                                size === 'mobile' ? 'h-7 min-w-7' : '',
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
                <span className={cn('text-[12px] font-semibold', size === 'mobile' ? 'hidden sm:inline' : 'inline')}>
                    Berikutnya
                </span>
                <ChevronRight className="size-4" aria-hidden="true" />
            </button>
        </nav>
    );
}

/** Footer paginasi desktop (frame FigCraft `28080`). */
export function CategoryDesktopPagination({
    from,
    to,
    total,
    currentPage,
    lastPage,
    onPageChange,
}: {
    from: number | null;
    to: number | null;
    total: number;
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted tabular-nums">
                {categoryRangeLabel(from, to, total)}
            </span>
            <PaginationNav currentPage={currentPage} lastPage={lastPage} onPageChange={onPageChange} size="desktop" />
        </div>
    );
}

/** Paginasi mobile ringkas (frame FigCraft `28590`). */
export function CategoryMobilePagination({ currentPage, lastPage, onPageChange }: PaginationNavProps) {
    return (
        <div className="flex items-center justify-center rounded-[10px] border border-fc-border bg-fc-panel px-3 py-2">
            <PaginationNav currentPage={currentPage} lastPage={lastPage} onPageChange={onPageChange} size="mobile" />
        </div>
    );
}
