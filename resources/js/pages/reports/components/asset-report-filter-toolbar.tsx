import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/components/ui/input-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import {
    FILTER_ASSET_TYPE_OPTIONS,
    FILTER_CONDITION_OPTIONS,
    FILTER_STATUS_OPTIONS,
} from '@/lib/asset-report-filters';
import { cn } from '@/lib/utils';

const ALL = '__all__';

type ClassificationOption = {
    value: string;
    label: string;
    level: string;
};

export type QuickFilterKey =
    'status' | 'condition' | 'asset_type' | 'classification';

const selectTriggerClass =
    'h-11! w-full min-w-0 rounded-lg border-fc-border bg-fc-canvas text-[13px] text-fc-ink shadow-none focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 data-[placeholder]:text-fc-ink-muted';

type ToolbarProps = {
    search: string;
    status: string;
    condition: string;
    assetType: string;
    classification: string;
    classifications: ClassificationOption[];
    activeCount: number;
    hasActiveFilters: boolean;
    isProcessing: boolean;
    sheetOpen: boolean;
    onSearchChange: (value: string) => void;
    onSearchClear: () => void;
    onQuickFilterChange: (key: QuickFilterKey, value: string) => void;
    onOpenFilters: () => void;
    onReset: () => void;
};

/**
 * Toolbar filter laporan aset: pencarian dan empat filter cepat selalu
 * terlihat. Filter lain dibuka lewat sheet "Filter" agar halaman tetap
 * ringkas dan tabel tidak terdorong jauh ke bawah.
 */
