import { Link, usePage } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Inbox, Plus } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { withReturnTo } from '@/lib/asset-return';
import { cn } from '@/lib/utils';
import { create } from '@/routes/tenant/assets';
import type { ClassificationLevel } from '@/types/classification';

import { AssetCard } from './asset-card';
import { AssetLedgerTable } from './asset-ledger-table';
import type { Asset, PaginatedData } from './types';

export type AssetListView = 'cards' | 'table';

function ListPagination({
    assets,
    goToPage,
}: {
    assets: PaginatedData<Asset>;
    goToPage: (url: string | null) => void;
}) {
    const links = assets.links;
    const previous = links[0];
    const next = links[links.length - 1];
    const pages = links.slice(1, -1);

    return (
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <div className="text-[12px] text-muted-foreground tabular-nums">
                Menampilkan {assets.from ?? 0}–{assets.to ?? 0} dari{' '}
                {assets.total.toLocaleString('id-ID')} aset
            </div>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => goToPage(previous?.url ?? null)}
                    disabled={!previous?.url}
                    aria-label="Halaman sebelumnya"
                    className="flex h-7 items-center justify-center rounded-md border border-border bg-card px-2 text-muted-foreground transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft className="size-[15px]" />
                </button>

                {pages.map((link, index) => {
                    if (link.label === '...') {
                        return (
                            <span
                                key={`gap-${index}`}
                                className="px-1 text-[12px] text-muted-foreground"
                            >
                                ...
                            </span>
                        );
                    }

                    return (
                        <button
                            key={`${link.label}-${index}`}
                            type="button"
                            onClick={() => goToPage(link.url)}
                            disabled={!link.url}
                            aria-current={link.active ? 'page' : undefined}
                            className={cn(
                                'flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-[12px] font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                                link.active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'border border-border bg-card text-foreground hover:bg-surface-sunken',
                            )}
                        >
                            {link.label}
                        </button>
                    );
                })}

                <button
                    type="button"
                    onClick={() => goToPage(next?.url ?? null)}
                    disabled={!next?.url}
                    aria-label="Halaman berikutnya"
                    className="flex h-7 items-center justify-center rounded-md border border-border bg-card px-2 text-muted-foreground transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronRight className="size-[15px]" />
                </button>
            </div>
        </div>
    );
}

/**
 * Badan daftar aset (gaya Stitch "Data Aset"): grid bento tiga kolom atau
 * tabel ledger, dengan kartu paginasi terpisah untuk bento dan footer
 * menyatu untuk tabel. Kondisi kosong tampil di kartu berbingkai.
 */
export function AssetCardGrid({
    assets,
    selected,
    allSelected,
    scopeLevel,
    onToggleSelect,
    onToggleAll,
    onDelete,
    search,
    canClearFilters,
    onClearFilters,
    goToPage,
    view,
}: {
    assets: PaginatedData<Asset>;
    selected: Set<string>;
    allSelected: boolean;
    scopeLevel: ClassificationLevel | null;
    onToggleSelect: (id: string) => void;
    onToggleAll: () => void;
    onDelete: (asset: Asset) => void;
    search: string;
    canClearFilters: boolean;
    onClearFilters: () => void;
    goToPage: (url: string | null) => void;
    view: AssetListView;
}) {
    const { can } = useCan();
    const page = usePage().props as { tenant?: { code: string } | null };
    const tenantCode = page.tenant?.code;
    const canCreate = can('asset.create');

    if (assets.data.length === 0) {
        const filtered = canClearFilters || search.trim() !== '';

        return (
            <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-border bg-card px-4 py-6">
                <EmptyState
                    icon={Inbox}
                    variant="plain"
                    title={filtered ? 'Tidak ada hasil' : 'Belum ada aset'}
                    description={
                        filtered
                            ? 'Filter atau kata kunci menutup semua aset. Longgarkan filter untuk melihat lagi.'
                            : 'Catat aset pertama atau impor dari spreadsheet.'
                    }
                    action={
                        filtered ? (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={onClearFilters}
                            >
                                Bersihkan filter
                            </Button>
                        ) : canCreate && tenantCode ? (
                            <Link
                                href={withReturnTo(
                                    create.url({ tenant: tenantCode }),
                                )}
                            >
                                <Button size="sm" className="font-semibold">
                                    <Plus
                                        className="mr-2 size-4"
                                        strokeWidth={2.5}
                                    />
                                    Tambah aset
                                </Button>
                            </Link>
                        ) : undefined
                    }
                />
            </div>
        );
    }

    if (view === 'table') {
        return (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
                <AssetLedgerTable
                    assets={assets.data}
                    selected={selected}
                    allSelected={allSelected}
                    scopeLevel={scopeLevel}
                    onToggleSelect={onToggleSelect}
                    onToggleAll={onToggleAll}
                    onDelete={onDelete}
                />
                <div className="border-t border-border bg-surface-sunken px-4 py-2.5">
                    <ListPagination assets={assets} goToPage={goToPage} />
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div
                role="feed"
                aria-label="Kartu aset"
                className="grid flex-1 grid-cols-1 content-start gap-3.5 md:grid-cols-2 xl:grid-cols-3"
            >
                {assets.data.map((asset) => (
                    <AssetCard
                        key={asset.id}
                        asset={asset}
                        selected={selected.has(asset.id)}
                        scopeLevel={scopeLevel}
                        onSelect={() => onToggleSelect(asset.id)}
                    />
                ))}
            </div>

            <div className="rounded-xl border border-border bg-surface-sunken px-4 py-2.5">
                <ListPagination assets={assets} goToPage={goToPage} />
            </div>
        </div>
    );
}
