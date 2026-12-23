import { Search, X } from 'lucide-react';
import type {RefObject} from 'react';

import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { compactHitArea } from '@/pages/items/components/item-tokens';

import { PER_PAGE_OPTIONS, SORT_OPTIONS, STATUS_OPTIONS } from './category-tokens';
import type { GroupOption, LevelCounts } from './types';

const ALL = '__all__';

export const CATALOG_FILTER_PLACEHOLDERS = {
    desktop: 'Cari kode atau nama kategori...',
    mobile: 'Cari kode atau nama...',
} as const;

const selectTriggerClass =
    'h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30';

const filterButtonClass =
    'relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-fc-border bg-fc-panel px-3 text-[13px] font-semibold text-fc-ink-muted transition-colors duration-150 outline-none after:absolute after:-inset-y-1 after:content-[\'\'] hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50';

/** Input pencarian katalog dengan shortcut `/` (ref dipegang halaman). */
export function CategorySearchInput({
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
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-fc-border bg-fc-panel px-1.5 py-0.5 text-[10px] font-semibold text-fc-ink-muted md:inline">
                    /
                </kbd>
            ) : null}
        </div>
    );
}

/** Pill level klasifikasi: Semua / Golongan / Kategori / Cluster / Sub Cluster (angka dari server). */
export function CategoryLevelPills({
    counts,
    value,
    onChange,
}: {
    counts: LevelCounts;
    value: string;
    onChange: (level: string) => void;
}) {
    const pills = [
        { key: '', label: 'Semua', count: counts.all },
        { key: 'GROUP', label: 'Golongan', count: counts.GROUP },
        { key: 'CATEGORY', label: 'Kategori', count: counts.CATEGORY },
        { key: 'CLUSTER', label: 'Cluster', count: counts.CLUSTER },
        { key: 'SUBCLUSTER', label: 'Sub Cluster', count: counts.SUBCLUSTER },
    ];

    const pillClass = (active: boolean) =>
        cn(
            'inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
            compactHitArea,
            active
                ? 'border-fc-primary bg-fc-primary text-white dark:text-fc-canvas'
                : 'border-fc-border bg-fc-panel text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
        );

    return (
        <div role="group" aria-label="Filter level klasifikasi" className="flex flex-wrap items-center gap-1.5">
            {pills.map((pill) => {
                const active = value === pill.key;

                return (
                    <button
                        key={pill.key || 'all'}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(pill.key)}
                        className={pillClass(active)}
                    >
                        {pill.label} ({pill.count})
                    </button>
                );
            })}
        </div>
    );
}

function CategoryGroupSelect({
    value,
    onChange,
    groups,
}: {
    value: string;
    onChange: (value: string) => void;
    groups: GroupOption[];
}) {
    return (
        <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
            <SelectTrigger aria-label="Filter golongan klasifikasi" className={selectTriggerClass}>
                <SelectValue placeholder="Semua Golongan" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>Semua Golongan</SelectItem>
                {groups.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                        {option.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function CategoryStatusSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
            <SelectTrigger aria-label="Filter status pemakaian item" className={selectTriggerClass}>
                <SelectValue placeholder="Semua status" />
            </SelectTrigger>
            <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value || ALL} value={option.value || ALL}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function CategorySortSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    return (
        <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? '' : next)}>
            <SelectTrigger aria-label="Urutkan kategori" className={selectTriggerClass}>
                <SelectValue placeholder="Terbaru" />
            </SelectTrigger>
            <SelectContent>
                {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value || ALL} value={option.value || ALL}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

function CategoryPerPageSelect({ value, onChange }: { value: number; onChange: (value: number) => void }) {
    return (
        <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
            <SelectTrigger aria-label="Jumlah baris per halaman" className={selectTriggerClass}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {PER_PAGE_OPTIONS.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                        {size} baris
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

/** Filter bar desktop (frame 28080): cari + golongan + status + urutan + reset. */
export function CategoryDesktopFilterBar({
    search,
    onSearchChange,
    onClearSearch,
    group,
    onGroupChange,
    groups,
    status,
    onStatusChange,
    sort,
    onSortChange,
    hasActiveFilters,
    onReset,
    searchInputRef,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    onClearSearch: () => void;
    group: string;
    onGroupChange: (value: string) => void;
    groups: GroupOption[];
    status: string;
    onStatusChange: (value: string) => void;
    sort: string;
    onSortChange: (value: string) => void;
    hasActiveFilters: boolean;
    onReset: () => void;
    searchInputRef?: RefObject<HTMLInputElement | null>;
}) {
    return (
        <div className="rounded-[10px] border border-fc-border-soft bg-card p-3 shadow-fc">
            <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-[240px] flex-1">
                    <CategorySearchInput
                        value={search}
                        onChange={onSearchChange}
                        onClear={onClearSearch}
                        placeholder={CATALOG_FILTER_PLACEHOLDERS.desktop}
                        className="bg-fc-panel"
                        showShortcut
                        inputRef={searchInputRef}
                    />
                </div>
                <div className="w-[160px] shrink-0">
                    <CategoryGroupSelect value={group} onChange={onGroupChange} groups={groups} />
                </div>
                <div className="w-[148px] shrink-0">
                    <CategoryStatusSelect value={status} onChange={onStatusChange} />
                </div>
                <div className="w-[148px] shrink-0">
                    <CategorySortSelect value={sort} onChange={onSortChange} />
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    disabled={!hasActiveFilters}
                    aria-label="Reset semua filter kategori"
                    className={filterButtonClass}
                >
                    Reset Filter
                </button>
            </div>
        </div>
    );
}

/** Panel filter mobile (frame 28590): cari + grid kontrol setara desktop + rentang. */
export function CategoryMobileFilterPanel({
    search,
    onSearchChange,
    onClearSearch,
    group,
    onGroupChange,
    groups,
    status,
    onStatusChange,
    sort,
    onSortChange,
    perPage,
    onPerPageChange,
    hasActiveFilters,
    onReset,
    rangeText,
    searchInputRef,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    onClearSearch: () => void;
    group: string;
    onGroupChange: (value: string) => void;
    groups: GroupOption[];
    status: string;
    onStatusChange: (value: string) => void;
    sort: string;
    onSortChange: (value: string) => void;
    perPage: number;
    onPerPageChange: (value: number) => void;
    hasActiveFilters: boolean;
    onReset: () => void;
    rangeText: string;
    searchInputRef?: RefObject<HTMLInputElement | null>;
}) {
    return (
        <div className="flex flex-col gap-3 rounded-[10px] border border-fc-border-soft bg-card p-3 shadow-fc">
            <CategorySearchInput
                value={search}
                onChange={onSearchChange}
                onClear={onClearSearch}
                placeholder={CATALOG_FILTER_PLACEHOLDERS.mobile}
                className="bg-fc-panel"
                inputRef={searchInputRef}
            />
            <div className="grid grid-cols-2 gap-2">
                <CategoryGroupSelect value={group} onChange={onGroupChange} groups={groups} />
                <CategoryStatusSelect value={status} onChange={onStatusChange} />
                <CategorySortSelect value={sort} onChange={onSortChange} />
                <CategoryPerPageSelect value={perPage} onChange={onPerPageChange} />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-fc-border-soft pt-2">
                <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                    {rangeText}
                </span>
                <button
                    type="button"
                    onClick={onReset}
                    disabled={!hasActiveFilters}
                    aria-label="Reset semua filter kategori"
                    className={filterButtonClass}
                >
                    Reset Filter
                </button>
            </div>
        </div>
    );
}
