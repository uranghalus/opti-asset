import {
    CircleDot,
    HeartPulse,
    LayoutGrid,
    MapPin,
    RotateCcw,
    Search,
    Shapes,
    Table2,
    X,
} from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import type { AssetListView } from './asset-card-grid';

export type AssetType = 'fixed_asset' | 'equipment';

const STATUS_OPTIONS: { value: string; label: string }[] = [
    { value: 'ACT', label: 'Aktif' },
    { value: 'LOAN', label: 'Dipinjamkan' },
    { value: 'RPR', label: 'Perbaikan' },
    { value: 'MUT', label: 'Dimutasi' },
    { value: 'DSP', label: 'Dihapus' },
];

const QUICK_STATUS: { value: string; label: string; dot: string }[] = [
    { value: 'ACT', label: 'ACT • Aktif', dot: 'bg-success' },
    { value: 'LOAN', label: 'LOAN • Dipinjam', dot: 'bg-info' },
    { value: 'RPR', label: 'RPR • Perbaikan', dot: 'bg-warning' },
];

const CONDITION_OPTIONS: { value: string; label: string }[] = [
    { value: 'Baik', label: 'Baik' },
    { value: 'Rusak Ringan', label: 'Rusak Ringan' },
    { value: 'Rusak Berat', label: 'Rusak Berat' },
];

const VIEW_OPTIONS: {
    value: AssetListView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
}[] = [
    { value: 'table', label: 'Tampilan Tabel', icon: Table2 },
    { value: 'cards', label: 'Tampilan Bento Card', icon: LayoutGrid },
];

/**
 * Bar pencarian + filter (gaya Stitch "Data Aset"): panel ringkas tiga
 * lapis — pencarian dominan + Reset, empat select Tipe / Lokasi / Status /
 * Kondisi, lalu chip status cepat dan saklar tampilan Tabel / Bento Card.
 */
