import { Label } from '@/components/ui/label';

import { AssetFilterSelect, AssetPresetToggle } from './asset-filter-controls';
import { ASSET_TYPE_LABELS, STATUS_LABELS } from './figma-tokens';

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
 * lalu pemilih status/kondisi/tipe/lokasi/PIC. Struktur sama dengan panel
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
            <div
                role="group"
                aria-label="Preset cepat"
                className="flex flex-wrap items-center gap-2"
            >
                {PRESETS.map((item) => (
                    <AssetPresetToggle
                        key={item.key}
                        active={preset === item.key}
                        onClick={() => onPresetChange(item.key)}
                        tone={item.tone}
                        label={item.label}
                    />
                ))}
            </div>

            <SheetSelect
                id="sheet-status"
                label="Status Siklus Hidup"
                value={status}
                onChange={onStatusChange}
                placeholder="Semua Status"
                searchPlaceholder="Cari status..."
                options={[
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
                placeholder="Semua Kondisi"
                searchPlaceholder="Cari kondisi..."
                options={[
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
                placeholder="Semua Tipe Aset"
                searchPlaceholder="Cari tipe aset..."
                options={[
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
                placeholder="Semua Lokasi"
                searchPlaceholder="Cari lokasi..."
                options={locations.map((loc) => ({
                    value: loc.value,
                    label: loc.label,
                }))}
            />

            <SheetSelect
                id="sheet-department"
                label="Penanggung Jawab (PIC)"
                value={department}
                onChange={onDepartmentChange}
                placeholder="Semua PIC"
                searchPlaceholder="Cari PIC..."
                options={departments.map((dept) => ({
                    value: dept.value,
                    label: dept.label,
                }))}
            />
        </div>
    );
}

function SheetSelect({
    id,
    label,
    value,
    onChange,
    placeholder,
    searchPlaceholder,
    options,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    searchPlaceholder: string;
    options: Array<{ value: string; label: string }>;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label
                htmlFor={id}
                className="text-[13px] leading-[18px] font-semibold text-fc-ink"
            >
                {label}
            </Label>
            <AssetFilterSelect
                id={id}
                value={value}
                onChange={onChange}
                options={options}
                placeholder={placeholder}
                searchPlaceholder={searchPlaceholder}
            />
        </div>
    );
}
