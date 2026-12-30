import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Toggle } from '@/components/ui/toggle';
import { cn } from '@/lib/utils';

export type FilterOption = { value: string; label: string };

export type PresetTone = 'indigo' | 'red' | 'amber' | 'teal';

const ALL_OPTION_VALUE = '__all__';

/**
 * Filter select untuk halaman Data Aset. Memakai Popover + Command (pola
 * combobox shadcn) agar daftar panjang dapat dicari dan tetap dapat dipakai
 * dengan keyboard.
 */
export function AssetFilterSelect({
    id,
    value,
    onChange,
    options,
    placeholder,
    disabled = false,
    searchable,
    searchPlaceholder,
    emptyText = 'Tidak ada pilihan yang cocok.',
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    options: FilterOption[];
    placeholder: string;
    disabled?: boolean;
    searchable?: boolean;
    searchPlaceholder?: string;
    emptyText?: string;
}) {
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.value === value);
    const showSearch = searchable ?? options.length > 6;

    const selectValue = (nextValue: string) => {
        onChange(nextValue);
        setOpen(false);
    };

    return (
        <Popover
            open={open}
            onOpenChange={(nextOpen) => {
                if (!disabled) {
                    setOpen(nextOpen);
                }
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    disabled={disabled}
                    className={cn(
                        'h-11 min-h-11 w-full justify-between gap-2 rounded-[13px] border-fc-border bg-card px-3 text-left text-[13px] font-normal text-fc-ink shadow-none transition-colors duration-150 hover:bg-fc-track/50 focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/30 disabled:cursor-not-allowed disabled:opacity-60 data-[state=open]:border-fc-primary data-[state=open]:ring-2 data-[state=open]:ring-fc-primary/20',
                    )}
                >
                    <span
                        className={cn(
                            'truncate',
                            !selected && 'text-fc-ink-muted',
                        )}
                    >
                        {selected?.label ?? placeholder}
                    </span>
                    <ChevronDown
                        className={cn(
                            'size-4 shrink-0 text-fc-ink-muted transition-transform duration-150',
                            open && 'rotate-180',
                        )}
                        aria-hidden="true"
                    />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                side="bottom"
                sideOffset={4}
                className="z-[130] w-[var(--radix-popover-trigger-width)] min-w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-lg border-fc-border bg-popover p-0 text-fc-ink shadow-overlay"
            >
                <Command>
                    {showSearch && (
                        <CommandInput
                            placeholder={
                                searchPlaceholder ??
                                `Cari ${placeholder.toLowerCase()}...`
                            }
                            className="text-[13px] placeholder:text-fc-ink-muted"
                        />
                    )}
                    <CommandList className="max-h-64">
                        <CommandEmpty className="text-[13px] text-fc-ink-muted">
                            {emptyText}
                        </CommandEmpty>
                        <CommandGroup>
                            <CommandItem
                                value={`${ALL_OPTION_VALUE} ${placeholder}`}
                                onSelect={() => selectValue('')}
                                className="cursor-pointer py-2 text-[13px] data-[selected=true]:bg-fc-track data-[selected=true]:text-fc-ink"
                            >
                                <span className="truncate">{placeholder}</span>
                                <Check
                                    className={cn(
                                        'ml-auto size-4 text-fc-primary',
                                        value === ''
                                            ? 'opacity-100'
                                            : 'opacity-0',
                                    )}
                                    aria-hidden="true"
                                />
                            </CommandItem>
                            {options.map((option) => {
                                const isSelected = value === option.value;

                                return (
                                    <CommandItem
                                        key={option.value}
                                        value={`${option.value} ${option.label}`}
                                        onSelect={() =>
                                            selectValue(option.value)
                                        }
                                        className="cursor-pointer py-2 text-[13px] data-[selected=true]:bg-fc-track data-[selected=true]:text-fc-ink"
                                    >
                                        <span className="truncate">
                                            {option.label}
                                        </span>
                                        <Check
                                            className={cn(
                                                'ml-auto size-4 text-fc-primary',
                                                isSelected
                                                    ? 'opacity-100'
                                                    : 'opacity-0',
                                            )}
                                            aria-hidden="true"
                                        />
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

const PRESET_ACTIVE_STYLES: Record<PresetTone, string> = {
    indigo: 'data-[state=on]:border-transparent data-[state=on]:bg-fc-primary data-[state=on]:text-white',
    red: 'data-[state=on]:border-fc-red/20 data-[state=on]:bg-fc-red-tint data-[state=on]:text-fc-red-deep',
    amber: 'data-[state=on]:border-fc-amber/20 data-[state=on]:bg-fc-amber-tint data-[state=on]:text-fc-amber-deep',
    teal: 'data-[state=on]:border-fc-teal/20 data-[state=on]:bg-fc-teal-tint data-[state=on]:text-fc-teal-ink',
};

/** Chip preset cepat berbasis Toggle shadcn dengan target klik 32px. */
export function AssetPresetToggle({
    active,
    onClick,
    tone,
    label,
}: {
    active: boolean;
    onClick: () => void;
    tone: PresetTone;
    label: string;
}) {
    return (
        <Toggle
            type="button"
            pressed={active}
            onPressedChange={onClick}
            variant="outline"
            size="sm"
            className={cn(
                'h-8 min-h-8 shrink-0 gap-1.5 rounded-full border border-fc-border bg-card px-3 text-[12px] font-medium whitespace-nowrap text-fc-ink-muted shadow-none transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink focus-visible:border-fc-primary focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                PRESET_ACTIVE_STYLES[tone],
            )}
        >
            {active && <Check className="size-3.5" aria-hidden="true" />}
            {label}
        </Toggle>
    );
}
