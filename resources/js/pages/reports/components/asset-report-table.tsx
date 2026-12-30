import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { ASSET_REPORT_ALL_COLUMNS } from '@/lib/asset-report-columns';
import type { AssetRow } from '@/lib/asset-report-columns';
import { cn } from '@/lib/utils';
import { CopyButton } from './copy-button';

type Props = {
    assets: AssetRow[];
    columns: string[];
    sort: { column: string; direction: 'asc' | 'desc' };
    onSort: (column: string) => void;
    /** Saat ada, seluruh baris bisa diklik/ditekan untuk membuka detail. */
    onRowSelect?: (asset: AssetRow) => void;
    /** Baris skeleton menggantikan data selama partial reload. */
    loading?: boolean;
    className?: string;
};

const STICKY_KEY = 'kode_asset';
const SKELETON_ROWS = 8;

export function AssetReportTable({
    assets,
    columns,
    sort,
    onSort,
    onRowSelect,
    loading = false,
    className,
}: Props) {
    const visibleCols = useMemo(() => {
        return ASSET_REPORT_ALL_COLUMNS.filter((c) => columns.includes(c.key));
    }, [columns]);

    const interactive = typeof onRowSelect === 'function';

    return (
        <div
            className={cn('max-h-[70dvh] overflow-auto', className)}
            role="region"
            aria-label="Tabel laporan aset"
            aria-busy={loading || undefined}
            tabIndex={0}
        >
            <table className="w-full caption-bottom text-sm">
                <TableHeader className="sticky top-0 z-10 bg-surface-sunken">
                    <TableRow className="hover:bg-transparent">
                        {visibleCols.map((col) => {
                            const isSticky =
                                col.sticky === true || col.key === STICKY_KEY;
                            const sortKey = col.sortKey ?? col.key;
                            const isSorted = sort.column === sortKey;

                            return (
                                <TableHead
                                    key={col.key}
                                    scope="col"
                                    aria-sort={
                                        col.sortable
                                            ? isSorted
                                                ? sort.direction === 'asc'
                                                    ? 'ascending'
                                                    : 'descending'
                                                : 'none'
                                            : undefined
                                    }
                                    className={cn(
                                        'border-b border-border whitespace-nowrap',
                                        col.align === 'right' && 'text-right',
                                        col.align === 'center' && 'text-center',
                                        isSticky &&
                                            'sticky left-0 z-20 border-r border-border bg-surface-sunken',
                                    )}
                                >
                                    {col.sortable ? (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onSort(sortKey)}
                                            className="h-auto p-0 font-medium hover:bg-transparent"
                                        >
                                            {col.label}
                                            {isSorted ? (
                                                sort.direction === 'asc' ? (
                                                    <ArrowUp
                                                        className="ml-1 size-3"
                                                        aria-hidden
                                                    />
                                                ) : (
                                                    <ArrowDown
                                                        className="ml-1 size-3"
                                                        aria-hidden
                                                    />
                                                )
                                            ) : (
                                                <ArrowUpDown
                                                    className="ml-1 size-3 opacity-50"
                                                    aria-hidden
                                                />
                                            )}
                                        </Button>
                                    ) : (
                                        col.label
                                    )}
                                </TableHead>
                            );
                        })}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        Array.from({ length: SKELETON_ROWS }).map((_, row) => (
                            <TableRow
                                key={`skeleton-${row}`}
                                className="hover:bg-transparent"
                            >
                                {visibleCols.map((col, cell) => {
                                    const isSticky =
                                        col.sticky === true ||
                                        col.key === STICKY_KEY;

                                    return (
                                        <TableCell
                                            key={col.key}
                                            className={cn(
                                                col.align === 'right' &&
                                                    'text-right',
                                                col.align === 'center' &&
                                                    'text-center',
                                                isSticky &&
                                                    'sticky left-0 z-10 border-r border-border bg-card',
                                            )}
                                        >
                                            <Skeleton
                                                className={cn(
                                                    'h-4',
                                                    isSticky
                                                        ? 'w-28'
                                                        : cell % 3 === 0
                                                          ? 'w-3/4'
                                                          : 'w-1/2',
                                                )}
                                            />
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        ))
                    ) : assets.length === 0 ? (
                        <TableRow className="hover:bg-transparent">
                            <TableCell
                                colSpan={visibleCols.length}
                                className="py-10 text-center text-sm text-muted-foreground"
                            >
                                Tidak ada aset untuk ditampilkan.
                            </TableCell>
                        </TableRow>
                    ) : (
                        assets.map((asset, index) => (
                            <TableRow
                                key={asset.id}
                                tabIndex={interactive ? 0 : undefined}
                                aria-label={
                                    interactive
                                        ? `Buka detail aset ${asset.kode_asset ?? asset.id}`
                                        : undefined
                                }
                                onClick={
                                    interactive
                                        ? () => onRowSelect?.(asset)
                                        : undefined
                                }
                                onKeyDown={
                                    interactive
                                        ? (event) => {
                                              if (
                                                  event.key === 'Enter' ||
                                                  event.key === ' '
                                              ) {
                                                  event.preventDefault();
                                                  onRowSelect?.(asset);
                                              }
                                          }
                                        : undefined
                                }
                                style={{
                                    animationDelay: `${Math.min(
                                        index * 25,
                                        250,
                                    )}ms`,
                                }}
                                className={cn(
                                    'group animate-in transition-colors duration-150 animation-duration-300 fade-in-0 fill-mode-both slide-in-from-bottom-2',
                                    interactive &&
                                        'cursor-pointer hover:bg-primary-muted/60 focus-visible:bg-primary-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
                                )}
                            >
                                {visibleCols.map((col) => {
                                    const isSticky =
                                        col.sticky === true ||
                                        col.key === STICKY_KEY;

                                    return (
                                        <TableCell
                                            key={col.key}
                                            className={cn(
                                                'align-top',
                                                col.mono &&
                                                    'font-mono tabular-nums',
                                                col.align === 'right' &&
                                                    'text-right',
                                                col.align === 'center' &&
                                                    'text-center',
                                                isSticky &&
                                                    'sticky left-0 z-10 border-r border-border bg-card group-hover:bg-primary-muted group-focus-visible:bg-primary-muted',
                                            )}
                                        >
                                            {isSticky && asset.kode_asset ? (
                                                <span className="flex items-start gap-1.5">
                                                    {col.render(asset)}
                                                    <CopyButton
                                                        value={asset.kode_asset}
                                                        className="pointer-events-none opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
                                                    />
                                                </span>
                                            ) : (
                                                col.render(asset)
                                            )}
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </table>
        </div>
    );
}
