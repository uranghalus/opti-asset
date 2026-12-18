import {
    Check,
    FileDown,
    FileSpreadsheet,
    Filter,
    Info,
    RotateCcw,
    Tags,
    Upload,
} from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { labelsBatch } from '@/routes/tenant/assets';

import {
    ASSET_TYPE_LABELS,
    STATUS_LABELS,
    actionButton,
    fieldControl,
    numId,
} from './figma-tokens';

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

/**
 * Panel "Filter Lanjutan & Pencarian Terstruktur" (frame FigCraft `789`):
 * baris judul + badge "Semua Kriteria", baris aksi (reset, cetak label massal,
 * impor spreadsheet, ekspor), grid 8 kontrol, lalu preset cepat + ringkasan
 * jumlah baris. Semua opsi berasal dari database.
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

    return (
        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
                <div className="flex min-w-0 items-center gap-2">
                    <Filter
                        className="size-[18px] shrink-0 text-fc-primary"
                        aria-hidden="true"
                    />
                    <h2 className="font-jakarta text-[15px] leading-[22px] font-semibold text-fc-ink">
                        Filter Lanjutan & Pencarian Terstruktur
                    </h2>
                    <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-fc-primary-tint px-2 text-[12px] font-medium text-fc-indigo-ink">
                        Semua Kriteria
                    </span>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                aria-label="Info filter lanjutan"
                                className="-m-1 shrink-0 rounded-full p-1 text-fc-primary transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                            >
                                <Info className="size-4" aria-hidden="true" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-72 text-xs leading-relaxed">
                            Semua kriteria dapat digabung. Preset cepat memakai
                            angka yang sama dengan baris yang ditampilkan.
                        </TooltipContent>
                    </Tooltip>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onReset}
                        className={cn(
                            actionButton,
                            'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                        )}
                    >
                        <RotateCcw className="size-4" aria-hidden="true" />
                        Reset Filter
                        {activeFilterCount > 0 && (
                            <span className="ml-0.5 tabular-nums opacity-60">
                                ({activeFilterCount})
                            </span>
                        )}
                    </button>

                    <Button
                        asChild
                        variant="ghost"
                        className={cn(
                            actionButton,
                            'h-9 border-fc-sky/20 bg-fc-sky-tint text-fc-sky-deep hover:bg-fc-sky-tint/70',
                        )}
                    >
                        <a href={labelsBatchHref}>
                            <Tags className="size-4" aria-hidden="true" />
                            Cetak Label Massal
                        </a>
                    </Button>

                    <button
                        type="button"
                        onClick={onOpenImport}
                        className={cn(
                            actionButton,
                            'border-fc-teal/20 bg-fc-teal-tint text-fc-teal-ink hover:bg-fc-teal-tint/70',
                        )}
                    >
                        <Upload className="size-4" aria-hidden="true" />
                        Impor Spreadsheet
                    </button>

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onExport('xlsx')}
                            className={cn(
                                actionButton,
                                'border-fc-violet/20 bg-fc-violet-tint text-fc-violet hover:bg-fc-violet-tint/70',
                            )}
                        >
                            <FileSpreadsheet
                                className="size-4"
                                aria-hidden="true"
                            />
                            Ekspor XLSX
                        </button>
                        <button
                            type="button"
                            onClick={() => onExport('pdf')}
                            className={cn(
                                actionButton,
                                'border-fc-violet/20 bg-fc-violet-tint text-fc-violet hover:bg-fc-violet-tint/70',
                            )}
                        >
                            <FileDown className="size-4" aria-hidden="true" />
                            PDF
                        </button>
                    </div>
                </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <FilterField
                    id="asset-keyword"
                    label="Kata Kunci / Nomor Seri"
                    hint="Cari kode aset, nama, merek, model, atau serial number."
                >
                    <input
                        id="asset-keyword"
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Contoh: AST-2026, Genset, SN-…"
                        className={fieldControl}
                    />
                </FilterField>

                <FilterField
                    id="asset-type"
                    label="Tipe Aset"
                    hint="Aktiva Tetap atau Peralatan / Perlengkapan."
                >
                    <select
                        id="asset-type"
                        value={assetType}
                        onChange={(e) => onAssetTypeChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua Tipe Aset</option>
                        {TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-group"
                    label="Klasifikasi (Group)"
                    hint="Batasi ke satu grup klasifikasi aset."
                >
                    <select
                        id="asset-group"
                        value={groupId}
                        onChange={(e) => onGroupChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua Klasifikasi</option>
                        {groups.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-subnode"
                    label="Klaster / Sub-Klaster"
                    hint="Kategori atau item di bawah grup terpilih."
                    disabled={subNodes.length === 0}
                >
                    <select
                        id="asset-subnode"
                        value={subNodeId}
                        onChange={(e) => onSubNodeChange(e.target.value)}
                        className={cn(fieldControl, 'disabled:opacity-60')}
                        disabled={subNodes.length === 0}
                    >
                        <option value="">Semua Sub-Klasifikasi</option>
                        {subNodes.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-status"
                    label="Status Siklus Hidup"
                    hint="Status terakhir unit (aktif, dipinjam, perbaikan, mutasi)."
                >
                    <select
                        id="asset-status"
                        value={status}
                        onChange={(e) => onStatusChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua Status</option>
                        {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-condition"
                    label="Kondisi Fisik"
                    hint="Kondisi pencatatan terakhir: baik, rusak ringan, rusak berat."
                >
                    <select
                        id="asset-condition"
                        value={condition}
                        onChange={(e) => onConditionChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua Kondisi</option>
                        {CONDITION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-location"
                    label="Lokasi / Gedung"
                    hint="Lokasi penyimpanan atau gedung unit."
                >
                    <select
                        id="asset-location"
                        value={location}
                        onChange={(e) => onLocationChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua Lokasi</option>
                        {locations.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>

                <FilterField
                    id="asset-pic"
                    label="Penanggung Jawab (PIC)"
                    hint="Departemen pemegang aset."
                >
                    <select
                        id="asset-pic"
                        value={department}
                        onChange={(e) => onDepartmentChange(e.target.value)}
                        className={fieldControl}
                    >
                        <option value="">Semua PIC</option>
                        {departments.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </FilterField>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-fc-border-soft pt-3 md:flex-row md:items-center md:justify-between">
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                    <span className="shrink-0 text-[12px] font-medium text-fc-ink-muted">
                        Preset Cepat:
                    </span>
                    <PresetChip
                        active={preset === 'all'}
                        onClick={() => onPresetChange('all')}
                        tone="indigo"
                        label={`Semua Unit (${numId(presetCounts.all ?? 0)})`}
                    />
                    <PresetChip
                        active={preset === 'needs_repair'}
                        onClick={() => onPresetChange('needs_repair')}
                        tone="red"
                        label={`Rusak Berat / Perbaikan (${numId(
                            presetCounts.needs_repair ?? 0,
                        )})`}
                    />
                    <PresetChip
                        active={preset === 'loaned'}
                        onClick={() => onPresetChange('loaned')}
                        tone="amber"
                        label={`Sedang Dipinjam (${numId(
                            presetCounts.loaned ?? 0,
                        )})`}
                    />
                    <PresetChip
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
            </div>
        </section>
    );
}

function FilterField({
    id,
    label,
    hint,
    children,
    disabled = false,
}: {
    id: string;
    label: string;
    hint: string;
    children: React.ReactNode;
    disabled?: boolean;
}) {
    return (
        <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <label
                    htmlFor={id}
                    className="text-[13px] leading-[18px] font-semibold text-fc-ink"
                >
                    {label}
                </label>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            type="button"
                            aria-label={`Info filter ${label}`}
                            disabled={disabled}
                            className="-m-1 shrink-0 rounded-full p-1 text-fc-ink-muted transition-colors duration-150 outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50 disabled:opacity-40"
                        >
                            <Info className="size-3.5" aria-hidden="true" />
                        </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-64 text-xs leading-relaxed">
                        {hint}
                    </TooltipContent>
                </Tooltip>
            </div>
            {children}
        </div>
    );
}

function PresetChip({
    active,
    onClick,
    tone,
    label,
}: {
    active: boolean;
    onClick: () => void;
    tone: 'indigo' | 'red' | 'amber' | 'teal';
    label: string;
}) {
    const styles = {
        indigo: 'border-transparent bg-fc-primary text-white',
        red: 'border-fc-red/20 bg-fc-red-tint text-fc-red-deep',
        amber: 'border-fc-amber/20 bg-fc-amber-tint text-fc-amber-deep',
        teal: 'border-fc-teal/20 bg-fc-teal-tint text-fc-teal-ink',
    } as const;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-3 text-[12px] font-medium transition-colors duration-150',
                active
                    ? styles[tone]
                    : 'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
            )}
        >
            {active && <Check className="size-3.5" aria-hidden="true" />}
            {label}
        </button>
    );
}
