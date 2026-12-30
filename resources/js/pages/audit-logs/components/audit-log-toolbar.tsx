import { LockKeyhole, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

import { ACTION_FILTER_OPTIONS, moduleLabel } from './audit-log-tokens';

const ALL = '__all__';

const selectTriggerClass =
    'h-11! w-full rounded-[13px] border-fc-border bg-card text-[13px] text-fc-ink focus-visible:border-fc-primary focus-visible:ring-fc-primary/30';

type Props = {
    search: string;
    actionFilter: string;
    typeFilter: string;
    types: string[];
    hasActiveFilters: boolean;
    isProcessing?: boolean;
    onSearchChange: (value: string) => void;
    onSearchClear: () => void;
    onActionChange: (value: string) => void;
    onTypeChange: (value: string) => void;
    onReset: () => void;
};

/**
 * Toolbar Audit Trail (frame FigCraft desktop `25482`): panel `fc-panel`
 * berisi pencarian, filter aksi, filter modul (fitur lama dipertahankan),
 * serta catatan immutable di sisi kanan.
 */
export function AuditLogToolbar({
    search,
    actionFilter,
    typeFilter,
    types,
    hasActiveFilters,
    isProcessing = false,
    onSearchChange,
    onSearchClear,
    onActionChange,
    onTypeChange,
    onReset,
}: Props) {
    return (
        <section
            aria-label="Pencarian dan filter audit trail"
            className="rounded-[10px] border border-fc-border bg-fc-panel p-3 shadow-fc md:p-4"
        >
            <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center md:gap-3">
                <div className="relative min-w-0 flex-1 md:basis-[240px]">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-fc-ink-muted"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <Input
                        type="text"
                        value={search}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Cari pengguna, kode aset, atau modul..."
                        aria-label="Cari pengguna, peran, kode aset, atau modul"
                        className="h-11! rounded-[13px] border-fc-border bg-card pr-11 pl-10 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                    />
                    {search ? (
                        <button
                            type="button"
                            onClick={onSearchClear}
                            aria-label="Bersihkan pencarian"
                            title="Bersihkan pencarian"
                            className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:gap-3">
                    <Select
                        value={actionFilter || ALL}
                        onValueChange={(value) =>
                            onActionChange(value === ALL ? '' : value)
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter aksi audit trail"
                            className={cn(selectTriggerClass, 'md:w-[166px]')}
                        >
                            <SelectValue placeholder="Semua Aksi" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>Semua Aksi</SelectItem>
                            {ACTION_FILTER_OPTIONS.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {types.length > 0 ? (
                        <Select
                            value={typeFilter || ALL}
                            onValueChange={(value) =>
                                onTypeChange(value === ALL ? '' : value)
                            }
                        >
                            <SelectTrigger
                                aria-label="Filter modul atau objek audit trail"
                                className={cn(
                                    selectTriggerClass,
                                    'md:w-[178px]',
                                )}
                            >
                                <SelectValue placeholder="Semua Modul" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL}>Semua Modul</SelectItem>
                                {types.map((type) => (
                                    <SelectItem key={type} value={type}>
                                        {moduleLabel(type)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    ) : null}
                </div>

                {hasActiveFilters ? (
                    <button
                        type="button"
                        onClick={onReset}
                        disabled={isProcessing}
                        className="inline-flex h-11 min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-[13px] border border-fc-border bg-card px-3 text-[13px] leading-[18px] font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50 md:self-auto"
                    >
                        <X className="size-4" aria-hidden="true" />
                        Reset
                    </button>
                ) : null}

                <p className="hidden items-center gap-1.5 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted lg:ml-auto lg:flex">
                    <LockKeyhole
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    Log bersifat immutable (tidak dapat diubah)
                </p>
            </div>
        </section>
    );
}
