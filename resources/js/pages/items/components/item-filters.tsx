import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { RefObject } from 'react';

import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import {
    AGE_OPTIONS,
    SORT_OPTIONS,
    USAGE_OPTIONS,
    compactHitArea,
    numId,
} from './item-tokens';
import type { Category, Department, GroupFacet } from './types';

/** Nilai sentinel Radix Select (item value kosong tidak diizinkan Radix). */
const ALL = 'all';

export const FILTER_PLACEHOLDERS = {
    desktop: 'Cari kode, nama, merek, atau klasifikasi...',
    mobile: 'Cari kode, nama, atau merek...',
} as const;

const selectTriggerClass = (surfaceClass = 'bg-fc-panel') =>
    cn(
        'h-11! w-full rounded-lg border-fc-border text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30',
        surfaceClass,
    );

const filterButtonClass =
    'relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-fc-border bg-fc-panel px-3 text-[13px] font-semibold text-fc-ink-muted transition-colors duration-150 outline-none after:absolute after:-inset-y-1 after:content-[\'\'] hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50';

export function rangeLabel(
    from: number | null,
    to: number | null,
    total: number,
): string {
    if (total > 0 && from !== null && to !== null) {
        return `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} item`;
    }

    return `Menampilkan 0 dari ${numId(total)} item`;
}

export function ItemSearchInput({
    value,
    onChange,
    onClear,
    placeholder,
    className,
    showShortcut = false,
    inputRef,
}: {
    value: string;
    onChange: (value: string) => void;
    onClear: () => void;
    placeholder: string;
    className?: string;
    showShortcut?: boolean;
    inputRef?: RefObject<HTMLInputElement | null>;
}) {
    return (
        <div className="relative min-w-0 flex-1">
            <Search
                className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-fc-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
            />
            <Input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className={cn(
                    'h-11! rounded-lg border-fc-border pr-11 pl-10 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30',
                    className,
                )}
            />
            {value ? (
                <button
                    type="button"
                    onClick={onClear}
                    aria-label="Bersihkan pencarian"
                    title="Bersihkan pencarian"
                    className="absolute top-1/2 right-0.5 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <X className="size-4" aria-hidden="true" />
                </button>
            ) : showShortcut ? (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 items-center rounded-md border border-fc-border-soft bg-fc-panel px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fc-ink-muted sm:inline-flex">
                    /
                </kbd>
            ) : null}
        </div>
    );
}

/** Filter cepat group klasifikasi (pill di header katalog desktop). */
export function ItemGroupPills({
    groups,
    groupsTotal,
    value,
    onChange,
}: {
    groups: GroupFacet[];
    groupsTotal: number;
    value: string;
    onChange: (value: string) => void;
}) {
    const pillClass = cn(
        'inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
        compactHitArea,
    );

    return (
        <div
            role="group"
            aria-label="Filter cepat group klasifikasi"
            className="flex flex-wrap items-center gap-1.5"
        >
            <button
                type="button"
                aria-pressed={value === ''}
                onClick={() => onChange('')}
                className={cn(
                    pillClass,
                    value === ''
                        ? 'border-fc-primary bg-fc-primary text-white'
                        : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                )}
            >
                Semua ({numId(groupsTotal)})
            </button>
            {groups.map((group) => (
                <button
                    key={group.id}
                    type="button"
                    aria-pressed={value === group.id}
                    title={`${group.name} — ${numId(group.item_count)} item`}
                    onClick={() => onChange(group.id)}
                    className={cn(
                        pillClass,
                        value === group.id
                            ? 'border-fc-primary bg-fc-primary text-white'
                            : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                    )}
                >
                    {group.name}
                </button>
            ))}
        </div>
    );
}

type SharedFilterProps = {
    search: string;
    onSearchChange: (value: string) => void;
    onClearSearch: () => void;
    group: string;
    onGroupChange: (value: string) => void;
    umur: string;
    onUmurChange: (value: string) => void;
    status: string;
    onStatusChange: (value: string) => void;
    category: string;
    onCategoryChange: (value: string) => void;
    department: string;
    onDepartmentChange: (value: string) => void;
    sort: string;
    onSortChange: (value: string) => void;
    groups: GroupFacet[];
    categories: Category[];
    departments: Department[];
    moreOpen: boolean;
    onToggleMore: () => void;
    activeAdvancedCount: number;
    hasActiveFilters: boolean;
    onReset: () => void;
};

