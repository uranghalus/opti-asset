import { ChevronDown, Filter } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { MultiSelect } from '@/components/multi-select';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
    FILTER_ASSET_TYPE_OPTIONS,
    FILTER_CONDITION_OPTIONS,
    FILTER_DEPRECIATION_OPTIONS,
    FILTER_STATUS_OPTIONS,
    FILTER_YES_NO_OPTIONS,
} from '@/lib/asset-report-filters';
import { cn } from '@/lib/utils';

type FilterValue = string | string[] | null | undefined;

type Props = {
    filterState: Record<string, FilterValue>;
    onChange: (key: string, value: FilterValue) => void;
    onApply: () => void;
    onReset: () => void;
    isProcessing: boolean;
    activeCount: number;
    isDirty: boolean;
    errors: Record<string, string | string[]>;
    items: { id: string; code: string; name: string }[];
    locations: { id: string; name: string }[];
    departments: { id_department: string; nama_department: string }[];
    employees: { id_employee: string; nama_employee: string }[];
};

const ALL = 'all';

function Field({
    id,
    label,
    error,
    className,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={className}>
            <Label
                htmlFor={id}
                className="text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase"
            >
                {label}
            </Label>
            <div className="mt-1.5">{children}</div>
            {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </div>
    );
}

export function AssetReportFilterPanel({
    filterState,
    onChange,
    onApply,
    onReset,
    isProcessing,
    activeCount,
    isDirty,
    errors,
    items,
    locations,
    departments,
    employees,
}: Props) {
    const [openSections, setOpenSections] = useState<Record<string, boolean>>({
        'Item Aset': true,
    });

    const toggleSection = (name: string) => {
        setOpenSections((s) => ({ ...s, [name]: !s[name] }));
    };

    const text = (key: string): string => {
        const value = filterState[key];

        return typeof value === 'string' ? value : '';
    };

    const errorOf = (key: string): string | undefined => {
        const value = errors[key];

        if (!value) {
            return undefined;
        }

        return Array.isArray(value) ? value[0] : value;
    };

    const selectProps = (key: string) => ({
        value: text(key) || ALL,
        onValueChange: (v: string) => onChange(key, v === ALL ? '' : v),
    });

    const textInput = (
        key: string,
        opts: { mono?: boolean; placeholder?: string } = {},
    ) => (
        <Input
            id={`filter-${key}`}
            value={text(key)}
            onChange={(e) => onChange(key, e.target.value)}
            className={cn(
                'h-10',
                opts.mono && 'font-mono',
                opts.mono && 'tabular-nums',
            )}
            placeholder={opts.placeholder}
        />
    );

    const numberInput = (key: string) => (
        <Input
            id={`filter-${key}`}
            type="number"
            min="0"
            value={text(key)}
            onChange={(e) => onChange(key, e.target.value)}
            className="h-10 tabular-nums"
            placeholder="0"
        />
    );

    const dateInput = (key: string, placeholder: string) => (
        <DatePicker
            value={text(key)}
            onChange={(v) => onChange(key, v)}
            placeholder={placeholder}
        />
    );

    const optionsSelect = (
        key: string,
        options: { value: string; label: string }[],
        placeholder: string,
    ) => (
        <Select {...selectProps(key)}>
            <SelectTrigger id={`filter-${key}`} className="h-10">
                <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>Semua</SelectItem>
                {options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                        {o.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );

    const errorList = Object.values(errors).flat();

    const picValue = Array.isArray(filterState.pic) ? filterState.pic : [];

    const sections: { name: string; content: ReactNode }[] = [
        {
            name: 'Item Aset',
            content: (
                <>
                    <Field
                        id="filter-item_id"
                        label="Item"
                        error={errorOf('item_id')}
                    >
                        <Select {...selectProps('item_id')}>
                            <SelectTrigger id="filter-item_id" className="h-10">
                                <SelectValue placeholder="Semua item" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>Semua</SelectItem>
                                {items.map((i) => (
                                    <SelectItem key={i.id} value={i.id}>
                                        {i.code} - {i.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field
                        id="filter-kode_asset"
                        label="Kode Aset"
                        error={errorOf('kode_asset')}
                    >
                        {textInput('kode_asset', {
                            mono: true,
                            placeholder: 'Cari kode aset…',
                        })}
                    </Field>
                </>
            ),
        },
        {
            name: 'Informasi Produk',
            content: (
                <>
                    <Field
                        id="filter-brand"
                        label="Brand"
                        error={errorOf('brand')}
                    >
                        {textInput('brand')}
                    </Field>
                    <Field
                        id="filter-model"
                        label="Model"
                        error={errorOf('model')}
                    >
                        {textInput('model')}
                    </Field>
                    <Field
                        id="filter-serial_number"
                        label="Serial Number"
                        error={errorOf('serial_number')}
                    >
                        {textInput('serial_number', { mono: true })}
                    </Field>
                    <Field
                        id="filter-part_number"
                        label="Part Number"
                        error={errorOf('part_number')}
                    >
                        {textInput('part_number', { mono: true })}
                    </Field>
                </>
            ),
        },
        {
            name: 'Foto & Dokumen',
            content: (
                <>
                    <Field
                        id="filter-has_photo"
                        label="Foto Aset"
                        error={errorOf('has_photo')}
                    >
                        {optionsSelect(
                            'has_photo',
                            FILTER_YES_NO_OPTIONS,
                            'Semua',
                        )}
                    </Field>
                    <Field
                        id="filter-has_document"
                        label="Dokumen Pendukung"
                        error={errorOf('has_document')}
                    >
                        {optionsSelect(
                            'has_document',
                            FILTER_YES_NO_OPTIONS,
                            'Semua',
                        )}
                    </Field>
                </>
            ),
        },
        {
            name: 'Pembelian & Penempatan',
            content: (
                <>
                    <Field
                        id="filter-purchase_date_from"
                        label="Tanggal Pembelian Dari"
                        error={errorOf('purchase_date_from')}
                    >
                        {dateInput('purchase_date_from', 'Dari tanggal')}
                    </Field>
                    <Field
                        id="filter-purchase_date_to"
                        label="Tanggal Pembelian Sampai"
                        error={errorOf('purchase_date_to')}
                    >
                        {dateInput('purchase_date_to', 'Sampai tanggal')}
                    </Field>
                    <Field
                        id="filter-purchase_price_min"
                        label="Harga Pembelian Min"
                        error={errorOf('purchase_price_min')}
                    >
                        {numberInput('purchase_price_min')}
                    </Field>
                    <Field
                        id="filter-purchase_price_max"
                        label="Harga Pembelian Maks"
                        error={errorOf('purchase_price_max')}
                    >
                        {numberInput('purchase_price_max')}
                    </Field>
                    <Field
                        id="filter-vendor_name"
                        label="Vendor"
                        error={errorOf('vendor_name')}
                    >
                        {textInput('vendor_name', {
                            placeholder: 'Nama vendor / pemasok',
                        })}
                    </Field>
                    <Field
                        id="filter-location_id"
                        label="Lokasi"
                        error={errorOf('location_id')}
                    >
                        <Select {...selectProps('location_id')}>
                            <SelectTrigger
                                id="filter-location_id"
                                className="h-10"
                            >
                                <SelectValue placeholder="Semua lokasi" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>Semua</SelectItem>
                                {locations.map((l) => (
                                    <SelectItem key={l.id} value={l.id}>
                                        {l.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field
                        id="filter-department_id"
                        label="Department"
                        error={errorOf('department_id')}
                    >
                        <Select {...selectProps('department_id')}>
                            <SelectTrigger
                                id="filter-department_id"
                                className="h-10"
                            >
                                <SelectValue placeholder="Semua department" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>Semua</SelectItem>
                                {departments.map((d) => (
                                    <SelectItem
                                        key={d.id_department}
                                        value={d.id_department}
                                    >
                                        {d.nama_department}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                </>
            ),
        },
        {
            name: 'Tipe Aset & Data Akuntansi',
            content: (
                <>
                    <Field
                        id="filter-asset_type"
                        label="Tipe Aset"
                        error={errorOf('asset_type')}
                    >
                        {optionsSelect(
                            'asset_type',
                            FILTER_ASSET_TYPE_OPTIONS,
                            'Semua tipe',
                        )}
                    </Field>
                    <Field
                        id="filter-depreciation_method"
                        label="Metode Penyusutan"
                        error={errorOf('depreciation_method')}
                    >
                        {optionsSelect(
                            'depreciation_method',
                            FILTER_DEPRECIATION_OPTIONS,
                            'Semua metode',
                        )}
                    </Field>
                    <Field
                        id="filter-acquisition_cost_min"
                        label="Nilai Perolehan Min"
                        error={errorOf('acquisition_cost_min')}
                    >
                        {numberInput('acquisition_cost_min')}
                    </Field>
                    <Field
                        id="filter-acquisition_cost_max"
                        label="Nilai Perolehan Maks"
                        error={errorOf('acquisition_cost_max')}
                    >
                        {numberInput('acquisition_cost_max')}
                    </Field>
                    <Field
                        id="filter-useful_life_years_min"
                        label="Masa Manfaat Min (Tahun)"
                        error={errorOf('useful_life_years_min')}
                    >
                        {numberInput('useful_life_years_min')}
                    </Field>
                    <Field
                        id="filter-useful_life_years_max"
                        label="Masa Manfaat Maks (Tahun)"
                        error={errorOf('useful_life_years_max')}
                    >
                        {numberInput('useful_life_years_max')}
                    </Field>
                    <Field
                        id="filter-accumulated_depreciation_min"
                        label="Akumulasi Penyusutan Min"
                        error={errorOf('accumulated_depreciation_min')}
                    >
                        {numberInput('accumulated_depreciation_min')}
                    </Field>
                    <Field
                        id="filter-accumulated_depreciation_max"
                        label="Akumulasi Penyusutan Maks"
                        error={errorOf('accumulated_depreciation_max')}
                    >
                        {numberInput('accumulated_depreciation_max')}
                    </Field>
                    <Field
                        id="filter-has_type_override"
                        label="Override Manual Tipe"
                        error={errorOf('has_type_override')}
                    >
                        {optionsSelect(
                            'has_type_override',
                            FILTER_YES_NO_OPTIONS,
                            'Semua',
                        )}
                    </Field>
                    <Field
                        id="filter-type_override_reason"
                        label="Alasan Override"
                        error={errorOf('type_override_reason')}
                        className="md:col-span-2"
                    >
                        {textInput('type_override_reason', {
                            placeholder: 'Cari alasan override…',
                        })}
                    </Field>
                </>
            ),
        },
        {
            name: 'Garansi & Siklus Hidup',
            content: (
                <>
                    <Field
                        id="filter-in_come_date_from"
                        label="Tanggal Masuk Dari"
                        error={errorOf('in_come_date_from')}
                    >
                        {dateInput('in_come_date_from', 'Dari tanggal')}
                    </Field>
                    <Field
                        id="filter-in_come_date_to"
                        label="Tanggal Masuk Sampai"
                        error={errorOf('in_come_date_to')}
                    >
                        {dateInput('in_come_date_to', 'Sampai tanggal')}
                    </Field>
                    <Field
                        id="filter-warranty_expire_from"
                        label="Masa Garansi Dari"
                        error={errorOf('warranty_expire_from')}
                    >
                        {dateInput('warranty_expire_from', 'Dari tanggal')}
                    </Field>
                    <Field
                        id="filter-warranty_expire_to"
                        label="Masa Garansi Sampai"
                        error={errorOf('warranty_expire_to')}
                    >
                        {dateInput('warranty_expire_to', 'Sampai tanggal')}
                    </Field>
                    <Field
                        id="filter-garansi_exp_from"
                        label="Garansi Vendor Dari"
                        error={errorOf('garansi_exp_from')}
                    >
                        {dateInput('garansi_exp_from', 'Dari tanggal')}
                    </Field>
                    <Field
                        id="filter-garansi_exp_to"
                        label="Garansi Vendor Sampai"
                        error={errorOf('garansi_exp_to')}
                    >
                        {dateInput('garansi_exp_to', 'Sampai tanggal')}
                    </Field>
                    <Field
                        id="filter-broken_date_from"
                        label="Tanggal Rusak Dari"
                        error={errorOf('broken_date_from')}
                    >
                        {dateInput('broken_date_from', 'Dari tanggal')}
                    </Field>
                    <Field
                        id="filter-broken_date_to"
                        label="Tanggal Rusak Sampai"
                        error={errorOf('broken_date_to')}
                    >
                        {dateInput('broken_date_to', 'Sampai tanggal')}
                    </Field>
                </>
            ),
        },
        {
            name: 'Status & Kondisi',
            content: (
                <>
                    <Field
                        id="filter-status"
                        label="Status"
                        error={errorOf('status')}
                    >
                        {optionsSelect(
                            'status',
                            FILTER_STATUS_OPTIONS,
                            'Semua status',
                        )}
                    </Field>
                    <Field
                        id="filter-condition"
                        label="Kondisi"
                        error={errorOf('condition')}
                    >
                        {optionsSelect(
                            'condition',
                            FILTER_CONDITION_OPTIONS,
                            'Semua kondisi',
                        )}
                    </Field>
                </>
            ),
        },
        {
            name: 'Dokumen & Penanggung Jawab',
            content: (
                <>
                    <Field
                        id="filter-no_spb"
                        label="No. SPB"
                        error={errorOf('no_spb')}
                    >
                        {textInput('no_spb', {
                            mono: true,
                            placeholder: 'SPB-XXXX',
                        })}
                    </Field>
                    <Field
                        id="filter-document_number"
                        label="Nomor Dokumen"
                        error={errorOf('document_number')}
                    >
                        {textInput('document_number', {
                            mono: true,
                            placeholder: 'DOC-XXXX',
                        })}
                    </Field>
                    <Field
                        id="filter-pic"
                        label="PIC"
                        error={errorOf('pic')}
                        className="md:col-span-2"
                    >
                        <MultiSelect
                            options={employees.map((e) => ({
                                value: e.nama_employee,
                                label: e.nama_employee,
                            }))}
                            value={picValue}
                            onChange={(values) => onChange('pic', values)}
                            placeholder="Pilih penanggung jawab"
                            searchPlaceholder="Cari karyawan..."
                            emptyText="Karyawan tidak ditemukan."
                        />
                    </Field>
                </>
            ),
        },
        {
            name: 'Catatan Tambahan',
            content: (
                <Field
                    id="filter-notes"
                    label="Catatan"
                    error={errorOf('notes')}
                    className="md:col-span-2"
                >
                    <Textarea
                        id="filter-notes"
                        className="min-h-20 resize-none"
                        value={text('notes')}
                        onChange={(e) => onChange('notes', e.target.value)}
                        placeholder="Cari catatan…"
                    />
                </Field>
            ),
        },
    ];

    return (
        <div
            className="rounded-xl border border-fc-border bg-fc-panel p-5 shadow-fc"
            aria-busy={isProcessing}
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Filter className="size-4" />
                    <span className="font-medium">Filter</span>
                    {activeCount > 0 && (
                        <span className="rounded-sm border border-fc-primary/20 bg-fc-primary-tint px-1.5 text-xs font-semibold text-fc-primary tabular-nums">
                            {activeCount}
                        </span>
                    )}
                    {isDirty && (
                        <span className="text-xs font-medium text-warning">
                            Perubahan belum diterapkan
                        </span>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onReset}
                        disabled={isProcessing}
                    >
                        Reset
                    </Button>
                    <Button size="sm" onClick={onApply} disabled={isProcessing}>
                        {isProcessing && <Spinner className="mr-2 size-4" />}
                        Terapkan
                    </Button>
                </div>
            </div>

            {errorList.length > 0 && (
                <div
                    className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 p-3"
                    role="alert"
                >
                    <p className="mb-1 text-xs font-semibold text-destructive">
                        Filter tidak valid:
                    </p>
                    <ul className="list-inside list-disc text-xs text-destructive">
                        {errorList.map((message, i) => (
                            <li key={i}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}

            {sections.map((section) => (
                <Collapsible
                    key={section.name}
                    open={openSections[section.name]}
                    onOpenChange={() => toggleSection(section.name)}
                >
                    <CollapsibleTrigger className="flex w-full items-center justify-between border-t border-fc-border py-2 first:border-t-0">
                        <span className="text-sm font-medium">
                            {section.name}
                        </span>
                        <ChevronDown
                            className={cn(
                                'size-4 transition-transform',
                                openSections[section.name] && 'rotate-180',
                            )}
                        />
                    </CollapsibleTrigger>
                    <CollapsibleContent className="grid grid-cols-1 gap-4 pb-3 md:grid-cols-2">
                        {section.content}
                    </CollapsibleContent>
                </Collapsible>
            ))}
        </div>
    );
}
