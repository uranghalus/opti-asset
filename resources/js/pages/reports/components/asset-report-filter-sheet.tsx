import { AlertCircle, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MultiSelect } from '@/components/multi-select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import {
    Field,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    ASSET_REPORT_FILTER_LABELS,
    FILTER_ASSET_TYPE_OPTIONS,
    FILTER_CONDITION_OPTIONS,
    FILTER_DEPRECIATION_OPTIONS,
    FILTER_STATUS_OPTIONS,
    FILTER_YES_NO_OPTIONS,
} from '@/lib/asset-report-filters';
import { cn } from '@/lib/utils';

import { countActiveFilters } from './asset-report-filter-utils';
import type { ReportFilterState } from './asset-report-filter-utils';

const ALL = '__all__';

const fieldId = (key: string): string => `sheet-filter-${key}`;

type ClassificationOption = {
    value: string;
    label: string;
    level: string;
};

type TabId = 'identity' | 'purchase' | 'lifecycle';

/**
 * Seluruh 41 field filter dikelompokkan per tugas. Daftar key di bawah juga
 * dipakai untuk menghitung badge tab dan menentukan tab tujuan saat error.
 */
const TAB_CONFIG = [
    {
        id: 'identity',
        label: 'Identitas',
        longLabel: 'Identitas & Penempatan',
        keys: [
            'asset_type',
            'classification',
            'item_id',
            'kode_asset',
            'brand',
            'model',
            'serial_number',
            'part_number',
            'location_id',
            'department_id',
            'pic',
            'status',
            'condition',
            'has_photo',
            'has_document',
        ],
    },
    {
        id: 'purchase',
        label: 'Pembelian',
        longLabel: 'Pembelian & Nilai',
        keys: [
            'vendor_name',
            'purchase_date_from',
            'purchase_date_to',
            'purchase_price_min',
            'purchase_price_max',
            'depreciation_method',
            'acquisition_cost_min',
            'acquisition_cost_max',
            'useful_life_years_min',
            'useful_life_years_max',
            'accumulated_depreciation_min',
            'accumulated_depreciation_max',
            'has_type_override',
            'type_override_reason',
        ],
    },
    {
        id: 'lifecycle',
        label: 'Garansi',
        longLabel: 'Garansi & Administrasi',
        keys: [
            'in_come_date_from',
            'in_come_date_to',
            'warranty_expire_from',
            'warranty_expire_to',
            'garansi_exp_from',
            'garansi_exp_to',
            'broken_date_from',
            'broken_date_to',
            'no_spb',
            'document_number',
            'notes',
        ],
    },
] as const satisfies ReadonlyArray<{
    id: TabId;
    label: string;
    longLabel: string;
    keys: readonly string[];
}>;

const FIELD_TAB: Record<string, TabId> = {};

TAB_CONFIG.forEach((tab) => {
    tab.keys.forEach((key) => {
        FIELD_TAB[key] = tab.id;
    });
});

const controlClass =
    'h-11! min-h-11 w-full rounded-lg border-fc-border bg-fc-canvas text-[13px] text-fc-ink shadow-none placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30';

const datePickerClass =
    'h-11! min-h-11 w-full justify-start gap-2 rounded-lg border-fc-border bg-fc-canvas px-3 text-[13px] font-normal text-fc-ink shadow-none focus-visible:border-fc-primary focus-visible:ring-fc-primary/30';

const inputGroupClass =
    'h-11! min-h-11 rounded-lg border-fc-border bg-fc-canvas shadow-none focus-within:border-fc-primary focus-within:ring-2 focus-within:ring-fc-primary/25 has-[[data-slot=input-group-control]:focus-visible]:border-fc-primary has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-fc-primary/25';