function GroupSelect({
    value,
    onChange,
    groups,
    surfaceClass,
}: {
    value: string;
    onChange: (value: string) => void;
    groups: GroupFacet[];
    surfaceClass?: string;
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Filter group klasifikasi"
                className={selectTriggerClass(surfaceClass)}
            >
                <SelectValue placeholder="Semua Group" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>Semua Group</SelectItem>
                {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                        {group.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function UmurSelect({
    value,
    onChange,
    surfaceClass,
}: {
    value: string;
    onChange: (value: string) => void;
    surfaceClass?: string;
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Filter umur ekonomis"
                className={selectTriggerClass(surfaceClass)}
            >
                <SelectValue placeholder="Semua Umur" />
            </SelectTrigger>
            <SelectContent>
                {AGE_OPTIONS.map((option) => (
                    <SelectItem
                        key={option.value || ALL}
                        value={option.value || ALL}
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function StatusSelect({
    value,
    onChange,
    surfaceClass,
}: {
    value: string;
    onChange: (value: string) => void;
    surfaceClass?: string;
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Filter status penggunaan"
                className={selectTriggerClass(surfaceClass)}
            >
                <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
                {USAGE_OPTIONS.map((option) => (
                    <SelectItem
                        key={option.value || ALL}
                        value={option.value || ALL}
                    >
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function AdvancedFilterFields({
    idPrefix,
    category,
    onCategoryChange,
    department,
    onDepartmentChange,
    sort,
    onSortChange,
    umur,
    onUmurChange,
    showUmur = false,
    categories,
    departments,
    surfaceClass,
}: {
    idPrefix: string;
    category: string;
    onCategoryChange: (value: string) => void;
    department: string;
    onDepartmentChange: (value: string) => void;
    sort: string;
    onSortChange: (value: string) => void;
    umur?: string;
    onUmurChange?: (value: string) => void;
    showUmur?: boolean;
    categories: Category[];
    departments: Department[];
    surfaceClass: string;
}) {
    const triggerClass = selectTriggerClass(surfaceClass);

    return (
        <div
            id={`${idPrefix}-more`}
            className={cn(
                'grid gap-3 border-t border-fc-border-soft pt-3',
                showUmur ? 'sm:grid-cols-2' : 'sm:grid-cols-3',
            )}
        >
            {showUmur && onUmurChange ? (
                <UmurSelect
                    value={umur ?? ''}
                    onChange={onUmurChange}
                    surfaceClass={surfaceClass}
                />
            ) : null}
            <Select
                value={category || ALL}
                onValueChange={(next) =>
                    onCategoryChange(next === ALL ? '' : next)
                }
            >
                <SelectTrigger
                    aria-label="Filter kategori item"
                    className={triggerClass}
                >
                    <SelectValue placeholder="Semua Kategori" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL}>Semua Kategori</SelectItem>
                    {categories.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                            {option.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={department || ALL}
                onValueChange={(next) =>
                    onDepartmentChange(next === ALL ? '' : next)
                }
            >
                <SelectTrigger
                    aria-label="Filter departemen"
                    className={triggerClass}
                >
                    <SelectValue placeholder="Semua Departemen" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL}>Semua Departemen</SelectItem>
                    {departments.map((option) => (
                        <SelectItem
                            key={option.id_department}
                            value={option.id_department}
                        >
                            {option.nama_department}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={sort || ALL}
                onValueChange={(next) =>
                    onSortChange(next === ALL ? '' : next)
                }
            >
                <SelectTrigger
                    aria-label="Urutkan item"
                    className={triggerClass}
                >
                    <SelectValue placeholder="Urutkan: Terbaru" />
                </SelectTrigger>
                <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                        <SelectItem
                            key={option.value || ALL}
                            value={option.value || ALL}
                        >
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

/** Toolbar filter katalog desktop (frame FigCraft `27072`). */
export function ItemDesktopFilterBar({
    search,
    onSearchChange,
    onClearSearch,
    group,
    onGroupChange,
    umur,
    onUmurChange,
    status,
    onStatusChange,
    category,
    onCategoryChange,
    department,
    onDepartmentChange,
    sort,
    onSortChange,
    groups,
    categories,
    departments,
    moreOpen,
    onToggleMore,
    activeAdvancedCount,
    hasActiveFilters,
    onReset,
    searchInputRef,
}: SharedFilterProps & {
    searchInputRef?: RefObject<HTMLInputElement | null>;
}) {
    return (
        <div className="rounded-[10px] border border-fc-border-soft bg-card p-3 shadow-fc">
            <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-[240px] flex-1">
                    <ItemSearchInput
                        value={search}
                        onChange={onSearchChange}
                        onClear={onClearSearch}
                        placeholder={FILTER_PLACEHOLDERS.desktop}
                        className="bg-fc-panel"
                        showShortcut
                        inputRef={searchInputRef}
                    />
                </div>

                <div className="w-[150px] shrink-0">
                    <GroupSelect
                        value={group}
                        onChange={onGroupChange}
                        groups={groups}
                    />
                </div>
                <div className="w-[128px] shrink-0">
                    <UmurSelect value={umur} onChange={onUmurChange} />
                </div>
                <div className="w-[140px] shrink-0">
                    <StatusSelect value={status} onChange={onStatusChange} />
                </div>

                <button
                    type="button"
                    onClick={onToggleMore}
                    aria-expanded={moreOpen}
                    aria-controls="items-desktop-more"
                    className={filterButtonClass}
                >
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Filter lainnya
                    {activeAdvancedCount > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-fc-primary-tint px-1 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                            {activeAdvancedCount}
                        </span>
                    ) : null}
                </button>

                <button
                    type="button"
                    onClick={onReset}
                    disabled={!hasActiveFilters}
                    className={filterButtonClass}
                >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Reset
                </button>
            </div>

            {moreOpen ? (
                <div className="mt-3">
                    <AdvancedFilterFields
                        idPrefix="items-desktop"
                        category={category}
                        onCategoryChange={onCategoryChange}
                        department={department}
                        onDepartmentChange={onDepartmentChange}
                        sort={sort}
                        onSortChange={onSortChange}
                        categories={categories}
                        departments={departments}
                        surfaceClass="bg-fc-panel"
                    />
                </div>
            ) : null}
        </div>
    );
}

/** Panel filter mobile (frame FigCraft `27823`). */
export function ItemMobileFilterPanel({
    search,
    onSearchChange,
    onClearSearch,
    group,
    onGroupChange,
    umur,
    onUmurChange,
    status,
    onStatusChange,
    category,
    onCategoryChange,
    department,
    onDepartmentChange,
    sort,
    onSortChange,
    groups,
    categories,
    departments,
    moreOpen,
    onToggleMore,
    activeAdvancedCount,
    hasActiveFilters,
    onReset,
    from,
    to,
    total,
}: SharedFilterProps & {
    from: number | null;
    to: number | null;
    total: number;
}) {
    return (
        <section
            aria-label="Filter master item"
            className="flex flex-col gap-2 rounded-[10px] border border-fc-border bg-fc-panel p-3"
        >
            <ItemSearchInput
                value={search}
                onChange={onSearchChange}
                onClear={onClearSearch}
                placeholder={FILTER_PLACEHOLDERS.mobile}
                className="bg-card"
            />

            <div className="grid grid-cols-2 gap-2">
                <GroupSelect
                    value={group}
                    onChange={onGroupChange}
                    groups={groups}
                    surfaceClass="bg-card"
                />
                <StatusSelect
                    value={status}
                    onChange={onStatusChange}
                    surfaceClass="bg-card"
                />
            </div>

            <button
                type="button"
                onClick={onToggleMore}
                aria-expanded={moreOpen}
                aria-controls="items-mobile-more"
                className="inline-flex h-11 items-center gap-1.5 self-start px-1 text-[12px] font-semibold text-fc-indigo-ink outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40"
            >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                Filter lainnya
                {activeAdvancedCount > 0 ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-fc-primary-tint px-1 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                        {activeAdvancedCount}
                    </span>
                ) : null}
            </button>

            {moreOpen ? (
                <AdvancedFilterFields
                    idPrefix="items-mobile"
                    category={category}
                    onCategoryChange={onCategoryChange}
                    department={department}
                    onDepartmentChange={onDepartmentChange}
                    sort={sort}
                    onSortChange={onSortChange}
                    umur={umur}
                    onUmurChange={onUmurChange}
                    showUmur
                    categories={categories}
                    departments={departments}
                    surfaceClass="bg-card"
                />
            ) : null}

            <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                    {rangeLabel(from, to, total)}
                </span>
                <button
                    type="button"
                    onClick={onReset}
                    disabled={!hasActiveFilters}
                    className="inline-flex h-11 shrink-0 items-center gap-1 px-1 text-[11px] leading-[14px] font-semibold text-fc-indigo-ink outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Reset Filter
                </button>
            </div>
        </section>
    );
}
