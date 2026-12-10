import { Link, router, usePage } from '@inertiajs/react';
import { Eye, MoreVertical, Pencil, QrCode, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { withReturnTo } from '@/lib/asset-return';
import { cn } from '@/lib/utils';
import { edit, labels, show } from '@/routes/tenant/assets';
import type { ClassificationLevel } from '@/types/classification';

import { assetTypeLabel, StatusPill } from './status-pill';
import type { Asset } from './types';

/**
 * Cakupan aktif (ADR 0002): baris hanya merender level BAWAH scope —
 * node scope sendiri tidak diulang setiap baris.
 */
export function scopeColumns(
    scopeLevel: ClassificationLevel | null,
): ClassificationLevel[] {
    const order: ClassificationLevel[] = [
        'group',
        'category',
        'cluster',
        'sub-cluster',
    ];

    if (!scopeLevel) {
        return order;
    }

    return order.slice(order.indexOf(scopeLevel) + 1);
}

function conditionTone(condition: string | null): string {
    switch (condition) {
        case 'Baik':
            return 'text-success-ink';
        case 'Rusak Ringan':
            return 'text-warning-ink';
        case 'Rusak Berat':
            return 'text-destructive';
        default:
            return 'text-muted-foreground';
    }
}

/**
 * Satu label klasifikasi paling atas dalam cakupan (gaya Stitch): di akar
 * menampilkan Golongan, saat drill-down menampilkan level berikutnya.
 */
function ScopeCell({
    asset,
    columns,
}: {
    asset: Asset;
    columns: ClassificationLevel[];
}) {
    const byLevel: Record<ClassificationLevel, Asset['asset_group']> = {
        group: asset.asset_group,
        category: asset.asset_category,
        cluster: asset.asset_cluster,
        'sub-cluster': asset.asset_sub_cluster,
    };

    const first = columns.map((level) => byLevel[level]).find(Boolean);

    return (
        <td className="px-2.5 py-3 text-[12px] whitespace-nowrap">
            <span className="block max-w-[150px] truncate text-muted-foreground">
                {first?.name ?? '-'}
            </span>
        </td>
    );
}

/**
 * Tabel ledger aset (gaya Stitch "Data Aset"): kode mono, nama+merek, tipe
 * teks polos, klasifikasi, lokasi & PIC, status kapsul, kondisi berwarna,
 * dan aksi ikon 28px. Baris membuka detail; kontrol dalam baris
 * menghentikan propagasi.
 */
export function AssetLedgerTable({
    assets,
    selected,
    allSelected,
    scopeLevel,
    onToggleSelect,
    onToggleAll,
    onDelete,
}: {
    assets: Asset[];
    selected: Set<string>;
    allSelected: boolean;
    scopeLevel: ClassificationLevel | null;
    onToggleSelect: (id: string) => void;
    onToggleAll: () => void;
    onDelete: (asset: Asset) => void;
}) {
    const scopeCols = scopeColumns(scopeLevel);
    const page = usePage().props as { tenant?: { code: string } | null };
    const tenantCode = page.tenant?.code as string | number;

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
                <thead>
                    <tr className="border-b border-border bg-surface-sunken text-muted-foreground">
                        <th scope="col" className="w-9 px-3 py-2.5">
                            <Checkbox
                                checked={allSelected}
                                onCheckedChange={onToggleAll}
                                aria-label="Pilih semua aset di halaman ini"
                                className="size-4"
                            />
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Kode Aset
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider uppercase"
                        >
                            Nama Aset &amp; Merek
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Tipe
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Klasifikasi
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Lokasi &amp; PIC
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Status
                        </th>
                        <th
                            scope="col"
                            className="px-2.5 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Kondisi
                        </th>
                        <th
                            scope="col"
                            className="px-3 py-2.5 text-right text-[11px] font-semibold tracking-wider whitespace-nowrap uppercase"
                        >
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                    {assets.map((asset) => {
                        const isDisposed = asset.status === 'DSP';

                        return (
                            <tr
                                key={asset.id}
                                onClick={() => {
                                    router.visit(
                                        withReturnTo(
                                            show.url({
                                                tenant: tenantCode,
                                                asset: asset.id,
                                            }),
                                        ),
                                    );
                                }}
                                className={cn(
                                    'cursor-pointer transition-colors hover:bg-surface-sunken/60',
                                    selected.has(asset.id) &&
                                        'bg-primary-muted',
                                    isDisposed && 'opacity-70 saturate-[0.6]',
                                )}
                            >
                                <td
                                    className="px-3 py-3"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Checkbox
                                        checked={selected.has(asset.id)}
                                        onCheckedChange={() =>
                                            onToggleSelect(asset.id)
                                        }
                                        aria-label={`Pilih ${asset.kode_asset ?? asset.id}`}
                                        className="size-4"
                                    />
                                </td>
                                <td className="px-2.5 py-3 font-mono text-[12px] whitespace-nowrap text-foreground tabular-nums">
                                    {asset.kode_asset ?? '-'}
                                </td>
                                <td className="max-w-[220px] px-2.5 py-3">
                                    <Link
                                        href={withReturnTo(
                                            show.url({
                                                tenant: tenantCode,
                                                asset: asset.id,
                                            }),
                                        )}
                                        onClick={(e) => e.stopPropagation()}
                                        className="block truncate text-[13px] leading-tight font-medium text-foreground transition-colors hover:text-primary"
                                    >
                                        {asset.item?.name ?? 'Tanpa nama'}
                                    </Link>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {[asset.brand, asset.model]
                                            .filter(Boolean)
                                            .join(' ') || '-'}
                                    </p>
                                </td>
                                <td className="px-2.5 py-3 text-[12px] whitespace-nowrap text-ink-body">
                                    {assetTypeLabel(asset.asset_type) ?? '-'}
                                </td>
                                <ScopeCell asset={asset} columns={scopeCols} />
                                <td className="px-2.5 py-3">
                                    <div className="max-w-[150px] truncate text-[12px] whitespace-nowrap text-foreground">
                                        {asset.location?.name ?? '-'}
                                    </div>
                                    <div className="max-w-[150px] truncate text-[11px] whitespace-nowrap text-muted-foreground">
                                        {asset.department?.nama_department ??
                                            '-'}
                                    </div>
                                </td>
                                <td className="px-2.5 py-3 whitespace-nowrap">
                                    <StatusPill value={asset.status} />
                                </td>
                                <td
                                    className={cn(
                                        'px-2.5 py-3 text-[12px] font-medium whitespace-nowrap',
                                        conditionTone(asset.condition),
                                    )}
                                >
                                    {asset.condition ?? '-'}
                                </td>
                                <td
                                    className="px-3 py-3 text-right whitespace-nowrap"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="inline-flex items-center justify-end gap-0.5">
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 rounded-md text-muted-foreground hover:bg-surface-sunken hover:text-foreground"
                                        >
                                            <Link
                                                href={withReturnTo(
                                                    show.url({
                                                        tenant: tenantCode,
                                                        asset: asset.id,
                                                    }),
                                                )}
                                                title="Lihat Detail"
                                                aria-label={`Lihat ${asset.kode_asset ?? asset.id}`}
                                            >
                                                <Eye className="size-4" />
                                            </Link>
                                        </Button>
                                        {tenantCode && (
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon"
                                                className="size-7 rounded-md text-muted-foreground hover:bg-surface-sunken hover:text-foreground"
                                            >
                                                <Link
                                                    href={labels.url(
                                                        {
                                                            tenant: tenantCode,
                                                        },
                                                        {
                                                            query: {
                                                                ids: [asset.id],
                                                            },
                                                        },
                                                    )}
                                                    title="Cetak Barcode"
                                                    aria-label={`Cetak barcode ${asset.kode_asset ?? asset.id}`}
                                                >
                                                    <QrCode className="size-4" />
                                                </Link>
                                            </Button>
                                        )}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7 rounded-md text-muted-foreground hover:bg-surface-sunken hover:text-foreground"
                                                    title="Menu Lainnya"
                                                    aria-label="Menu lainnya"
                                                >
                                                    <MoreVertical className="size-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem asChild>
                                                    <Link
                                                        href={withReturnTo(
                                                            edit.url({
                                                                tenant: tenantCode,
                                                                asset: asset.id,
                                                            }),
                                                        )}
                                                    >
                                                        <Pencil className="size-4" />
                                                        Ubah
                                                    </Link>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    onClick={() =>
                                                        onDelete(asset)
                                                    }
                                                >
                                                    <Trash2 className="size-4" />
                                                    Hapus
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