function FieldBlock({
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
        <Field
            className={cn('min-w-0 gap-1.5', className)}
            data-invalid={Boolean(error)}
        >
            <FieldLabel
                htmlFor={id}
                className="text-[12px] leading-4 font-medium text-fc-ink-muted"
            >
                {label}
            </FieldLabel>
            {children}
            {error ? (
                <FieldError
                    id={`${id}-error`}
                    className="text-[11px] leading-4 font-normal text-destructive"
                >
                    {error}
                </FieldError>
            ) : null}
        </Field>
    );
}

function FilterSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <Card className="gap-0 rounded-xl border-fc-border-soft bg-fc-panel/60 p-4 shadow-none">
            <FieldSet className="min-w-0 gap-0">
                <FieldLegend
                    variant="label"
                    className="mb-0 font-jakarta text-[13px] leading-5 font-semibold text-fc-ink"
                >
                    {title}
                </FieldLegend>
                <Separator className="my-3 bg-fc-border-soft" />
                <FieldGroup className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                    {children}
                </FieldGroup>
            </FieldSet>
        </Card>
    );
}

function RangeGroup({
    legend,
    children,
}: {
    legend: string;
    children: ReactNode;
}) {
    return (
        <FieldSet className="min-w-0 gap-0 sm:col-span-2">
            <FieldLegend
                variant="label"
                className="mb-1.5 text-[12px] leading-4 font-medium text-fc-ink-muted"
            >
                {legend}
            </FieldLegend>
            <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {children}
            </FieldGroup>
        </FieldSet>
    );
}

type FilterSheetProps = {
    open: boolean;
    filterState: ReportFilterState;
    errors: Record<string, string | string[]>;
    isProcessing: boolean;
    isDirty: boolean;
    items: { id: string; code: string; name: string }[];
    locations: { id: string; name: string }[];
    departments: { id_department: string; nama_department: string }[];
    employees: { id_employee: string; nama_employee: string }[];
    classifications?: ClassificationOption[];
    onOpenChange: (open: boolean) => void;
    onChange: (key: string, value: string | string[]) => void;
    onApply: () => void;
    onReset: () => void;
};

/**
 * Sheet filter laporan aset (desktop: panel samping, mobile: bottom sheet).
 * Tiga tab berbasis tugas menampung seluruh field lama tanpa accordion
 * bertingkat; footer sticky memuat Reset dan Terapkan Filter.
 */