export function AssetReportFilterToolbar({
    search,
    status,
    condition,
    assetType,
    classification,
    classifications,
    activeCount,
    hasActiveFilters,
    isProcessing,
    sheetOpen,
    onSearchChange,
    onSearchClear,
    onQuickFilterChange,
    onOpenFilters,
    onReset,
}: ToolbarProps) {
    return (
        <Card
            role="region"
            aria-label="Filter laporan aset"
            aria-busy={isProcessing}
            className="gap-0 rounded-xl border-fc-border bg-fc-panel p-3 shadow-fc md:p-4"
        >
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-3">
                <InputGroup className="h-11! min-h-11 min-w-0 flex-1 rounded-lg border-fc-border bg-card shadow-none focus-within:border-fc-primary focus-within:ring-2 focus-within:ring-fc-primary/25 has-[[data-slot=input-group-control]:focus-visible]:border-fc-primary has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-fc-primary/25">
                    <InputGroupAddon
                        align="inline-start"
                        className="pl-3 text-fc-ink-muted"
                    >
                        <Search className="size-[18px]" aria-hidden="true" />
                    </InputGroupAddon>
                    <InputGroupInput
                        type="text"
                        value={search}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Cari kode aset, nama item, merek, model, atau no. seri..."
                        aria-label="Cari kode aset, nama item, merek, model, nomor seri, atau umur"
                        maxLength={100}
                        className="h-11! px-2 text-[13px] text-fc-ink placeholder:text-fc-ink-muted"
                    />
                    {search ? (
                        <InputGroupAddon align="inline-end" className="pr-1.5">
                            <InputGroupButton
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={onSearchClear}
                                aria-label="Bersihkan pencarian"
                                title="Bersihkan pencarian"
                                className="size-8! rounded-md text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink"
                            >
                                <X className="size-4" aria-hidden="true" />
                            </InputGroupButton>
                        </InputGroupAddon>
                    ) : null}
                </InputGroup>

                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 xl:flex xl:shrink-0 xl:items-center xl:gap-2">
                    <Select
                        value={status || ALL}
                        onValueChange={(value) =>
                            onQuickFilterChange(
                                'status',
                                value === ALL ? '' : value,
                            )
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter status aset"
                            className={cn(selectTriggerClass, 'xl:w-[132px]')}
                            disabled={isProcessing}
                        >
                            <SelectValue placeholder="Semua Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>Semua Status</SelectItem>
                            {FILTER_STATUS_OPTIONS.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select
                        value={condition || ALL}
                        onValueChange={(value) =>
                            onQuickFilterChange(
                                'condition',
                                value === ALL ? '' : value,
                            )
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter kondisi fisik aset"
                            className={cn(selectTriggerClass, 'xl:w-[142px]')}
                            disabled={isProcessing}
                        >
                            <SelectValue placeholder="Semua Kondisi" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>Semua Kondisi</SelectItem>
                            {FILTER_CONDITION_OPTIONS.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select
                        value={assetType || ALL}
                        onValueChange={(value) =>
                            onQuickFilterChange(
                                'asset_type',
                                value === ALL ? '' : value,
                            )
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter tipe aset"
                            className={cn(selectTriggerClass, 'xl:w-[142px]')}
                            disabled={isProcessing}
                        >
                            <SelectValue placeholder="Semua Tipe" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>Semua Tipe</SelectItem>
                            {FILTER_ASSET_TYPE_OPTIONS.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select
                        value={classification || ALL}
                        onValueChange={(value) =>
                            onQuickFilterChange(
                                'classification',
                                value === ALL ? '' : value,
                            )
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter klasifikasi aset"
                            className={cn(selectTriggerClass, 'xl:w-[170px]')}
                            disabled={isProcessing}
                        >
                            <SelectValue placeholder="Semua Klasifikasi" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>
                                Semua Klasifikasi
                            </SelectItem>
                            {classifications.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex items-center gap-2 xl:shrink-0">
                    <Button
                        type="button"
                        onClick={onOpenFilters}
                        disabled={isProcessing}
                        aria-haspopup="dialog"
                        aria-expanded={sheetOpen}
                        aria-controls="asset-report-filter-sheet"
                        className="h-11 min-h-11 flex-1 gap-1.5 rounded-lg bg-fc-primary px-3.5 text-[13px] font-semibold text-white shadow-none hover:bg-fc-primary-hover sm:flex-none dark:text-fc-canvas"
                    >
                        <SlidersHorizontal
                            className="size-4"
                            aria-hidden="true"
                        />
                        Filter
                        {activeCount > 0 ? (
                            <Badge
                                variant="secondary"
                                className="h-5 min-w-5 rounded-md border-transparent bg-white/20 px-1 text-[11px] font-semibold text-white tabular-nums dark:bg-fc-canvas/20 dark:text-fc-canvas"
                            >
                                {activeCount}
                            </Badge>
                        ) : null}
                    </Button>

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={onReset}
                                disabled={!hasActiveFilters || isProcessing}
                                aria-label="Hapus semua filter"
                                className="size-11 min-h-11 min-w-11 rounded-lg border-fc-border bg-card text-fc-ink shadow-none hover:bg-fc-track"
                            >
                                <RotateCcw
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                            Hapus semua filter
                        </TooltipContent>
                    </Tooltip>
                </div>
            </div>
        </Card>
    );
}

export type ActiveFilterChip = {
    key: string;
    label: string;
};

const MAX_VISIBLE_CHIPS = 6;

/**
 * Chip filter aktif: dapat dihapus satu per satu, reflow ke beberapa baris,
 * dan menyembunyikan sisanya di balik tombol "+N lainnya" agar baris tetap
 * terbaca saat filter banyak.
 */
export function AssetReportActiveFilters({
    chips,
    onRemove,
    onReset,
}: {
    chips: ActiveFilterChip[];
    onRemove: (key: string) => void;
    onReset: () => void;
}) {
    const [expanded, setExpanded] = useState(false);

    if (chips.length === 0) {
        return null;
    }

    const hiddenCount = Math.max(0, chips.length - MAX_VISIBLE_CHIPS);
    const visible = expanded ? chips : chips.slice(0, MAX_VISIBLE_CHIPS);

    return (
        <div
            role="group"
            aria-label="Filter aktif"
            className="flex flex-wrap items-center gap-1.5"
        >
            {visible.map((chip) => (
                <Button
                    key={chip.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onRemove(chip.key)}
                    title={`Hapus filter ${chip.label}`}
                    className="min-h-11 max-w-full gap-1.5 rounded-md border-fc-border bg-card px-2.5 py-1 text-left text-xs leading-4 font-medium text-fc-ink shadow-none hover:bg-fc-track md:min-h-8"
                >
                    <span className="truncate">{chip.label}</span>
                    <X className="size-3 shrink-0" aria-hidden="true" />
                    <span className="sr-only">— hapus filter {chip.label}</span>
                </Button>
            ))}

            {hiddenCount > 0 ? (
                <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={() => setExpanded((value) => !value)}
                    aria-expanded={expanded}
                    className="min-h-11 px-2 text-xs font-semibold text-fc-indigo-ink md:min-h-8"
                >
                    {expanded
                        ? 'Tampilkan lebih sedikit'
                        : `+${hiddenCount} lainnya`}
                </Button>
            ) : null}

            {chips.length > 1 ? (
                <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={onReset}
                    className="min-h-11 px-2 text-xs font-medium text-fc-ink-muted md:min-h-8"
                >
                    Bersihkan semua
                </Button>
            ) : null}
        </div>
    );
}
