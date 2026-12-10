import { Link, usePage } from '@inertiajs/react';
import { Eye, QrCode } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import { withReturnTo } from '@/lib/asset-return';
import { cn } from '@/lib/utils';
import { labels, show } from '@/routes/tenant/assets';
import type { ClassificationLevel } from '@/types/classification';

import { assetTypeLabel, StatusPill } from './status-pill';
import type { Asset } from './types';

/**
 * Kartu bento aset (gaya Stitch "Data Aset"): kepala kode + status, nama
 * 14px + merek, lalu grid dua kolom Tipe & Klasifikasi / Lokasi & PIC, dan
 * kaki aksi Lihat Detail + Cetak Label. Pilihan kartu tetap memakai
 * checkbox yang sama dengan tabel.
 */
export function AssetCard({
    asset,
    selected,
    scopeLevel,
    onSelect,
}: {
    asset: Asset;
    selected: boolean;
    scopeLevel: ClassificationLevel | null;
    onSelect: () => void;
}) {
    const page = usePage().props as { tenant?: { code: string } | null };
    const tenantCode = page.tenant?.code as string | number;

    const order: ClassificationLevel[] = [
        'group',
        'category',
        'cluster',
        'sub-cluster',
    ];
    const byLevel: Record<ClassificationLevel, Asset['asset_group']> = {
        group: asset.asset_group,
        category: asset.asset_category,
        cluster: asset.asset_cluster,
        'sub-cluster': asset.asset_sub_cluster,
    };
    const chainLevels = scopeLevel
        ? order.slice(order.indexOf(scopeLevel) + 1)
        : order;
    const classification =
        chainLevels.map((level) => byLevel[level]).find(Boolean) ?? null;

    const brandModel =
        [asset.brand, asset.model].filter(Boolean).join(' ') || '-';
    const isDisposed = asset.status === 'DSP';

    return (
        <article
            aria-label={asset.kode_asset ?? 'Aset tanpa kode'}
            className={cn(
                'group flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors',
                'hover:border-border-strong',
                selected && 'border-primary-muted-border bg-primary-muted',
                isDisposed && 'opacity-70 saturate-[0.6]',
            )}
        >
            <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <label className="flex min-w-0 cursor-pointer items-center gap-2">
                        <Checkbox
                            checked={selected}
                            onCheckedChange={onSelect}
                            aria-label={`Pilih ${asset.kode_asset ?? asset.id}`}
                            className="size-4"
                        />
                        <span className="truncate font-mono text-[12px] text-foreground tabular-nums">
                            {asset.kode_asset ?? '-'}
                        </span>
                    </label>
                    <StatusPill value={asset.status} />
                </div>

                <div className="min-w-0">
                    <Link
                        href={withReturnTo(
                            show.url({ tenant: tenantCode, asset: asset.id }),
                        )}
                        className="block truncate text-[14px] leading-tight font-semibold text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {asset.item?.name ?? 'Tanpa nama'}
                    </Link>
                    <div className="mt-0.5 truncate text-[12px] text-muted-foreground">
                        {brandModel}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[12px]">
                    <div className="min-w-0">
                        <div className="text-[11px] text-subtle">
                            Tipe &amp; Klasifikasi
                        </div>
                        <div className="truncate font-medium text-ink-body">
                            {assetTypeLabel(asset.asset_type) ?? '-'}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                            {classification?.name ?? '-'}
                        </div>
                    </div>
                    <div className="min-w-0">
                        <div className="text-[11px] text-subtle">
                            Lokasi &amp; PIC
                        </div>
                        <div className="truncate font-medium text-foreground">
                            {asset.location?.name ?? '-'}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                            {asset.department?.nama_department ?? '-'}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                <Link
                    href={withReturnTo(
                        show.url({ tenant: tenantCode, asset: asset.id }),
                    )}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-sunken px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                    <Eye
                        aria-hidden="true"
                        className="size-[15px] text-muted-foreground"
                    />
                    <span>Lihat Detail</span>
                </Link>
                {tenantCode ? (
                    <Link
                        href={labels.url(
                            { tenant: tenantCode },
                            { query: { ids: [asset.id] } },
                        )}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[12px] font-medium text-ink-body transition-colors hover:bg-surface-sunken focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                        <QrCode
                            aria-hidden="true"
                            className="size-[15px] text-muted-foreground"
                        />
                        <span>Cetak Label</span>
                    </Link>
                ) : null}
            </div>
        </article>
    );
}
