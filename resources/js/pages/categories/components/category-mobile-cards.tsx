import { Pencil, Trash2 } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { ItemGroupTile } from '@/pages/items/components/item-badges';
import { selectCheckboxClass } from '@/pages/items/components/item-table';
import { compactHitArea } from '@/pages/items/components/item-tokens';
import type { ItemTone } from '@/pages/items/components/item-tokens';

import { CategoryLevelBadge, CategoryUsageLink, classificationPath } from './category-badges';
import type { CategoryRecord } from './types';

const cardActionClass = cn(
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
    compactHitArea,
);

/** Kartu master kategori mobile (frame FigCraft `28590`). */
export function CategoryMobileCards({
    categories,
    groupTones,
    selected,
    itemsUrlFor,
    onToggleSelect,
    onEdit,
    onDelete,
    canEdit,
    canDelete,
}: {
    categories: CategoryRecord[];
    groupTones: Map<string, ItemTone>;
    selected: Set<string>;
    itemsUrlFor: (category: CategoryRecord) => string;
    onToggleSelect: (id: string) => void;
    onEdit: (category: CategoryRecord) => void;
    onDelete: (category: CategoryRecord) => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    return (
        <div role="list" aria-label="Daftar master kategori" className="flex flex-col gap-2">
            {categories.map((category) => {
                const groupId = category.chain.find((node) => node.level === 'GROUP')?.id;
                const tone = groupId ? (groupTones.get(groupId) ?? 'neutral') : 'neutral';
                const isSelected = selected.has(category.id);

                return (
                    <article
                        key={category.id}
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
                                        aria-label={`Pilih ${category.name}`}
                                        checked={isSelected}
                                        onCheckedChange={() => onToggleSelect(category.id)}
                                        className={selectCheckboxClass}
                                    />
                                </label>
                                <ItemGroupTile tone={tone} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {category.code ? (
                                            <span
                                                title={category.code}
                                                className="inline-flex h-[22px] max-w-full items-center truncate rounded-md bg-fc-primary-tint px-2 font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink tabular-nums"
                                            >
                                                {category.code}
                                            </span>
                                        ) : null}
                                        <CategoryLevelBadge level={category.classification_type} />
                                    </div>
                                    <h3
                                        title={category.name}
                                        className="mt-1 line-clamp-2 text-[13px] leading-[18px] font-semibold text-fc-ink"
                                    >
                                        {category.name}
                                    </h3>
                                    <p
                                        title={classificationPath(category.chain)}
                                        className="mt-0.5 truncate text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted"
                                    >
                                        {classificationPath(category.chain)}
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="flex items-center gap-1.5 text-[12px] leading-4 font-medium tracking-[0.1px] text-fc-ink-muted">
                                Dipakai item:
                                <CategoryUsageLink category={category} itemsUrl={itemsUrlFor(category)} />
                            </span>
                            {canEdit || canDelete ? (
                                <div className="flex shrink-0 items-center gap-1.5">
                                    {canEdit ? (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(category)}
                                            aria-label={`Ubah ${category.name}`}
                                            className={cn(cardActionClass, 'bg-fc-primary-tint text-fc-indigo-ink')}
                                        >
                                            <Pencil className="mr-1 size-3" aria-hidden="true" />
                                            Ubah
                                        </button>
                                    ) : null}
                                    {canDelete ? (
                                        <button
                                            type="button"
                                            onClick={() => onDelete(category)}
                                            aria-label={`Hapus ${category.name}`}
                                            className={cn(cardActionClass, 'bg-fc-red-tint text-fc-red-deep')}
                                        >
                                            <Trash2 className="mr-1 size-3" aria-hidden="true" />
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
