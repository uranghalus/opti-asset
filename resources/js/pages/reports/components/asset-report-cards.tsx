import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import type { AssetRow } from '@/lib/asset-report-columns';
import { StatusBadge } from '@/lib/asset-status';
import { cn } from '@/lib/utils';
import { CopyButton } from './copy-button';

type Props = {
    assets: AssetRow[];
    onRowSelect?: (asset: AssetRow) => void;
    loading?: boolean;
};

const interactive = (onRowSelect: Props['onRowSelect']) =>
    typeof onRowSelect === 'function';

/** Rupiah penuh sesuai DESIGN.md: `Rp1.250.000`. */
const rpFull = (value: string | null): string => {
    const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));

    return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number.isFinite(parsed) ? parsed : 0)}`;
};

function CardShell({
    children,
    className,
    onClick,
    label,
    delay,
}: {
    children: ReactNode;
    className?: string;
    onClick?: () => void;
    label?: string;
    delay: number;
}) {
    return (
        <div
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            aria-label={label}
            onClick={onClick}
            onKeyDown={
                onClick
                    ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onClick();
                          }
                      }
                    : undefined
            }
            style={{ animationDelay: `${delay}ms` }}
            className={cn(
                'animate-in rounded-lg border border-border bg-card p-4 animation-duration-300 fade-in-0 fill-mode-both slide-in-from-bottom-2',
                onClick &&
                    'cursor-pointer transition-colors hover:bg-primary-muted/60 focus-visible:bg-primary-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                className,
            )}
        >
            {children}
        </div>
    );
}

function MetaItem({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-0.5 truncate text-sm font-medium text-foreground">
                {children}
            </p>
        </div>
    );
}

/**
 * Tampilan mobile (<768px): satu kartu per aset memuat field yang sama
 * relevan dengan tabel (bukan degradasi data). Kartu bisa diketuk untuk
 * membuka detail; aksi sentuh tetap nyaman lewat padding kartu.
 */
export function AssetReportCards({
    assets,
    onRowSelect,
    loading = false,
}: Props) {
    const canSelect = interactive(onRowSelect);

    if (loading) {
        return (
            <div className="flex flex-col gap-3" aria-busy="true">
                {Array.from({ length: 5 }).map((_, index) => (
                    <CardShell
                        key={`card-skeleton-${index}`}
                        className="flex flex-col gap-3"
                        delay={index * 40}
                    >
                        <div className="flex items-center justify-between gap-3">
                            <Skeleton className="h-5 w-32" />
                            <Skeleton className="h-5 w-20 rounded-sm" />
                        </div>
                        <Skeleton className="h-4 w-2/3" />
                        <div className="grid grid-cols-2 gap-3">
                            <Skeleton className="h-9" />
                            <Skeleton className="h-9" />
                        </div>
                    </CardShell>
                ))}
            </div>
        );
    }

    if (assets.length === 0) {
        return (
            <p className="py-10 text-center text-sm text-muted-foreground">
                Tidak ada aset untuk ditampilkan.
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            {assets.map((asset, index) => (
                <CardShell
                    key={asset.id}
                    className="flex flex-col gap-3"
                    delay={Math.min(index * 40, 240)}
                    onClick={canSelect ? () => onRowSelect?.(asset) : undefined}
                    label={
                        canSelect
                            ? `Buka detail aset ${asset.kode_asset ?? asset.id}`
                            : undefined
                    }
                >
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate font-mono text-sm font-semibold text-foreground tabular-nums">
                                {asset.kode_asset ?? '—'}
                            </span>
                            {asset.kode_asset && (
                                <CopyButton value={asset.kode_asset} />
                            )}
                        </span>
                        <StatusBadge
                            value={asset.status}
                            className="shrink-0"
                        />
                    </div>

                    <div>
                        <p className="truncate text-sm font-medium text-foreground">
                            {asset.item
                                ? `${asset.item.code ? `${asset.item.code} - ` : ''}${asset.item.name}`
                                : '—'}
                        </p>
                        {(asset.brand || asset.model) && (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {[asset.brand, asset.model]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                        <MetaItem label="Lokasi">
                            {asset.location?.name ?? '—'}
                        </MetaItem>
                        <MetaItem label="Department">
                            {asset.department?.nama_department ?? '—'}
                        </MetaItem>
                        <MetaItem label="Harga pembelian">
                            <span className="font-mono tabular-nums">
                                {rpFull(asset.purchase_price)}
                            </span>
                        </MetaItem>
                        <MetaItem label="Kondisi">
                            {asset.condition ?? '—'}
                        </MetaItem>
                    </div>

                    {canSelect && (
                        <p className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                            Ketuk untuk detail
                            <ChevronRight className="size-3.5" aria-hidden />
                        </p>
                    )}
                </CardShell>
            ))}
        </div>
    );
}
