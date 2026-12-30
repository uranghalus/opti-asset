import {
    ChevronDown,
    FileDown,
    FileSpreadsheet,
    Filter,
    Info,
    RotateCcw,
    Search,
    Settings2,
    Tags,
    Upload,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { labelsBatch } from '@/routes/tenant/assets';

import { AssetFilterSelect, AssetPresetToggle } from './asset-filter-controls';
import { ASSET_TYPE_LABELS, STATUS_LABELS, numId } from './figma-tokens';

export type Option = { value: string; label: string };

export type PresetKey = 'all' | 'needs_repair' | 'loaned' | 'fixed_asset';

export type PresetCounts = Record<PresetKey, number>;

type Props = {
    search: string;
    onSearchChange: (value: string) => void;
    status: string;
    onStatusChange: (value: string) => void;
    assetType: string;
    onAssetTypeChange: (value: string) => void;
    condition: string;
    onConditionChange: (value: string) => void;
    location: string;
    onLocationChange: (value: string) => void;
    department: string;
    onDepartmentChange: (value: string) => void;
    groupId: string;
    onGroupChange: (value: string) => void;
    subNodeId: string;
    onSubNodeChange: (value: string) => void;
    groups: Option[];
    subNodes: Option[];
    locations: Option[];
    departments: Option[];
    preset: PresetKey;
    onPresetChange: (preset: PresetKey) => void;
    presetCounts: PresetCounts;
    activeFilterCount: number;
    onReset: () => void;
    onExport: (format: 'xlsx' | 'pdf') => void;
    onOpenImport: () => void;
    rangeLabel: string;
    tenantCode: string;
};

const STATUS_OPTIONS: Option[] = [
    { value: 'ACT', label: STATUS_LABELS.ACT },
    { value: 'LOAN', label: STATUS_LABELS.LOAN },
    { value: 'RPR', label: STATUS_LABELS.RPR },
    { value: 'MUT', label: STATUS_LABELS.MUT },
    { value: 'DSP', label: STATUS_LABELS.DSP },
];

const CONDITION_OPTIONS: Option[] = [
    { value: 'Baik', label: 'Baik' },
    { value: 'Rusak Ringan', label: 'Rusak Ringan' },
    { value: 'Rusak Berat', label: 'Rusak Berat' },
];

const TYPE_OPTIONS: Option[] = [
    { value: 'fixed_asset', label: ASSET_TYPE_LABELS.fixed_asset },
    { value: 'equipment', label: ASSET_TYPE_LABELS.equipment },
];

const ACTION_BUTTON_CLASS =
    'h-9 min-h-9 rounded-lg px-3 text-[13px] font-semibold shadow-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-fc-primary/40';

/**
 * Panel "Filter Lanjutan & Pencarian Terstruktur" (frame FigCraft `789`):
 * baris judul + badge jumlah kriteria aktif, baris aksi, grid 8 kontrol
 * berbasis komponen shadcn, lalu preset cepat + ringkasan jumlah baris.
 * Semua opsi berasal dari database.
 */
export function AssetAdvancedFilterPanel({
    search,
    onSearchChange,
    status,
    onStatusChange,
    assetType,
    onAssetTypeChange,
    condition,
    onConditionChange,
    location,
    onLocationChange,
    department,
    onDepartmentChange,
    groupId,
    onGroupChange,
    subNodeId,
    onSubNodeChange,
    groups,
    subNodes,
    locations,
    departments,
    preset,
    onPresetChange,
    presetCounts,
    activeFilterCount,
    onReset,
    onExport,
    onOpenImport,
    rangeLabel,
    tenantCode,
}: Props) {
    const labelsBatchHref = useMemo(
        () => labelsBatch.url({ tenant: tenantCode }),
        [tenantCode],
    );
    const [filtersOpen, setFiltersOpen] = useState(true);

    const subNodeHint =
        subNodes.length === 0
            ? 'Pilih Klasifikasi (Group) terlebih dahulu agar sub-klasifikasi tersedia.'
            : 'Kategori atau item di bawah grup terpilih.';

    return (
        <Card
            role="region"
            aria-labelledby="asset-filter-heading"
            className="gap-0 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5"
        >
            <Collapsible
                open={filtersOpen}
                onOpenChange={setFiltersOpen}
                className="flex flex-col"
            >
                <CardHeader className="flex flex-col gap-3 p-0 md:flex-row md:flex-wrap md:items-center md:justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                        <Filter
                            className="size-[18px] shrink-0 text-fc-primary"
                            aria-hidden="true"
                        />
                        <CardTitle
                            id="asset-filter-heading"
                            role="heading"
                            aria-level={2}
                            className="font-jakarta text-[15px] leading-[22px] font-semibold text-fc-ink"
                        >
                            Filter Lanjutan &amp; Pencarian Terstruktur
                        </CardTitle>
                        <Badge
                            variant="secondary"
                            aria-live="polite"
                            className="h-6 shrink-0 rounded-md border-transparent bg-fc-primary-tint px-2 text-[12px] leading-none font-medium text-fc-indigo-ink"
                        >
                            {activeFilterCount > 0
                                ? `${activeFilterCount} filter aktif`
                                : 'Semua Kriteria'}
                        </Badge>
                        <FilterInfoButton
                            ariaLabel="Info filter lanjutan"
                            hint="Semua kriteria dapat digabung. Preset cepat memakai angka yang sama dengan baris yang ditampilkan."
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <CollapsibleTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                className={cn(
                                    ACTION_BUTTON_CLASS,
                                    'border-transparent bg-transparent text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                                )}
                            >
                                {filtersOpen
                                    ? 'Sembunyikan Filter'
                                    : 'Tampilkan Filter'}
                                <ChevronDown
                                    className={cn(
                                        'size-4 transition-transform duration-150',
                                        filtersOpen && 'rotate-180',
                                    )}
                                    aria-hidden="true"
                                />
                            </Button>
                        </CollapsibleTrigger>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={onReset}
                            disabled={activeFilterCount === 0}
                            className={cn(
                                ACTION_BUTTON_CLASS,
                                'border-fc-border bg-card text-fc-ink hover:bg-fc-track hover:text-fc-ink',
                            )}
                        >
                            <RotateCcw className="size-4" aria-hidden="true" />
                            Reset Filter
                            {activeFilterCount > 0 && (
                                <span className="ml-0.5 tabular-nums opacity-60">
                                    ({activeFilterCount})
                                </span>
                            )}
                        </Button>

                        <FilterActionMenu
                            labelsBatchHref={labelsBatchHref}
                            onOpenImport={onOpenImport}
                            onExport={onExport}
                        />
                    </div>
                </CardHeader>

                <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0">
                    <CardContent className="mt-4 grid gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                        <FilterField
                            id="asset-keyword"
                            label="Kata Kunci / Nomor Seri"
                            hint="Cari kode aset, nama, merek, model, atau serial number."
                            className="sm:col-span-2"
                        >
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fc-ink-muted"
                                    aria-hidden="true"
                                />
                                <Input
                                    id="asset-keyword"
                                    type="text"
                                    value={search}
                                    onChange={(event) =>
                                        onSearchChange(event.target.value)
                                    }
                                    placeholder="Contoh: AST-2026, Genset, SN-…"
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
                                        <X
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    </Button>
                                )}
                            </div>
                        </FilterField>

                        <FilterField
                            id="asset-type"
                            label="Tipe Aset"
                            hint="Aktiva Tetap atau Peralatan / Perlengkapan."
                        >
                            <AssetFilterSelect
                                id="asset-type"
                                value={assetType}
                                onChange={onAssetTypeChange}
                                options={TYPE_OPTIONS}
                                placeholder="Semua Tipe Aset"
                                searchPlaceholder="Cari tipe aset..."
                            />
                        </FilterField>

                        <FilterField
                            id="asset-group"
                            label="Klasifikasi (Group)"
                            hint="Batasi ke satu grup klasifikasi aset."
                        >
                            <AssetFilterSelect
                                id="asset-group"
                                value={groupId}
                                onChange={onGroupChange}
                                options={groups}
                                placeholder="Semua Klasifikasi"
                                searchPlaceholder="Cari klasifikasi..."
                            />
                        </FilterField>

                        <FilterField
                            id="asset-subnode"
                            label="Klaster / Sub-Klasifikasi"
                            hint={subNodeHint}
                        >
                            <AssetFilterSelect
                                id="asset-subnode"
                                value={subNodeId}
                                onChange={onSubNodeChange}
                                options={subNodes}
                                placeholder="Semua Sub-Klasifikasi"
                                searchPlaceholder="Cari sub-klasifikasi..."
                                disabled={subNodes.length === 0}
                            />
                        </FilterField>

                        <FilterField
                            id="asset-status"
                            label="Status Siklus Hidup"
                            hint="Status terakhir unit (aktif, dipinjam, perbaikan, mutasi)."
                        >
                            <AssetFilterSelect
                                id="asset-status"
                                value={status}
                                onChange={onStatusChange}
                                options={STATUS_OPTIONS}
                                placeholder="Semua Status"
                                searchPlaceholder="Cari status..."
                            />
                        </FilterField>

                        <FilterField
                            id="asset-condition"
                            label="Kondisi Fisik"
                            hint="Kondisi pencatatan terakhir: baik, rusak ringan, rusak berat."
                        >
                            <AssetFilterSelect
                                id="asset-condition"
                                value={condition}
                                onChange={onConditionChange}
                                options={CONDITION_OPTIONS}
                                placeholder="Semua Kondisi"
                                searchPlaceholder="Cari kondisi..."
                            />
                        </FilterField>

                        <FilterField
                            id="asset-location"
                            label="Lokasi / Gedung"
                            hint="Lokasi penyimpanan atau gedung unit."
                        >
                            <AssetFilterSelect
                                id="asset-location"
                                value={location}
                                onChange={onLocationChange}
                                options={locations}
                                placeholder="Semua Lokasi"
                                searchPlaceholder="Cari lokasi..."
                            />
                        </FilterField>

                        <FilterField
                            id="asset-pic"
                            label="Penanggung Jawab (PIC)"
                            hint="Departemen pemegang aset."
                        >
                            <AssetFilterSelect
                                id="asset-pic"
                                value={department}
                                onChange={onDepartmentChange}
                                options={departments}
                                placeholder="Semua PIC"
                                searchPlaceholder="Cari PIC..."
                            />
                        </FilterField>
                    </CardContent>
                </CollapsibleContent>

                <Separator className="my-4 bg-fc-border-soft" />

                <CardFooter className="flex flex-col items-start gap-2 p-0 md:flex-row md:items-center md:justify-between">
                    <div
                        role="group"
                        aria-label="Preset cepat"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <span className="shrink-0 text-[12px] font-medium text-fc-ink-muted">
                            Preset Cepat:
                        </span>
                        <AssetPresetToggle
                            active={preset === 'all'}
                            onClick={() => onPresetChange('all')}
                            tone="indigo"
                            label={`Semua Unit (${numId(presetCounts.all ?? 0)})`}
                        />
                        <AssetPresetToggle
                            active={preset === 'needs_repair'}
                            onClick={() => onPresetChange('needs_repair')}
                            tone="red"
                            label={`Rusak Berat / Perbaikan (${numId(
                                presetCounts.needs_repair ?? 0,
                            )})`}
                        />
                        <AssetPresetToggle
                            active={preset === 'loaned'}
                            onClick={() => onPresetChange('loaned')}
                            tone="amber"
                            label={`Sedang Dipinjam (${numId(
                                presetCounts.loaned ?? 0,
                            )})`}
                        />
                        <AssetPresetToggle
                            active={preset === 'fixed_asset'}
                            onClick={() => onPresetChange('fixed_asset')}
                            tone="teal"
                            label={`Aktiva Tetap (${numId(
                                presetCounts.fixed_asset ?? 0,
                            )})`}
                        />
                    </div>

                    <span className="shrink-0 text-[12px] font-medium text-fc-ink-muted tabular-nums">
                        {rangeLabel}
                    </span>
                </CardFooter>
            </Collapsible>
        </Card>
    );
}

function FilterActionMenu({
    labelsBatchHref,
    onOpenImport,
    onExport,
}: {
    labelsBatchHref: string;
    onOpenImport: () => void;
    onExport: (format: 'xlsx' | 'pdf') => void;
}) {
    const [open, setOpen] = useState(false);

    const runAction = (action: () => void) => {
        setOpen(false);
        action();
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    aria-haspopup="menu"
                    className={cn(
                        ACTION_BUTTON_CLASS,
                        'border-fc-border bg-card text-fc-ink hover:bg-fc-track hover:text-fc-ink',
                    )}
                >
                    <Settings2 className="size-4" aria-hidden="true" />
                    Aksi
                    <ChevronDown
                        className={cn(
                            'size-3.5 text-fc-ink-muted transition-transform duration-150',
                            open && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                side="bottom"
                sideOffset={6}
                className="z-[130] w-56 rounded-lg border-fc-border bg-popover p-1.5 text-fc-ink shadow-overlay"
                role="menu"
            >
                <Button
                    asChild
                    variant="ghost"
                    role="menuitem"
                    className="h-9 min-h-9 w-full justify-start gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-fc-ink hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <a href={labelsBatchHref} onClick={() => setOpen(false)}>
                        <Tags
                            className="size-4 text-fc-sky-deep"
                            aria-hidden="true"
                        />
                        Cetak Label Massal
                    </a>
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    role="menuitem"
                    onClick={() => runAction(onOpenImport)}
                    className="h-9 min-h-9 w-full justify-start gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-fc-ink hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <Upload
                        className="size-4 text-fc-teal-ink"
                        aria-hidden="true"
                    />
                    Impor Spreadsheet
                </Button>

                <Separator className="my-1 bg-fc-border-soft" />
                <p className="px-2.5 pt-0.5 pb-1 text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                    Ekspor
                </p>
                <Button
                    type="button"
                    variant="ghost"
                    role="menuitem"
                    onClick={() => runAction(() => onExport('xlsx'))}
                    className="h-9 min-h-9 w-full justify-start gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-fc-ink hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <FileSpreadsheet
                        className="size-4 text-fc-violet"
                        aria-hidden="true"
                    />
                    Ekspor XLSX
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    role="menuitem"
                    onClick={() => runAction(() => onExport('pdf'))}
                    className="h-9 min-h-9 w-full justify-start gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-fc-ink hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <FileDown
                        className="size-4 text-fc-violet"
                        aria-hidden="true"
                    />
                    Ekspor PDF
                </Button>
            </PopoverContent>
        </Popover>
    );
}

function FilterField({
    id,
    label,
    hint,
    children,
    className,
}: {
    id: string;
    label: string;
    hint: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <div className="flex items-center justify-between gap-2">
                <Label
                    htmlFor={id}
                    className="text-[13px] leading-[18px] font-semibold text-fc-ink"
                >
                    {label}
                </Label>
                <FilterInfoButton
                    ariaLabel={`Info filter ${label}`}
                    hint={hint}
                />
            </div>
            {children}
        </div>
    );
}

function FilterInfoButton({
    ariaLabel,
    hint,
}: {
    ariaLabel: string;
    hint: string;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={ariaLabel}
                    className="size-6 min-h-6 min-w-6 shrink-0 rounded-full p-0 text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 sm:size-6 sm:min-h-6 sm:min-w-6"
                >
                    <Info className="size-3.5" aria-hidden="true" />
                </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 text-xs leading-relaxed">
                {hint}
            </TooltipContent>
        </Tooltip>
    );
}