export function AssetReportFilterSheet({
    open,
    filterState,
    errors,
    isProcessing,
    isDirty,
    items,
    locations,
    departments,
    employees,
    classifications = [],
    onOpenChange,
    onChange,
    onApply,
    onReset,
}: FilterSheetProps) {
    const isMobile = useIsMobile();
    const [activeTab, setActiveTab] = useState<TabId>('identity');
    const [prevOpen, setPrevOpen] = useState(open);
    const [prevErrors, setPrevErrors] = useState(errors);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const errorSummaryRef = useRef<HTMLDivElement | null>(null);

    const errorEntries = useMemo(() => {
        const entries: { key: string; label: string; message: string }[] = [];

        Object.entries(errors).forEach(([key, value]) => {
            const messages = Array.isArray(value) ? value : [value];

            messages.forEach((message) => {
                if (message) {
                    entries.push({
                        key,
                        label: ASSET_REPORT_FILTER_LABELS[key] ?? key,
                        message,
                    });
                }
            });
        });

        return entries;
    }, [errors]);

    if (prevOpen !== open) {
        setPrevOpen(open);

        if (open) {
            setActiveTab('identity');
        }
    }

    if (prevErrors !== errors) {
        setPrevErrors(errors);

        if (errorEntries.length > 0) {
            const firstTab = FIELD_TAB[errorEntries[0].key];

            if (firstTab) {
                setActiveTab(firstTab);
            }
        }
    }

    useEffect(() => {
        if (!open || errorEntries.length === 0) {
            return;
        }

        const timeout = window.setTimeout(() => {
            errorSummaryRef.current?.focus();
        }, 80);

        return () => window.clearTimeout(timeout);
    }, [errorEntries, open]);

    useEffect(() => {
        const viewport = scrollRef.current?.querySelector<HTMLElement>(
            '[data-slot="scroll-area-viewport"]',
        );

        viewport?.scrollTo({ top: 0 });
    }, [activeTab]);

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

    const jumpToField = (key: string): void => {
        const tab = FIELD_TAB[key];

        if (tab) {
            setActiveTab(tab);
        }

        window.setTimeout(() => {
            const element = document.getElementById(fieldId(key));

            if (element instanceof HTMLElement) {
                element.focus({ preventScroll: true });
                element.scrollIntoView({ block: 'center' });
            }
        }, 80);
    };

    const renderTextInput = (
        key: string,
        opts: { mono?: boolean; placeholder?: string } = {},
    ) => {
        const id = fieldId(key);
        const error = errorOf(key);

        return (
            <Input
                id={id}
                value={text(key)}
                onChange={(event) => onChange(key, event.target.value)}
                placeholder={opts.placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className={cn(
                    controlClass,
                    opts.mono && 'font-mono tabular-nums',
                )}
            />
        );
    };

    const textField = (
        key: string,
        label: string,
        opts: { mono?: boolean; placeholder?: string } = {},
        className?: string,
    ) => {
        const id = fieldId(key);

        return (
            <FieldBlock
                key={key}
                id={id}
                label={label}
                error={errorOf(key)}
                className={className}
            >
                {renderTextInput(key, opts)}
            </FieldBlock>
        );
    };

    const selectField = (
        key: string,
        label: string,
        options: readonly { value: string; label: string }[],
        placeholder: string,
        className?: string,
    ) => {
        const id = fieldId(key);
        const error = errorOf(key);

        return (
            <FieldBlock
                key={key}
                id={id}
                label={label}
                error={error}
                className={className}
            >
                <Select
                    value={text(key) || ALL}
                    onValueChange={(value) =>
                        onChange(key, value === ALL ? '' : value)
                    }
                >
                    <SelectTrigger
                        id={id}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${id}-error` : undefined}
                        className={controlClass}
                    >
                        <SelectValue placeholder={placeholder} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>Semua</SelectItem>
                        {options.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </FieldBlock>
        );
    };

    const yesNoField = (key: string, label: string) =>
        selectField(key, label, FILTER_YES_NO_OPTIONS, 'Semua');

    const dateRangeField = (base: string, legend: string) => {
        const fromKey = `${base}_from`;
        const toKey = `${base}_to`;

        const renderDate = (
            key: string,
            label: string,
            placeholder: string,
        ) => {
            const id = fieldId(key);
            const error = errorOf(key);

            return (
                <FieldBlock key={key} id={id} label={label} error={error}>
                    <DatePicker
                        id={id}
                        value={text(key)}
                        onChange={(value) => onChange(key, value)}
                        placeholder={placeholder}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${id}-error` : undefined}
                        className={datePickerClass}
                    />
                </FieldBlock>
            );
        };

        return (
            <RangeGroup key={base} legend={legend}>
                {renderDate(fromKey, 'Dari', 'Dari tanggal')}
                {renderDate(toKey, 'Sampai', 'Sampai tanggal')}
            </RangeGroup>
        );
    };

    const numberRangeField = (
        base: string,
        legend: string,
        opts: {
            prefix?: string;
            suffix?: string;
            integer?: boolean;
            placeholderFrom?: string;
            placeholderTo?: string;
        } = {},
    ) => {
        const minKey = `${base}_min`;
        const maxKey = `${base}_max`;

        const renderNumber = (
            key: string,
            label: string,
            placeholder: string,
        ) => {
            const id = fieldId(key);
            const error = errorOf(key);

            return (
                <FieldBlock key={key} id={id} label={label} error={error}>
                    <InputGroup className={inputGroupClass}>
                        {opts.prefix ? (
                            <InputGroupAddon
                                align="inline-start"
                                className="pl-3 text-[12px] font-medium text-fc-ink-muted"
                            >
                                {opts.prefix}
                            </InputGroupAddon>
                        ) : null}
                        <InputGroupInput
                            id={id}
                            type="number"
                            inputMode={opts.integer ? 'numeric' : 'decimal'}
                            min="0"
                            step={opts.integer ? '1' : 'any'}
                            value={text(key)}
                            onChange={(event) =>
                                onChange(key, event.target.value)
                            }
                            placeholder={placeholder}
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? `${id}-error` : undefined}
                            className="h-11! px-3 text-[13px] text-fc-ink tabular-nums placeholder:text-fc-ink-muted"
                        />
                        {opts.suffix ? (
                            <InputGroupAddon
                                align="inline-end"
                                className="pr-3 text-[11px] font-medium text-fc-ink-muted"
                            >
                                {opts.suffix}
                            </InputGroupAddon>
                        ) : null}
                    </InputGroup>
                </FieldBlock>
            );
        };

        return (
            <RangeGroup key={base} legend={legend}>
                {renderNumber(
                    minKey,
                    'Dari',
                    opts.placeholderFrom ?? 'Nilai minimum',
                )}
                {renderNumber(
                    maxKey,
                    'Sampai',
                    opts.placeholderTo ?? 'Nilai maksimum',
                )}
            </RangeGroup>
        );
    };

    const picValue = Array.isArray(filterState.pic) ? filterState.pic : [];
    const picError = errorOf('pic');
    const picId = fieldId('pic');
    const draftActiveCount = countActiveFilters(filterState);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                id="asset-report-filter-sheet"
                side={isMobile ? 'bottom' : 'right'}
                className={cn(
                    'flex flex-col gap-0 border-fc-border bg-card p-0 [&>button.ring-offset-background]:hidden',
                    isMobile
                        ? 'h-[92dvh] max-h-[92dvh] w-full rounded-t-2xl border-t'
                        : 'h-full w-full border-l sm:w-[560px] sm:max-w-[92vw]',
                )}
            >
                <SheetHeader className="shrink-0 border-b border-fc-border-soft px-5 py-4">
                    <div className="flex items-start gap-3">
                        <div
                            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-fc-primary-tint bg-fc-primary-tint text-fc-indigo-ink"
                            aria-hidden="true"
                        >
                            <SlidersHorizontal className="size-[18px]" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <SheetTitle className="font-jakarta text-[16px] leading-6 font-semibold tracking-[-0.2px] text-fc-ink">
                                Filter Laporan
                            </SheetTitle>
                            <SheetDescription className="mt-1 text-[12px] leading-4 text-fc-ink-muted">
                                Pilih kriteria untuk mempersempit data aset.
                                Perubahan diterapkan setelah menekan Terapkan
                                Filter.
                            </SheetDescription>
                        </div>
                        <SheetClose asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Tutup panel filter"
                                title="Tutup"
                                className="-mt-1 -mr-1 size-9 min-h-9 min-w-9 shrink-0 rounded-lg text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink"
                            >
                                <X className="size-5" aria-hidden="true" />
                            </Button>
                        </SheetClose>
                    </div>
                </SheetHeader>

                <Tabs
                    value={activeTab}
                    onValueChange={(value) => setActiveTab(value as TabId)}
                    className="flex min-h-0 flex-1 flex-col gap-0"
                >
                    <div className="shrink-0 px-5 pt-4">
                        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl border border-fc-border-soft bg-fc-panel p-1">
                            {TAB_CONFIG.map((tab) => {
                                const count = tab.keys.filter((key) => {
                                    const value = filterState[key];

                                    return (
                                        value !== '' &&
                                        value !== null &&
                                        value !== undefined &&
                                        !(
                                            Array.isArray(value) &&
                                            value.length === 0
                                        )
                                    );
                                }).length;

                                return (
                                    <TabsTrigger
                                        key={tab.id}
                                        value={tab.id}
                                        className="h-11! min-h-11 cursor-pointer gap-1.5 rounded-lg border border-transparent px-2 text-[11px] leading-4 font-semibold whitespace-nowrap text-fc-ink-muted transition-colors duration-150 outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 data-[state=active]:border-fc-border-soft data-[state=active]:bg-card data-[state=active]:text-fc-indigo-ink data-[state=active]:shadow-fc sm:text-[12px]"
                                    >
                                        {tab.label}
                                        {count > 0 ? (
                                            <Badge
                                                variant="secondary"
                                                className="h-5 min-w-5 rounded-md border-transparent bg-fc-primary-tint px-1 text-[10px] font-semibold text-fc-indigo-ink tabular-nums"
                                            >
                                                {count}
                                            </Badge>
                                        ) : null}
                                    </TabsTrigger>
                                );
                            })}
                        </TabsList>
                    </div>

                    <div ref={scrollRef} className="min-h-0 flex-1">
                        <ScrollArea className="h-full">
                            <div className="px-5 py-4">
                                {errorEntries.length > 0 ? (
                                    <Alert
                                        ref={errorSummaryRef}
                                        variant="destructive"
                                        tabIndex={-1}
                                        aria-labelledby="filter-error-title"
                                        className="mb-4 border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
                                    >
                                        <AlertCircle
                                            className="mt-0.5 size-4"
                                            aria-hidden="true"
                                        />
                                        <AlertTitle
                                            id="filter-error-title"
                                            className="text-xs font-semibold"
                                        >
                                            Filter tidak valid
                                        </AlertTitle>
                                        <AlertDescription className="mt-1 text-xs text-destructive/90">
                                            <ul className="flex list-disc flex-col gap-1 pl-4">
                                                {errorEntries.map(
                                                    (entry, index) => (
                                                        <li
                                                            key={`${entry.key}-${index}`}
                                                        >
                                                            <Button
                                                                type="button"
                                                                variant="link"
                                                                size="sm"
                                                                onClick={() =>
                                                                    jumpToField(
                                                                        entry.key,
                                                                    )
                                                                }
                                                                className="h-auto min-h-0 justify-start p-0 text-left text-xs font-normal whitespace-normal text-destructive underline underline-offset-2 hover:text-destructive/80"
                                                            >
                                                                {entry.label}:{' '}
                                                                {entry.message}
                                                            </Button>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </AlertDescription>
                                    </Alert>
                                ) : null}

                                <TabsContent
                                    value="identity"
                                    className="outline-none"
                                >
                                    <div className="flex flex-col gap-4">
                                        <FilterSection title="Identitas Aset">
                                            {selectField(
                                                'asset_type',
                                                'Tipe Aset',
                                                FILTER_ASSET_TYPE_OPTIONS,
                                                'Semua tipe',
                                            )}
                                            {selectField(
                                                'classification',
                                                'Klasifikasi Aset',
                                                classifications,
                                                'Semua klasifikasi',
                                            )}
                                            {selectField(
                                                'item_id',
                                                'Item',
                                                items.map((item) => ({
                                                    value: item.id,
                                                    label: `${item.code} - ${item.name}`,
                                                })),
                                                'Semua item',
                                                'sm:col-span-2',
                                            )}
                                            {textField(
                                                'kode_asset',
                                                'Kode Aset',
                                                {
                                                    mono: true,
                                                    placeholder:
                                                        'Cari kode aset…',
                                                },
                                            )}
                                            {textField(
                                                'brand',
                                                'Merek / Tipe',
                                                {
                                                    placeholder:
                                                        'Cari merek atau tipe…',
                                                },
                                            )}
                                            {textField('model', 'Model', {
                                                placeholder: 'Cari model…',
                                            })}
                                            {textField(
                                                'serial_number',
                                                'Serial Number',
                                                { mono: true },
                                            )}
                                            {textField(
                                                'part_number',
                                                'Part Number',
                                                { mono: true },
                                            )}
                                        </FilterSection>

                                        <FilterSection title="Penempatan & Status">
                                            {selectField(
                                                'location_id',
                                                'Lokasi Penempatan',
                                                locations.map((location) => ({
                                                    value: location.id,
                                                    label: location.name,
                                                })),
                                                'Semua lokasi',
                                            )}
                                            {selectField(
                                                'department_id',
                                                'Department',
                                                departments.map(
                                                    (department) => ({
                                                        value: department.id_department,
                                                        label: department.nama_department,
                                                    }),
                                                ),
                                                'Semua department',
                                            )}
                                            <FieldBlock
                                                id={picId}
                                                label="PIC"
                                                error={picError}
                                                className="sm:col-span-2"
                                            >
                                                <MultiSelect
                                                    id={picId}
                                                    options={employees.map(
                                                        (employee) => ({
                                                            value: employee.nama_employee,
                                                            label: employee.nama_employee,
                                                        }),
                                                    )}
                                                    value={picValue}
                                                    onChange={(values) =>
                                                        onChange('pic', values)
                                                    }
                                                    placeholder="Pilih penanggung jawab"
                                                    searchPlaceholder="Cari karyawan..."
                                                    emptyText="Karyawan tidak ditemukan."
                                                    aria-invalid={Boolean(
                                                        picError,
                                                    )}
                                                    aria-describedby={
                                                        picError
                                                            ? `${picId}-error`
                                                            : undefined
                                                    }
                                                    triggerClassName="min-h-11! rounded-lg border-fc-border bg-fc-canvas px-3 py-2 text-[13px] font-normal text-fc-ink shadow-none backdrop-blur-none"
                                                />
                                            </FieldBlock>
                                            {selectField(
                                                'status',
                                                'Status Aset',
                                                FILTER_STATUS_OPTIONS,
                                                'Semua status',
                                            )}
                                            {selectField(
                                                'condition',
                                                'Kondisi Fisik',
                                                FILTER_CONDITION_OPTIONS,
                                                'Semua kondisi',
                                            )}
                                        </FilterSection>

                                        <FilterSection title="Kelengkapan Data">
                                            {yesNoField(
                                                'has_photo',
                                                'Foto Aset',
                                            )}
                                            {yesNoField(
                                                'has_document',
                                                'Dokumen Pendukung',
                                            )}
                                        </FilterSection>
                                    </div>
                                </TabsContent>

                                <TabsContent
                                    value="purchase"
                                    className="outline-none"
                                >
                                    <div className="flex flex-col gap-4">
                                        <FilterSection title="Pembelian">
                                            {textField(
                                                'vendor_name',
                                                'Vendor',
                                                {
                                                    placeholder:
                                                        'Nama vendor / pemasok',
                                                },
                                                'sm:col-span-2',
                                            )}
                                            {dateRangeField(
                                                'purchase_date',
                                                'Tanggal Pembelian',
                                            )}
                                            {numberRangeField(
                                                'purchase_price',
                                                'Harga Pembelian',
                                                { prefix: 'Rp' },
                                            )}
                                        </FilterSection>

                                        <FilterSection title="Penyusutan & Nilai">
                                            {selectField(
                                                'depreciation_method',
                                                'Metode Penyusutan',
                                                FILTER_DEPRECIATION_OPTIONS,
                                                'Semua metode',
                                            )}
                                            {yesNoField(
                                                'has_type_override',
                                                'Override Manual Tipe',
                                            )}
                                            {numberRangeField(
                                                'acquisition_cost',
                                                'Nilai Perolehan',
                                                { prefix: 'Rp' },
                                            )}
                                            {numberRangeField(
                                                'useful_life_years',
                                                'Masa Manfaat',
                                                {
                                                    suffix: 'tahun',
                                                    integer: true,
                                                    placeholderFrom: 'Min',
                                                    placeholderTo: 'Maks',
                                                },
                                            )}
                                            {numberRangeField(
                                                'accumulated_depreciation',
                                                'Akumulasi Penyusutan',
                                                { prefix: 'Rp' },
                                            )}
                                            {textField(
                                                'type_override_reason',
                                                'Alasan Override',
                                                {
                                                    placeholder:
                                                        'Cari alasan override…',
                                                },
                                                'sm:col-span-2',
                                            )}
                                        </FilterSection>
                                    </div>
                                </TabsContent>

                                <TabsContent
                                    value="lifecycle"
                                    className="outline-none"
                                >
                                    <div className="flex flex-col gap-4">
                                        <FilterSection title="Siklus Hidup Aset">
                                            {dateRangeField(
                                                'in_come_date',
                                                'Tanggal Masuk',
                                            )}
                                            {dateRangeField(
                                                'warranty_expire',
                                                'Masa Garansi',
                                            )}
                                            {dateRangeField(
                                                'garansi_exp',
                                                'Garansi Vendor',
                                            )}
                                            {dateRangeField(
                                                'broken_date',
                                                'Tanggal Rusak',
                                            )}
                                        </FilterSection>

                                        <FilterSection title="Dokumen & Catatan">
                                            {textField('no_spb', 'No. SPB', {
                                                mono: true,
                                                placeholder: 'SPB-XXXX',
                                            })}
                                            {textField(
                                                'document_number',
                                                'Nomor Dokumen',
                                                {
                                                    mono: true,
                                                    placeholder: 'DOC-XXXX',
                                                },
                                            )}
                                            <FieldBlock
                                                id={fieldId('notes')}
                                                label="Catatan"
                                                error={errorOf('notes')}
                                                className="sm:col-span-2"
                                            >
                                                <Textarea
                                                    id={fieldId('notes')}
                                                    value={text('notes')}
                                                    onChange={(event) =>
                                                        onChange(
                                                            'notes',
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder="Cari catatan…"
                                                    aria-invalid={Boolean(
                                                        errorOf('notes'),
                                                    )}
                                                    aria-describedby={
                                                        errorOf('notes')
                                                            ? `${fieldId('notes')}-error`
                                                            : undefined
                                                    }
                                                    className="min-h-24 resize-none rounded-lg border-fc-border bg-fc-canvas text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                                                />
                                            </FieldBlock>
                                        </FilterSection>
                                    </div>
                                </TabsContent>
                            </div>
                        </ScrollArea>
                    </div>
                </Tabs>

                <SheetFooter className="shrink-0 flex-col gap-3 border-fc-border-soft bg-card px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <Badge
                            variant="secondary"
                            className="h-6 rounded-md border-fc-border-soft bg-fc-panel px-2 text-[11px] font-semibold text-fc-ink tabular-nums"
                        >
                            {draftActiveCount > 0
                                ? `${draftActiveCount} filter aktif`
                                : 'Belum ada filter aktif'}
                        </Badge>
                        {isDirty ? (
                            <p className="flex items-center gap-1.5 text-[11px] leading-4 font-medium text-fc-amber-deep">
                                <span
                                    className="size-1.5 rounded-full bg-fc-amber-deep"
                                    aria-hidden="true"
                                />
                                Perubahan belum diterapkan
                            </p>
                        ) : null}
                    </div>

                    <div className="flex w-full items-center gap-2 sm:w-auto">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={onReset}
                                    disabled={
                                        isProcessing || draftActiveCount === 0
                                    }
                                    aria-label="Reset filter"
                                    className="size-11 min-h-11 min-w-11 shrink-0 rounded-lg border-fc-border bg-card text-fc-ink shadow-none hover:bg-fc-track"
                                >
                                    <RotateCcw
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="z-[150]">
                                Reset filter
                            </TooltipContent>
                        </Tooltip>
                        <Button
                            type="button"
                            onClick={onApply}
                            disabled={isProcessing}
                            className="h-11 min-h-11 flex-1 gap-2 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-none hover:bg-fc-primary-hover sm:flex-none dark:text-fc-canvas"
                        >
                            {isProcessing ? (
                                <Spinner className="size-4" />
                            ) : null}
                            Terapkan Filter
                        </Button>
                    </div>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
