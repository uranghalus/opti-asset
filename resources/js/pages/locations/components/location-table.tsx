import { Trash2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { compactHitArea } from '@/pages/items/components/item-tokens';

import {
    assetCountLabel,
    buildingLabel,
    departmentName,
    floorRoomLabel,
} from './location-tokens';
import type { LocationRecord } from './types';

const HEADER_CELL =
    'px-4 py-3 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted uppercase';

const actionPillClass = cn(
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
);

/** Badge status lokasi dengan teks eksplisit (bukan hanya warna). */
export function LocationStatusBadge({ active }: { active: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                active
                    ? 'bg-fc-teal-tint text-fc-teal-ink'
                    : 'bg-fc-track text-fc-ink-muted',
            )}
        >
            {active ? 'Aktif' : 'Nonaktif'}
        </span>
    );
}

/** Tabel daftar lokasi desktop (frame FigCraft `17398`). */
export function LocationTable({
    locations,
    canEdit,
    canDelete,
    onEdit,
    onDelete,
}: {
    locations: LocationRecord[];
    canEdit: boolean;
    canDelete: boolean;
    onEdit: (location: LocationRecord) => void;
    onDelete: (location: LocationRecord) => void;
}) {
    const hasActions = canEdit || canDelete;

    return (
        <div className="overflow-x-auto rounded-[10px] border border-fc-border bg-fc-panel shadow-fc">
            <table className="w-full min-w-[960px] border-collapse text-left">
                <caption className="sr-only">
                    Daftar lokasi dan ruangan beserta kode, gedung, lantai, unit kerja, jumlah aset, dan status
                </caption>
                <thead>
                    <tr className="h-[39px] border-b border-fc-border bg-card">
                        <th scope="col" className={cn(HEADER_CELL, 'w-[130px]')}>
                            Kode Lokasi
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Gedung / Cabang
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Lantai &amp; Ruangan
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[190px]')}>
                            Unit Kerja
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[120px]')}>
                            Jumlah Aset
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[96px]')}>
                            Status
                        </th>
                        {hasActions ? (
                            <th scope="col" className={cn(HEADER_CELL, 'w-[110px] text-center')}>
                                Aksi
                            </th>
                        ) : null}
                    </tr>
                </thead>
                <tbody>
                    {locations.map((location) => (
                        <tr
                            key={location.id}
                            className="h-[50px] border-t border-fc-border-soft transition-colors duration-150 first:border-t-0 hover:bg-card/60"
                        >
                            <td className="px-4 py-2">
                                {location.code ? (
                                    <span
                                        title={location.code}
                                        className="font-mono text-[12px] leading-[18px] font-semibold tracking-[0.1px] text-fc-ink tabular-nums"
                                    >
                                        {location.code}
                                    </span>
                                ) : (
                                    <span className="text-[12px] text-fc-ink-muted">—</span>
                                )}
                            </td>
                            <td className="max-w-[200px] px-4 py-2">
                                <span
                                    title={buildingLabel(location.building)}
                                    className="block truncate text-[12px] leading-[18px] font-medium text-fc-ink"
                                >
                                    {buildingLabel(location.building)}
                                </span>
                            </td>
                            <td className="max-w-[220px] px-4 py-2">
                                <span
                                    title={floorRoomLabel(location)}
                                    className="block truncate text-[12px] leading-[18px] font-semibold text-fc-ink"
                                >
                                    {floorRoomLabel(location)}
                                </span>
                            </td>
                            <td className="max-w-[190px] px-4 py-2">
                                <span
                                    title={departmentName(location.department)}
                                    className="block truncate text-[12px] leading-[18px] font-medium text-fc-ink"
                                >
                                    {departmentName(location.department)}
                                </span>
                            </td>
                            <td className="px-4 py-2 text-[12px] leading-[18px] font-medium text-fc-ink tabular-nums">
                                {assetCountLabel(location.assets_count ?? 0)}
                            </td>
                            <td className="px-4 py-2">
                                <LocationStatusBadge active={location.is_active} />
                            </td>
                            {hasActions ? (
                                <td className="px-4 py-2">
                                    <div className="flex items-center justify-center gap-1.5">
                                        {canEdit ? (
                                            <button
                                                type="button"
                                                onClick={() => onEdit(location)}
                                                aria-label={`Ubah ${location.name}`}
                                                className={cn(
                                                    actionPillClass,
                                                    'bg-fc-sky-tint text-fc-sky-deep hover:bg-fc-sky/20',
                                                )}
                                            >
                                                Ubah
                                            </button>
                                        ) : null}
                                        {canDelete ? (
                                            <button
                                                type="button"
                                                onClick={() => onDelete(location)}
                                                aria-label={`Hapus ${location.name}`}
                                                title="Hapus lokasi"
                                                className="relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-fc-red-deep transition-colors duration-150 outline-none after:absolute after:-inset-2.5 after:content-[''] hover:bg-fc-red-tint focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                            >
                                                <Trash2 className="size-[15px]" aria-hidden="true" />
                                            </button>
                                        ) : null}
                                    </div>
                                </td>
                            ) : null}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** Kartu daftar lokasi mobile (frame FigCraft `18065`) dengan aksi edit/hapus. */
export function LocationMobileCards({
    locations,
    canEdit,
    canDelete,
    onEdit,
    onDelete,
}: {
    locations: LocationRecord[];
    canEdit: boolean;
    canDelete: boolean;
    onEdit: (location: LocationRecord) => void;
    onDelete: (location: LocationRecord) => void;
}) {
    return (
        <div role="list" aria-label="Daftar lokasi" className="flex flex-col gap-2">
            {locations.map((location) => (
                <article
                    key={location.id}
                    role="listitem"
                    className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                {[
                                    location.code,
                                    buildingLabel(location.building),
                                ]
                                    .filter((part) => part && part !== '—')
                                    .join(' · ') || 'Tanpa kode'}
                            </p>
                            <h3
                                title={floorRoomLabel(location)}
                                className="mt-1 truncate font-jakarta text-[13px] leading-[18px] font-semibold tracking-[-0.1px] text-fc-ink"
                            >
                                {floorRoomLabel(location)}
                            </h3>
                        </div>
                        <LocationStatusBadge active={location.is_active} />
                    </div>
                    <p className="truncate text-[12px] leading-[14px] font-medium tracking-[0.1px] text-fc-ink-muted">
                        {departmentName(location.department)} ·{' '}
                        {assetCountLabel(location.assets_count ?? 0)}
                    </p>
                    {canEdit || canDelete ? (
                        <div className="flex items-center gap-2 border-t border-fc-border-soft pt-2">
                            {canEdit ? (
                                <button
                                    type="button"
                                    onClick={() => onEdit(location)}
                                    aria-label={`Ubah ${location.name}`}
                                    className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg bg-fc-primary-tint px-3 text-[12px] leading-4 font-semibold text-fc-indigo-ink transition-colors duration-150 outline-none hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                >
                                    Ubah
                                </button>
                            ) : null}
                            {canDelete ? (
                                <button
                                    type="button"
                                    onClick={() => onDelete(location)}
                                    aria-label={`Hapus ${location.name}`}
                                    className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-fc-red-tint px-3 text-[12px] leading-4 font-semibold text-fc-red-deep transition-colors duration-150 outline-none hover:bg-fc-red/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                                >
                                    <Trash2 className="size-3.5" aria-hidden="true" />
                                    Hapus
                                </button>
                            ) : null}
                        </div>
                    ) : null}
                </article>
            ))}
        </div>
    );
}