export function AssetFilterBar({
    search,
    onSearchChange,
    onSearchClear,
    onClearFilters,
    assetType,
    onAssetTypeChange,
    status,
    onStatusChange,
    condition,
    onConditionChange,
    locations,
    location,
    onLocationChange,
    items = [],
    itemId,
    onItemIdChange,
    view,
    onViewChange,
    classifierHidden,
    onShowClassifier,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    onSearchClear: () => void;
    activeFilterCount: number;
    onClearFilters: () => void;
    assetType: AssetType | '';
    onAssetTypeChange: (value: AssetType | '') => void;
    status: string;
    onStatusChange: (status: string) => void;
    condition?: string;
    onConditionChange?: (value: string) => void;
    locations: { id: string; name: string }[];
    location: string;
    onLocationChange: (value: string) => void;
    items?: { id: string; code: string; name: string }[];
    itemId?: string;
    onItemIdChange?: (value: string) => void;
    view: AssetListView;
    onViewChange: (view: AssetListView) => void;
    classifierHidden: boolean;
    onShowClassifier: () => void;
}) {
    return (
        <section
            aria-label="Pencarian dan filter aset"
            className="overflow-hidden rounded-xl border border-border bg-card"
        >
            <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-[17px] -translate-y-1/2 text-subtle" />
                    <Input
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari kode aset, nama, merek, atau barcode..."
                        aria-label="Cari aset"
                        className="h-9 rounded-lg border-border bg-background pr-12 pl-9 text-[13px] placeholder:text-subtle focus-visible:bg-card"
                    />
                    {search ? (
                        <button
                            type="button"
                            onClick={onSearchClear}
                            aria-label="Bersihkan pencarian"
                            className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                        >
                            <X className="size-3.5" />
                        </button>
                    ) : (
                        <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center rounded-sm border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
                            ⌘F
                        </kbd>
                    )}
                </div>

                {classifierHidden && (
                    <button
                        type="button"
                        onClick={onShowClassifier}
                        title="Tampilkan Indeks Klasifikasi"
                        className="hidden h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none xl:flex"
                    >
                        <LayoutGrid className="size-4 text-muted-foreground" />
                        Tampilkan Klasifikasi
                    </button>
                )}

                <button
                    type="button"
                    onClick={onClearFilters}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                    <RotateCcw className="size-4" />
                    Reset Filter
                </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 border-t border-border bg-surface-sunken/70 px-3.5 py-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                    <Shapes className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-subtle" />
                    <Select
                        value={assetType || 'all'}
                        onValueChange={(v) =>
                            onAssetTypeChange(
                                v === 'all' ? '' : (v as AssetType),
                            )
                        }
                    >
                        <SelectTrigger
                            className="h-8 w-full rounded-lg border-border bg-card py-0 pr-7 pl-8 text-xs font-medium text-foreground"
                            aria-label="Filter tipe aset"
                        >
                            <SelectValue placeholder="Tipe Aset: Semua" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">
                                Tipe Aset: Semua
                            </SelectItem>
                            <SelectItem value="fixed_asset">
                                Aktiva Tetap
                            </SelectItem>
                            <SelectItem value="equipment">Peralatan</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-subtle" />
                    <Select
                        value={location || 'all'}
                        onValueChange={(v) =>
                            onLocationChange(v === 'all' ? '' : v)
                        }
                    >
                        <SelectTrigger
                            className="h-8 w-full rounded-lg border-border bg-card py-0 pr-7 pl-8 text-xs font-medium text-foreground"
                            aria-label="Filter lokasi"
                        >
                            <SelectValue placeholder="Lokasi: Semua" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Lokasi: Semua</SelectItem>
                            {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.id}>
                                    {loc.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="relative">
                    <CircleDot className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-subtle" />
                    <Select
                        value={status || 'all'}
                        onValueChange={(v) =>
                            onStatusChange(v === 'all' ? '' : v)
                        }
                    >
                        <SelectTrigger
                            className="h-8 w-full rounded-lg border-border bg-card py-0 pr-7 pl-8 text-xs font-medium text-foreground"
                            aria-label="Filter status"
                        >
                            <SelectValue placeholder="Status: Semua" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Status: Semua</SelectItem>
                            {STATUS_OPTIONS.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="relative">
                    <HeartPulse className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-subtle" />
                    <Select
                        value={condition || 'all'}
                        onValueChange={(v) =>
                            onConditionChange?.(v === 'all' ? '' : v)
                        }
                    >
                        <SelectTrigger
                            className="h-8 w-full rounded-lg border-border bg-card py-0 pr-7 pl-8 text-xs font-medium text-foreground"
                            aria-label="Filter kondisi"
                        >
                            <SelectValue placeholder="Kondisi: Semua" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Kondisi: Semua</SelectItem>
                            {CONDITION_OPTIONS.map((c) => (
                                <SelectItem key={c.value} value={c.value}>
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {items.length > 0 && (
                    <div className="relative">
                        <Shapes className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-subtle" />
                        <Select
                            value={itemId || 'all'}
                            onValueChange={(v) =>
                                onItemIdChange?.(v === 'all' ? '' : v)
                            }
                        >
                            <SelectTrigger
                                className="h-8 w-full rounded-lg border-border bg-card py-0 pr-7 pl-8 text-xs font-medium text-foreground"
                                aria-label="Filter item"
                            >
                                <SelectValue placeholder="Item: Semua" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Item: Semua</SelectItem>
                                {items.map((it) => (
                                    <SelectItem key={it.id} value={it.id}>
                                        {it.code} {it.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border bg-card px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => onStatusChange('')}
                        aria-pressed={!status}
                        className={cn(
                            'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                            !status
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card text-ink-body hover:bg-background hover:text-foreground',
                        )}
                    >
                        Semua Status
                    </button>

                    {QUICK_STATUS.map((quick) => {
                        const active = status === quick.value;

                        return (
                            <button
                                key={quick.value}
                                type="button"
                                onClick={() =>
                                    onStatusChange(active ? '' : quick.value)
                                }
                                aria-pressed={active}
                                className={cn(
                                    'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                                    active
                                        ? 'bg-primary text-primary-foreground'
                                        : 'border border-border bg-card text-ink-body hover:bg-background hover:text-foreground',
                                )}
                            >
                                <span
                                    className={cn(
                                        'size-1.5 rounded-full',
                                        quick.dot,
                                    )}
                                    aria-hidden="true"
                                />
                                {quick.label}
                            </button>
                        );
                    })}
                </div>

                <div
                    role="tablist"
                    aria-label="Tampilan daftar aset"
                    className="inline-flex shrink-0 items-center rounded-lg border border-border bg-surface-sunken p-0.5"
                >
                    {VIEW_OPTIONS.map((option) => {
                        const active = view === option.value;
                        const Icon = option.icon;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => onViewChange(option.value)}
                                className={cn(
                                    'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                                    active
                                        ? 'bg-card text-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <Icon className="size-[15px]" />
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
