import { ChevronLeft, ChevronRight } from 'lucide-react';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { buildPageWindow } from '@/pages/items/components/item-pagination';
import { compactHitArea, numId } from '@/pages/items/components/item-tokens';

import { PER_PAGE_OPTIONS, rangeLabel } from './employee-tokens';

type PaginationProps = {
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
};

const pageButtonClass = cn(
    'inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border px-1.5 text-[12px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50 lg:h-8 lg:min-h-8 lg:min-w-8',
    compactHitArea,
);

function PaginationNav({
    currentPage,
    lastPage,
    onPageChange,
    size = 'desktop',
}: PaginationProps & { size?: 'desktop' | 'mobile' }) {
    const pages = buildPageWindow(currentPage, lastPage);

    return (
        <nav
            aria-label="Navigasi halaman karyawan"
            className="flex items-center gap-1.5"
        >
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
                            aria-current={
                                page === currentPage ? 'page' : undefined
                            }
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

/** Footer paginasi desktop menempel di panel tabel (frame `30587`). */
export function EmployeeDesktopPagination({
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-fc-border-soft bg-card px-4 py-3">
            <div className="flex items-center gap-3">
                <p className="text-[12px] leading-4 font-medium text-fc-ink-muted tabular-nums">
                    {rangeLabel(from, to, total)}
                </p>
                <Select
                    value={String(perPage)}
                    onValueChange={(value) => onPerPageChange(Number(value))}
                >
                    <SelectTrigger
                        aria-label="Jumlah karyawan per halaman"
                        className="h-8! w-[92px] rounded-lg border-fc-border bg-card text-[12px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {PER_PAGE_OPTIONS.map((option) => (
                            <SelectItem key={option} value={String(option)}>
                                {numId(option)} / hal
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <PaginationNav
                currentPage={currentPage}
                lastPage={lastPage}
                onPageChange={onPageChange}
            />
        </div>
    );
}

/** Paginasi mobile: rentang data + tombol sebelumnya/berikutnya. */
export function EmployeeMobilePagination({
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
} & PaginationProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                {rangeLabel(from, to, total)}
            </p>
            <PaginationNav
                currentPage={currentPage}
                lastPage={lastPage}
                onPageChange={onPageChange}
                size="mobile"
            />
        </div>
    );
}
