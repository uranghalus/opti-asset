import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Props = {
    links: PaginationLink[];
    currentPage: number;
    lastPage: number;
    from: number | null;
    to: number | null;
    total: number;
    onPageChange: (url: string | null) => void;
};

const navButtonClass =
    'inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-fc-border bg-card text-xs font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-40 sm:size-9 sm:min-h-9 sm:min-w-9';

const pageButtonClass =
    'inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-40 sm:size-9 sm:min-h-9 sm:min-w-9';

/**
 * Paginasi laporan — seluruh target sentuh minimal 44px di mobile,
 * memakai link paginator server apa adanya.
 */
export function ReportPagination({
    links,
    currentPage,
    lastPage,
    from,
    to,
    total,
    onPageChange,
}: Props) {
    const previous = links[0]?.url ?? null;
    const next = links[links.length - 1]?.url ?? null;
    const pageLinks = links.slice(1, -1);

    return (
        <nav
            aria-label="Navigasi halaman laporan aset"
            className="flex flex-wrap items-center justify-between gap-3"
        >
            <p className="text-xs font-medium text-fc-ink-muted tabular-nums">
                Menampilkan {from ?? 0}–{to ?? 0} dari{' '}
                {total.toLocaleString('id-ID')} unit
            </p>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => onPageChange(previous)}
                    disabled={!previous}
                    aria-label="Halaman sebelumnya"
                    className={navButtonClass}
                >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                </button>

                <span className="min-w-14 text-center text-xs font-semibold text-fc-ink tabular-nums sm:hidden">
                    {currentPage} / {lastPage}
                </span>

                <div className="hidden items-center gap-1 sm:flex">
                    {pageLinks.map((link, index) => {
                        if (!link.url) {
                            return (
                                <span
                                    key={`ellipsis-${index}`}
                                    aria-hidden="true"
                                    className="inline-flex size-9 items-center justify-center text-xs text-fc-ink-muted"
                                >
                                    …
                                </span>
                            );
                        }

                        return (
                            <button
                                key={`${link.label}-${index}`}
                                type="button"
                                onClick={() => onPageChange(link.url)}
                                aria-label={`Halaman ${link.label}`}
                                aria-current={
                                    link.active ? 'page' : undefined
                                }
                                className={cn(
                                    pageButtonClass,
                                    link.active
                                        ? 'border-fc-primary bg-fc-primary text-white dark:text-fc-canvas'
                                        : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                                )}
                            >
                                {link.label}
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    onClick={() => onPageChange(next)}
                    disabled={!next}
                    aria-label="Halaman berikutnya"
                    className={navButtonClass}
                >
                    <ChevronRight className="size-4" aria-hidden="true" />
                </button>
            </div>
        </nav>
    );
}
