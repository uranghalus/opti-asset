import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

import { ASSET_TYPE_LABELS, STATUS_LABELS, fieldControl } from './figma-tokens';

type PresetKey = 'all' | 'needs_repair' | 'loaned' | 'fixed_asset';

const PRESETS: Array<{
    key: PresetKey;
    label: string;
    tone: 'red' | 'amber' | 'teal';
}> = [
    { key: 'needs_repair', label: 'Perlu Perbaikan', tone: 'red' },
    { key: 'loaned', label: 'Dipinjam', tone: 'amber' },
    { key: 'fixed_asset', label: 'Aktiva Tetap', tone: 'teal' },
];

/**
 * Sheet filter mobile (frame FigCraft `1632`): pencarian, chip preset cepat,
 * lalu select status/kondisi/tipe/lokasi/PIC. Struktur sama dengan panel
 * desktop, hanya ditumpuk untuk layar sempit.
 */
export function AssetFilterSheet({
    status,
    onStatusChange,
    condition,
    onConditionChange,
    assetType,
    onAssetTypeChange,
    location,
    onLocationChange,
    department,
    onDepartmentChange,
    locations,
    departments,
    preset,
    onPresetChange,
}: {
    status: string;
    onStatusChange: (value: string) => void;
    condition: string;
    onConditionChange: (value: string) => void;
    assetType: string;
    onAssetTypeChange: (value: string) => void;
    location: string;
    onLocationChange: (value: string) => void;
    department: string;
    onDepartmentChange: (value: string) => void;
    locations: Array<{ value: string; label: string }>;
    departments: Array<{ value: string; label: string }>;
    preset: PresetKey;
    onPresetChange: (preset: PresetKey) => void;
    presetCounts: Record<PresetKey, number>;
}) {
    return (
        <div className="flex flex-col gap-4">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                {PRESETS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => onPresetChange(item.key)}
                        aria-pressed={preset === item.key}
                        className={cn(
                            'inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[12px] font-medium transition-colors duration-150',
                            preset === item.key
                                ? 'border-transparent bg-fc-primary text-white'
                                : 'border-fc-border bg-card text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                        )}
                    >
                        {preset === item.key && (
                            <Check className="size-3.5" aria-hidden="true" />
                        )}
                        {item.label}
                    </button>
                ))}
            </div>

            <SheetSelect
                id="sheet-status"
                label="Status Siklus Hidup"
                value={status}
                onChange={onStatusChange}
                options={[
                    { value: '', label: 'Semua Status' },
                    { value: 'ACT', label: STATUS_LABELS.ACT },
                    { value: 'LOAN', label: STATUS_LABELS.LOAN },
                    { value: 'RPR', label: STATUS_LABELS.RPR },
                    { value: 'MUT', label: STATUS_LABELS.MUT },
                    { value: 'DSP', label: STATUS_LABELS.DSP },
                ]}
            />

            <SheetSelect
                id="sheet-condition"
                label="Kondisi Fisik"
                value={condition}
                onChange={onConditionChange}
                options={[
                    { value: '', label: 'Semua Kondisi' },
                    { value: 'Baik', label: 'Baik' },
                    { value: 'Rusak Ringan', label: 'Rusak Ringan' },
                    { value: 'Rusak Berat', label: 'Rusak Berat' },
                ]}
            />

            <SheetSelect
                id="sheet-type"
                label="Tipe Aset"
                value={assetType}
                onChange={onAssetTypeChange}
                options={[
                    { value: '', label: 'Semua Tipe Aset' },
                    {
                        value: 'fixed_asset',
                        label: ASSET_TYPE_LABELS.fixed_asset,
                    },
                    { value: 'equipment', label: ASSET_TYPE_LABELS.equipment },
                ]}
            />

            <SheetSelect
                id="sheet-location"
                label="Lokasi / Gedung"
                value={location}
                onChange={onLocationChange}
                options={[
                    { value: '', label: 'Semua Lokasi' },
                    ...locations.map((loc) => ({
                        value: loc.value,
                        label: loc.label,
                    })),
                ]}
            />

            <SheetSelect
                id="sheet-department"
                label="Penanggung Jawab (PIC)"
                value={department}
                onChange={onDepartmentChange}
                options={[
                    { value: '', label: 'Semua PIC' },
                    ...departments.map((dept) => ({
                        value: dept.value,
                        label: dept.label,
                    })),
                ]}
            />
        </div>
    );
}

function SheetSelect({
    id,
    label,
    value,
    onChange,
    options,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Array<{ value: string; label: string }>;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={id}
                className="text-[13px] leading-[18px] font-semibold text-fc-ink"
            >
                {label}
            </label>
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={fieldControl}
            >
                {options.map((opt) => (
                    <option key={opt.value || 'all'} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
