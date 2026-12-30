import { Link } from '@inertiajs/react';
import { Boxes, Plus, Search, SlidersHorizontal, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { create } from '@/routes/tenant/assets';
import { AssetWideRow } from './asset-bento-card';
import type { GroupSection } from './asset-browse-types';
import { AssetPaginationFooter } from './asset-pagination-footer';
import { AssetPopulationSummary } from './asset-population-summary';
import { numId } from './figma-tokens';
import type { Asset } from './types';

type ViewMode = 'bento' | 'table';

/**
 * Inventaris mobile (frame FigCraft `1556`): judul halaman + CTA tambah,
 * kartu ringkasan 2 kolom, baris pencarian + tombol Filter, chip klasifikasi
 * horizontal, tab mode tampilan, lalu daftar aset dikelompokkan per
 * klasifikasi dan footer paginasi.
 */
export function AssetMobileInventaris({
    summary,
    filteredTotal,
    search,
    onSearchChange,
    onOpenFilters,
    tree,
    selectedId,
    onSelectGroup,
    view,
    onViewChange,
    sections,
    totalAssets,
    tenantCode,
    selected,
    onToggleSelect,
    pagination,
}: {
    summary: {
        total: number;
        fixed_asset: number;
        equipment: number;
        active: number;
        fixed_asset_pct: number;
        equipment_pct: number;
    };
    filteredTotal: number;
    search: string;
    onSearchChange: (value: string) => void;
    onOpenFilters: () => void;
    tree: Array<{ id: string; name: string; asset_count: number }>;
    selectedId: string | null;
    onSelectGroup: (nodeId: string) => void;
    view: ViewMode;
    onViewChange: (view: ViewMode) => void;
    sections: GroupSection[];
    totalAssets: number;
    tenantCode: string;
    selected: Set<string>;
    onToggleSelect: (id: string) => void;
    pagination: {
        from: number;
        to: number;
        total: number;
        currentPage: number;
        lastPage: number;
        onChangePage: (page: number) => void;
    };
}) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="truncate font-jakarta text-[18px] leading-[24px] font-semibold text-fc-ink">
                        Data Aset & Klasifikasi
                    </h1>
                    <p className="truncate text-[13px] leading-[18px] text-fc-ink-muted">
                        Direktori fisik lintas cabang
                    </p>
                </div>

                <Button
                    asChild
                    className="h-[34px] min-h-[34px] shrink-0 gap-1 rounded-lg bg-fc-primary px-3 text-[13px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                >
                    <Link href={create.url({ tenant: tenantCode })}>
                        <Plus className="size-4" aria-hidden="true" />
                        Tambah
                    </Link>
                </Button>
            </div>

            <AssetPopulationSummary
                summary={summary}
                filteredTotal={filteredTotal}
                compact
            />

            <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-fc-ink-muted"
                        aria-hidden="true"
                    />
                    <Input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari kode, nama, PIC..."
                        aria-label="Cari aset"
                        className="h-11 rounded-[13px] border-fc-border bg-card pr-10 pl-9 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30 md:text-[13px]"
                    />
                    {search && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onSearchChange('')}
                            aria-label="Hapus kata kunci pencarian"
                            className="absolute top-1/2 right-1.5 size-7 min-h-7 min-w-7 -translate-y-1/2 rounded-full p-0 text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 sm:size-7 sm:min-h-7 sm:min-w-7"
                        >
                            <X className="size-3.5" aria-hidden="true" />
                        </Button>
                    )}
                </div>
                <Button
                    variant="ghost"
                    onClick={onOpenFilters}
                    className="h-11 shrink-0 gap-1.5 rounded-[13px] border border-fc-border bg-card px-3 text-[13px] font-semibold text-fc-ink"
                >
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Filter
                </Button>
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                <ClassificationChip
                    active={!selectedId}
                    onClick={() => onSelectGroup('')}
                    label={`Semua (${numId(totalAssets)})`}
                />
                {tree.map((node) => (
                    <ClassificationChip
                        key={node.id}
                        active={selectedId === node.id}
                        onClick={() => onSelectGroup(node.id)}
                        label={`${node.name} (${numId(node.asset_count ?? 0)})`}
                    />
                ))}
            </div>

            <div
                role="tablist"
                aria-label="Mode tampilan data aset"
                className="flex h-[42px] items-center gap-1 rounded-lg bg-fc-track p-1"
            >
                <MobileViewTab
                    active={view === 'bento'}
                    onClick={() => onViewChange('bento')}
                    label="Bento Grid"
                />
                <MobileViewTab
                    active={view === 'table'}
                    onClick={() => onViewChange('table')}
                    label="Tabel Ringkas"
                />
            </div>

            <div className="flex flex-col gap-4">
                {sections.map((section) => (
                    <section key={section.key} className="flex flex-col gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-fc-sky-tint text-fc-sky">
                                <Boxes
                                    className="size-[17px]"
                                    aria-hidden="true"
                                />
                            </span>
                            <h3 className="min-w-0 flex-1 truncate font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">
                                {section.name}
                            </h3>
                            <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-fc-sky-tint px-2 text-[12px] font-medium text-fc-sky-deep tabular-nums">
                                {numId(section.count)} Unit
                            </span>
                        </div>

                        <div className="flex flex-col gap-2">
                            {section.assets.map((asset) => (
                                <AssetWideRow
                                    key={asset.id}
                                    asset={asset}
                                    tenantCode={tenantCode}
                                    selected={selected.has(asset.id)}
                                    onToggleSelect={onToggleSelect}
                                />
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <AssetPaginationFooter
                from={pagination.from}
                to={pagination.to}
                total={pagination.total}
                currentPage={pagination.currentPage}
                lastPage={pagination.lastPage}
                onChangePage={pagination.onChangePage}
            />
        </div>
    );
}

function ClassificationChip({
    active,
    onClick,
    label,
}: {
    active: boolean;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border px-3 text-[12px] font-medium transition-colors duration-150',
                active
                    ? 'border-fc-primary/20 bg-fc-primary-tint text-fc-indigo-ink'
                    : 'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
            )}
        >
            {label}
        </button>
    );
}

function MobileViewTab({
    active,
    onClick,
    label,
}: {
    active: boolean;
    onClick: () => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            onClick={onClick}
            className={cn(
                'inline-flex h-[34px] flex-1 items-center justify-center gap-1.5 rounded-md text-[13px] font-semibold transition-colors duration-150',
                active
                    ? 'bg-card text-fc-ink shadow-fc'
                    : 'text-fc-ink-muted hover:text-fc-ink',
            )}
        >
            {label}
        </button>
    );
}

export type { Asset, ViewMode };
