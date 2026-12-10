import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { numId } from './figma-tokens';

/**
 * Footer paginasi (frame FigCraft `1324`): ringkasan "Menampilkan A–B dari N"
 * di kiri, navigasi halaman di kanan (sebelumnya/berikutnya + nomor halaman).
 */
export function AssetPaginationFooter({
    from,
    to,
    total,
    currentPage,
    lastPage,
    onChangePage,
}: {
    from: number;
    to: number;
    total: number;
    currentPage: number;
    lastPage: number;
    onChangePage: (page: number) => void;
}) {
    const pages = pageWindow(currentPage, lastPage);

    return (
        <div className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-card px-3 py-3 shadow-fc md:flex-row md:items-center md:justify-between">
            <span className="text-[13px] leading-[18px] text-fc-ink-muted tabular-nums">
                {from > 0
                    ? `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} Unit`
                    : `Belum ada unit untuk filter ini (total ${numId(total)} unit terdaftar)`}
            </span>

            <nav
                aria-label="Navigasi halaman tabel"
                className="flex items-center gap-1"
            >
                <PageButton
                    disabled={currentPage <= 1}
                    onClick={() => onChangePage(currentPage - 1)}
                    label="Sebelumnya"
                    icon={<ChevronLeft className="size-4" aria-hidden="true" />}
                />

                {pages.map((page) =>
                    page === 'gap' ? (
                        <span
                            key={`gap-${page}`}
                            className="px-1 text-[12px] text-fc-ink-muted"
                        >
                            …
                        </span>
                    ) : (
                        <PageButton
                            key={page}
                            active={page === currentPage}
                            onClick={() => onChangePage(page)}
                            label={String(page)}
                        />
                    ),
                )}

                <PageButton
                    disabled={currentPage >= lastPage}
                    onClick={() => onChangePage(currentPage + 1)}
                    label="Berikutnya"
                    icon={
                        <ChevronRight className="size-4" aria-hidden="true" />
                    }
                />
            </nav>
        </div>
    );
}

function PageButton({
    onClick,
    label,
    active = false,
    disabled = false,
    icon,
}: {
    onClick: () => void;
    label: string;
    active?: boolean;
    disabled?: boolean;
    icon?: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'inline-flex h-[26px] items-center gap-1 rounded-md border px-2 text-[12px] font-medium transition-colors duration-150',
                active
                    ? 'border-transparent bg-fc-primary text-white'
                    : 'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                disabled && 'cursor-not-allowed opacity-40',
            )}
        >
            {icon}
            {label}
        </button>
    );
}

/** Jendela halaman maksimal 5 slot dengan elipsis (1 … 4 5 6 … 161). */
function pageWindow(current: number, last: number): Array<number | 'gap'> {
    if (last <= 5) {
        return Array.from({ length: last }, (_, i) => i + 1);
    }

    const window = [1];

    if (current > 3) {
        window.push('gap');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);

    for (let page = start; page <= end; page++) {
        window.push(page);
    }

    if (current < last - 2) {
        window.push('gap');
    }

    window.push(last);

    return window;
}
