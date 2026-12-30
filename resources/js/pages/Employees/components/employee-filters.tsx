import { Search, X } from 'lucide-react';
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
import { compactHitArea } from '@/pages/items/components/item-tokens';

import { ACCOUNT_CHIPS, ALL } from './employee-tokens';
import type { AccountRelation } from './employee-tokens';
import type { DivisionOption, RoleOption } from './types';

const selectTriggerClass =
    'h-11! w-full rounded-lg border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 lg:h-10!';

/** Quick filter chips relasi akun (frame FigCraft `30587` / `30357`). */
export function EmployeeAccountChips({
    value,
    onChange,
    compact = false,
}: {
    value: AccountRelation;
    onChange: (value: AccountRelation) => void;
    compact?: boolean;
}) {
    const pillClass = cn(
        'inline-flex h-7 shrink-0 cursor-pointer items-center rounded-full border px-3 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-6',
        compactHitArea,
    );

    return (
        <div
            role="group"
            aria-label="Filter cepat relasi akun"
            className="flex flex-wrap items-center gap-1.5"
        >
            {ACCOUNT_CHIPS.map((chip) => (
                <button
                    key={chip.value || 'all'}
                    type="button"
                    aria-pressed={value === chip.value}
                    onClick={() => onChange(chip.value)}
                    className={cn(
                        pillClass,
                        value === chip.value
                            ? 'border-fc-primary bg-fc-primary text-white dark:text-fc-canvas'
                            : 'border-fc-border bg-card text-fc-ink hover:bg-fc-track',
                    )}
                >
                    {compact ? (chip.mobileLabel ?? chip.label) : chip.label}
                </button>
            ))}
        </div>
    );
}

export function EmployeeSearchInput({
    value,
    onChange,
    onClear,
    placeholder,
    inputRef,
    className,
}: {
    value: string;
    onChange: (value: string) => void;
    onClear: () => void;
    placeholder: string;
    inputRef?: RefObject<HTMLInputElement | null>;
    className?: string;
}) {
    return (
        <div className={cn('relative min-w-0 flex-1', className)}>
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
                className="h-11! rounded-lg border-fc-border bg-fc-panel pr-11 pl-10 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 lg:h-10! lg:bg-card"
            />
            {value ? (
                <button
                    type="button"
                    onClick={onClear}
                    aria-label="Bersihkan pencarian"
                    title="Bersihkan pencarian"
                    className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:size-9"
                >
                    <X className="size-4" aria-hidden="true" />
                </button>
            ) : null}
        </div>
    );
}

export function EmployeeDivisionSelect({
    value,
    onChange,
    divisions,
}: {
    value: string;
    onChange: (value: string) => void;
    divisions: DivisionOption[];
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Filter divisi"
                className={cn(selectTriggerClass, 'lg:w-[158px]')}
            >
                <SelectValue placeholder="Semua Divisi" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>Semua Divisi</SelectItem>
                {divisions.map((division) => (
                    <SelectItem
                        key={division.id_division}
                        value={division.id_division}
                    >
                        {division.nama_division ??
                            division.kode_division ??
                            '—'}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

export function EmployeeRoleSelect({
    value,
    onChange,
    roles,
}: {
    value: string;
    onChange: (value: string) => void;
    roles: RoleOption[];
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Filter peran RBAC"
                className={cn(selectTriggerClass, 'lg:w-[148px]')}
            >
                <SelectValue placeholder="Semua Peran" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>Semua Peran</SelectItem>
                {roles.map((role) => (
                    <SelectItem key={role.id} value={role.name}>
                        {role.name}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
