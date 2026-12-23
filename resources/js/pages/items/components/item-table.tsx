import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

import {
    ItemClassificationChip,
    ItemGroupTile,
    ItemStatusPill,
} from './item-badges';
import {
    brandModelLabel,
    compactHitArea,
    itemTone,
    numId,
    usefulLifeLabel,
} from './item-tokens';
import type { ItemTone } from './item-tokens';
import type { ItemRecord } from './types';

export const selectCheckboxClass =
    "relative size-4 shrink-0 rounded-[4px] after:absolute after:-inset-3.5 after:content-['']";

const actionPillClass = cn(
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
);

const HEADER_CELL =
    'px-3 py-2 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted';

/** Tabel katalog master item desktop (frame FigCraft `27072`). */
export function ItemTable({
    items,
    groupTones,
    selected,
    allSelected,
    onToggleSelect,
    onToggleSelectAll,
    onEdit,
    onDelete,
    canEdit,
    canDelete,
}: {
    items: ItemRecord[];
    groupTones: Map<string, ItemTone>;
    selected: Set<string>;
    allSelected: boolean;
    onToggleSelect: (id: string) => void;
    onToggleSelectAll: () => void;
    onEdit: (item: ItemRecord) => void;
    onDelete: (item: ItemRecord) => void;
    canEdit: boolean;
    canDelete: boolean;
}) {
    return (
        <div className="overflow-x-auto rounded-lg border border-fc-border-soft bg-card shadow-fc">
            <table className="w-full min-w-[900px] border-collapse text-left">
                <caption className="sr-only">
                    Daftar master item aset beserta klasifikasi, umur ekonomis,
                    populasi, dan status penggunaan
                </caption>
                <thead>
                    <tr className="h-[39px] bg-fc-panel">
                        <th
                            scope="col"
                            className="w-[44px] py-2 pr-0 pl-4"
                        >
                            <label className="flex size-11 cursor-pointer items-center justify-center">
                                <Checkbox
                                    aria-label="Pilih semua item di halaman ini"
                                    checked={allSelected}
                                    onCheckedChange={onToggleSelectAll}
                                    disabled={items.length === 0}
                                    className={selectCheckboxClass}
                                />
                            </label>
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[104px]')}>
                            Kode
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Nama Item &amp; Merek
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[172px]')}
                        >
                            Klasifikasi
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[88px]')}>
                            Umur
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[92px]')}
                        >
                            Populasi
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[128px]')}
                        >
                            Status
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[128px]')}
                        >
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item) => {
                        const tone = itemTone(item, groupTones);
                        const meta =
                            brandModelLabel(item) ?? 'Merek belum diisi';
                        const age = usefulLifeLabel(item.useful_life_years);
                        const hasBrandModel = meta !== 'Merek belum diisi';

                        return (
                            <tr
                                key={item.id}
                                data-state={
                                    selected.has(item.id)
                                        ? 'selected'
                                        : undefined
                                }
                                className="h-[57px] border-t border-fc-border-soft transition-colors duration-150 hover:bg-fc-panel data-[state=selected]:bg-fc-panel"
                            >
                                <td className="py-1 pr-0 pl-4">
                                    <label className="flex size-11 cursor-pointer items-center justify-center">
                                        <Checkbox
                                            aria-label={`Pilih ${item.name}`}
                                            checked={selected.has(item.id)}
                                            onCheckedChange={() =>
                                                onToggleSelect(item.id)
                                            }
                                            className={selectCheckboxClass}
                                        />
                                    </label>
                                </td>
                                <td className="px-3 py-2">
                                    <span
                                        title={item.code}
                                        className="inline-flex h-[22px] max-w-full items-center truncate rounded-md bg-fc-primary-tint px-2 font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink tabular-nums"
                                    >
                                        {item.code}
                                    </span>
                                </td>
                                <td className="px-3 py-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <ItemGroupTile tone={tone} />
                                        <div className="min-w-0">
                                            <p
                                                title={item.name}
                                                className="truncate text-[13px] leading-[18px] font-semibold text-fc-ink"
                                            >
                                                {item.name}
                                            </p>
                                            <p
                                                title={meta}
                                                className={cn(
                                                    'truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                                    hasBrandModel
                                                        ? 'text-fc-ink-muted'
                                                        : 'text-fc-ink-muted/75',
                                                )}
                                            >
                                                {meta}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-3 py-2">
                                    <ItemClassificationChip
                                        item={item}
                                        tone={tone}
                                        className="max-w-full"
                                    />
                                </td>
                                <td className="px-3 py-2">
                                    {age ? (
                                        <span className="text-[12px] leading-4 font-medium tracking-[0.1px] whitespace-nowrap text-fc-ink tabular-nums">
                                            {age}
                                        </span>
                                    ) : (
                                        <span className="text-[12px] leading-4 font-medium tracking-[0.1px] whitespace-nowrap text-fc-ink-muted">
                                            Belum diisi
                                        </span>
                                    )}
                                </td>
                                <td className="px-3 py-2">
                                    <span
                                        title={`${numId(item.active_units_count)} unit aktif terhubung`}
                                        className="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-fc-ink tabular-nums"
                                    >
                                        {numId(item.population_count)} Unit
                                    </span>
                                </td>
                                <td className="px-3 py-2">
                                    <ItemStatusPill isUsed={item.is_used} />
                                </td>
                                <td className="px-3 py-2">
                                    {canEdit || canDelete ? (
                                        <div className="flex items-center gap-1.5">
                                            {canEdit ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onEdit(item)
                                                    }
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
                                                    onClick={() =>
                                                        onDelete(item)
                                                    }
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
                                    ) : (
                                        <span
                                            aria-label="Tidak ada aksi tersedia"
                                            className="text-[12px] leading-4 text-fc-ink-muted"
                                        >
                                            —
                                        </span>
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
