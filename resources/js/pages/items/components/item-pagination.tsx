import { ChevronLeft, ChevronRight } from 'lucide-react';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { rangeLabel } from './item-filters';
import { PER_PAGE_OPTIONS, compactHitArea } from './item-tokens';

type PaginationProps = {
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
};

type PageItem = number | 'ellipsis';

export function buildPageWindow(current: number, last: number): PageItem[] {
    if (last <= 7) {
        return Array.from({ length: last }, (_, index) => index + 1);
    }

    const pages = new Set<number>([1, last, current - 1, current, current + 1]);
    const sorted = Array.from(pages)
        .filter((page) => page >= 1 && page <= last)
        .sort((a, b) => a - b);

    const result: PageItem[] = [];
    let previous = 0;

    for (const page of sorted) {
        if (previous > 0 && page - previous > 1) {
            result.push('ellipsis');
        }

        result.push(page);
        previous = page;
    }

    return result;
}

function PaginationNav({
    currentPage,
    lastPage,
    onPageChange,
    size,
}: PaginationProps & { size: 'desktop' | 'mobile' }) {
    const hitClass =
        size === 'desktop'
            ? "relative after:absolute after:-inset-1.5 after:content-['']"
            : "relative after:absolute after:-inset-2 after:content-['']";

    const pageButtonClass = cn(
        'inline-flex cursor-pointer items-center justify-center rounded-lg border text-[12px] leading-4 font-medium tracking-[0.1px] tabular-nums transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-40',
        hitClass,
        size === 'desktop' ? 'size-8' : 'size-7',
    );

    const navButtonClass = cn(
        'inline-flex cursor-pointer items-center gap-1 rounded-lg border border-fc-border bg-card text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-40',
        hitClass,
        size === 'desktop'
            ? 'h-[26px] px-3 text-[12px] leading-4 font-medium'
            : 'h-[25px] px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
    );

    const pages = buildPageWindow(currentPage, lastPage);

    return (
        <nav
            aria-label="Navigasi halaman master item"
            className={cn(
                'flex items-center',
                size === 'desktop' ? 'gap-2' : 'gap-1.5',
            )}
        >
            <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Halaman sebelumnya"
                className={navButtonClass}
            >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-1.5">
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
                            aria-current={
                                page === currentPage ? 'page' : undefined
                            }
                            className={cn(
                                pageButtonClass,
                                page === currentPage
                                    ? 'border-fc-primary bg-fc-primary text-white'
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
                className={navButtonClass}
            >
                <span>Berikutnya</span>
                <ChevronRight className="size-4" aria-hidden="true" />
            </button>
        </nav>
    );
}

/** Footer paginasi desktop (frame FigCraft `27072`). */
export function ItemDesktopPagination({
    from,
    to,
    total,
    perPage,
    currentPage,
    lastPage,
    onPageChange,
    onPerPageChange,
}: {
    from: number | null;
    to: number | null;
    total: number;
    perPage: number;
    onPerPageChange: (perPage: number) => void;
} & PaginationProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
                <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted tabular-nums">
                    {rangeLabel(from, to, total)}
                </span>

                <div className="flex items-center gap-1.5">
                    <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                        Baris:
                    </span>
                    <Select
                        value={String(perPage)}
                        onValueChange={(value) =>
                            onPerPageChange(Number(value))
                        }
                    >
                        <SelectTrigger
                            aria-label="Jumlah baris per halaman"
                            className={cn(
                                'relative h-6! min-h-0! w-[82px] rounded-md border-fc-border bg-card px-2 text-[11px] font-semibold text-fc-ink',
                                compactHitArea,
                            )}
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {PER_PAGE_OPTIONS.map((option) => (
                                <SelectItem key={option} value={String(option)}>
                                    {option} / hal
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <PaginationNav
                currentPage={currentPage}
                lastPage={lastPage}
                onPageChange={onPageChange}
                size="desktop"
            />
        </div>
    );
}

/** Paginasi mobile (frame FigCraft `27823`). */
export function ItemMobilePagination(props: PaginationProps) {
    return (
        <div className="flex items-center justify-center rounded-[10px] border border-fc-border bg-fc-panel px-3 py-2">
            <PaginationNav {...props} size="mobile" />
        </div>
    );
}
