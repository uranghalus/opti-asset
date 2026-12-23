import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

import {
    ItemClassificationChip,
    ItemGroupTile,
    ItemStatusPill,
} from './item-badges';
import { selectCheckboxClass } from './item-table';
import {
    brandModelMeta,
    compactHitArea,
    itemTone,
    numId,
    usefulLifeLabel,
} from './item-tokens';
import type { ItemTone } from './item-tokens';
import type { ItemRecord } from './types';

const actionPillClass = cn(
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
);

/** Daftar kartu master item mobile (frame FigCraft `27823`). */
export function ItemMobileCards({
    items,
    groupTones,
    selected,
    onToggleSelect,
    onEdit,
    onDelete,
    canEdit,
    canDelete,
}: {
    items: ItemRecord[];
    groupTones: Map<string, ItemTone>;
    selected: Set<string>;
    onToggleSelect: (id: string) => void;
    onEdit: (item: ItemRecord) => void;
    onDelete: (item: ItemRecord) => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    return (
        <div
            role="list"
            aria-label="Daftar master item"
            className="flex flex-col gap-2"
        >
            {items.map((item) => {
                const tone = itemTone(item, groupTones);
                const meta = brandModelMeta(item);
                const age = usefulLifeLabel(item.useful_life_years);
                const isSelected = selected.has(item.id);

                return (
                    <article
                        key={item.id}
                        role="listitem"
                        data-state={isSelected ? 'selected' : undefined}
                        className={cn(
                            'flex flex-col gap-2 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc transition-colors duration-150 data-[state=selected]:border-fc-primary/50',
                        )}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-1 items-start gap-2">
                                <label className="-ml-1 flex size-11 shrink-0 cursor-pointer items-center justify-center">
                                    <Checkbox
                                        aria-label={`Pilih ${item.name}`}
                                        checked={isSelected}
                                        onCheckedChange={() =>
                                            onToggleSelect(item.id)
                                        }
                                        className={selectCheckboxClass}
                                    />
                                </label>

                                <ItemGroupTile
                                    tone={tone}
                                    size="lg"
                                    className="mt-0.5"
                                />

                                <div className="flex min-w-0 flex-1 flex-col gap-1">
                                    <div className="flex flex-wrap items-center gap-1">
                                        <span className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink tabular-nums">
                                            <span className="font-mono">
                                                {item.code}
                                            </span>
                                            {age ? (
                                                <span> · {age}</span>
                                            ) : (
                                                <span className="text-fc-ink-muted">
                                                    {' '}
                                                    · Belum diisi
                                                </span>
                                            )}
                                        </span>
                                        <ItemStatusPill isUsed={item.is_used} />
                                    </div>
                                    <h3
                                        title={item.name}
                                        className="line-clamp-2 text-[13px] leading-[18px] font-semibold text-fc-ink"
                                    >
                                        {item.name}
                                    </h3>
                                    <p
                                        title={
                                            meta ??
                                            'Merek dan model belum diisi'
                                        }
                                        className={cn(
                                            'truncate text-[12px] leading-4 font-medium tracking-[0.1px]',
                                            meta
                                                ? 'text-fc-ink-muted'
                                                : 'text-fc-ink-muted/75',
                                        )}
                                    >
                                        {meta ?? 'Merek belum diisi'}
                                    </p>
                                </div>
                            </div>

                            <span
                                title={`${numId(item.active_units_count)} unit aktif terhubung`}
                                className="inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-teal-tint px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-teal-ink tabular-nums"
                            >
                                {numId(item.population_count)} Unit
                            </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-fc-border-soft pt-2">
                            <div className="min-w-0 flex-1">
                                <ItemClassificationChip
                                    item={item}
                                    tone={tone}
                                />
                            </div>

                            {canEdit || canDelete ? (
                                <div className="flex shrink-0 items-center gap-1.5">
                                    {canEdit ? (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(item)}
                                            aria-label={`Ubah ${item.name}`}
                                            className={cn(
                                                actionPillClass,
                                                'bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary/20',
                                            )}
                                        >
                                            Ubah
                                        </button>
                                    ) : null}
                                    {canDelete ? (
                                        <button
                                            type="button"
                                            onClick={() => onDelete(item)}
                                            aria-label={`Hapus ${item.name}`}
                                            className={cn(
                                                actionPillClass,
                                                'bg-fc-red-tint text-fc-red-deep hover:bg-fc-red/25',
                                            )}
                                        >
                                            Hapus
                                        </button>
                                    ) : null}
                                </div>
                            ) : null}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
