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

import { SORT_OPTIONS } from './location-tokens';

const ALL = '__all__';

/** Input pencarian dengan label aksesibel dan tombol clear 44px. */
export function LocationSearchInput({
    value,
    onChange,
    onClear,
    placeholder,
    ariaLabel,
    className,
    inputRef,
}: {
    value: string;
    onChange: (value: string) => void;
    onClear: () => void;
    placeholder: string;
    ariaLabel?: string;
    className?: string;
    inputRef?: RefObject<HTMLInputElement | null>;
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
                aria-label={ariaLabel ?? placeholder}
                className="h-11! rounded-lg border-fc-border bg-fc-panel pr-11 pl-10 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
            />
            {value ? (
                <button
                    type="button"
                    onClick={onClear}
                    aria-label="Bersihkan pencarian"
                    title="Bersihkan pencarian"
                    className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:size-10"
                >
                    <X className="size-4" aria-hidden="true" />
                </button>
            ) : null}
        </div>
    );
}

/** Dropdown urutan daftar lokasi (dipertahankan dari halaman lama). */
export function LocationSortSelect({
    value,
    onChange,
    className,
}: {
    value: string;
    onChange: (value: string) => void;
    className?: string;
}) {
    return (
        <Select
            value={value || ALL}
            onValueChange={(next) => onChange(next === ALL ? '' : next)}
        >
            <SelectTrigger
                aria-label="Urutkan daftar lokasi"
                className={cn(
                    'h-11! w-full rounded-lg border-fc-border bg-fc-panel text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30 sm:w-[170px]',
                    className,
                )}
            >
                <SelectValue placeholder="Terbaru" />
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
    );
}
