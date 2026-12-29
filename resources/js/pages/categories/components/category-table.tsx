import { Pencil, Trash2 } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { ItemGroupTile } from '@/pages/items/components/item-badges';
import { selectCheckboxClass } from '@/pages/items/components/item-table';
import { compactHitArea } from '@/pages/items/components/item-tokens';
import type { ItemTone } from '@/pages/items/components/item-tokens';

import { CategoryLevelBadge, CategoryPathChip, CategoryUsageLink } from './category-badges';
import { formatDateId } from './category-tokens';
import type { CategoryRecord } from './types';

type GroupTones = Map<string, ItemTone>;

const actionPillClass = cn(
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
);

const HEADER_CELL =
    'px-3 py-2 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted';

function categoryTone(category: CategoryRecord, groupTones: GroupTones): ItemTone {
    const groupId = category.chain.find((node) => node.level === 'GROUP')?.id;

    return groupId ? (groupTones.get(groupId) ?? 'neutral') : 'neutral';
}

/** Tabel katalog master kategori desktop (frame FigCraft `28080`). */
export function CategoryTable({
    categories,
    groupTones,
    selected,
    allSelected,
    itemsUrlFor,
    onToggleSelect,
    onToggleSelectAll,
    onEdit,
    onDelete,
    canEdit,
    canDelete,
}: {
    categories: CategoryRecord[];
    groupTones: GroupTones;
    selected: Set<string>;
    allSelected: boolean;
    itemsUrlFor: (category: CategoryRecord) => string;
    onToggleSelect: (id: string) => void;
    onToggleSelectAll: () => void;
    onEdit: (category: CategoryRecord) => void;
    onDelete: (category: CategoryRecord) => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    return (
        <div className="overflow-x-auto rounded-lg border border-fc-border-soft bg-card shadow-fc">
            <table className="w-full min-w-[960px] border-collapse text-left">
                <caption className="sr-only">
                    Daftar master kategori aset beserta kode, jalur klasifikasi, level, dan jumlah item pemakai
                </caption>
                <thead>
                    <tr className="h-[39px] bg-fc-panel">
                        <th scope="col" className="w-[44px] py-2 pr-0 pl-4">
                            <label className="flex size-11 cursor-pointer items-center justify-center">
                                <Checkbox
                                    aria-label="Pilih semua kategori halaman ini"
                                    checked={allSelected}
                                    onCheckedChange={onToggleSelectAll}
                                    disabled={categories.length === 0}
                                    className={selectCheckboxClass}
                                />
                            </label>
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[104px]')}>
                            Kode
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Kategori
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[220px]')}>
                            Jalur Klasifikasi
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[120px]')}>
                            Level
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[84px]')}>
                            Item
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[112px]')}>
                            Dibuat
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[128px]')}>
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {categories.map((category) => {
                        const tone = categoryTone(category, groupTones);

                        return (
                            <tr
                                key={category.id}
                                data-state={selected.has(category.id) ? 'selected' : undefined}
                                className="h-[57px] border-t border-fc-border-soft transition-colors duration-150 hover:bg-fc-panel data-[state=selected]:bg-fc-panel"
                            >
                                <td className="py-1 pr-0 pl-4">
                                    <label className="flex size-11 cursor-pointer items-center justify-center">
                                        <Checkbox
                                            aria-label={`Pilih ${category.name}`}
                                            checked={selected.has(category.id)}
                                            onCheckedChange={() => onToggleSelect(category.id)}
                                            className={selectCheckboxClass}
                                        />
                                    </label>
                                </td>
                                <td className="px-3 py-2">
                                    {category.code ? (
                                        <span
                                            title={category.code}
                                            className="inline-flex h-[22px] max-w-full items-center truncate rounded-md bg-fc-primary-tint px-2 font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink tabular-nums"
                                        >
                                            {category.code}
                                        </span>
                                    ) : (
                                        <span className="text-[12px] leading-4 text-fc-ink-muted">—</span>
                                    )}
                                </td>
                                <td className="px-3 py-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <ItemGroupTile tone={tone} />
                                        <span
                                            title={category.name}
                                            className="min-w-0 truncate font-jakarta text-[13px] leading-[18px] font-semibold tracking-[-0.1px] text-fc-ink"
                                        >
                                            {category.name}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-3 py-2">
                                    <CategoryPathChip category={category} tone={tone} className="max-w-full" />
                                </td>
                                <td className="px-3 py-2">
                                    <CategoryLevelBadge level={category.classification_type} />
                                </td>
                                <td className="px-3 py-2">
                                    <CategoryUsageLink category={category} itemsUrl={itemsUrlFor(category)} />
                                </td>
                                <td className="px-3 py-2">
                                    <span className="text-[12px] leading-4 font-medium tracking-[0.1px] whitespace-nowrap text-fc-ink-muted tabular-nums">
                                        {formatDateId(category.created_at)}
                                    </span>
                                </td>
                                <td className="px-3 py-2">
                                    {canEdit || canDelete ? (
                                        <div className="flex items-center gap-1.5">
                                            {canEdit ? (
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(category)}
                                                    aria-label={`Ubah ${category.name}`}
                                                    className={cn(
                                                        actionPillClass,
                                                        'bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary/20',
                                                    )}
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
                                                    className={cn(
                                                        actionPillClass,
                                                        'bg-fc-red-tint text-fc-red-deep hover:bg-fc-red/20',
                                                    )}
                                                >
                                                    <Trash2 className="mr-1 size-3" aria-hidden="true" />
                                                    Hapus
                                                </button>
                                            ) : null}
                                        </div>
                                    ) : (
                                        <span className="text-[12px] leading-4 text-fc-ink-muted">—</span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
