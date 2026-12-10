import { Link } from '@inertiajs/react';
import { QrCode } from 'lucide-react';

import { cn } from '@/lib/utils';
import { show } from '@/routes/tenant/assets';
import {
    ASSET_TYPE_LABELS,
    ASSET_TYPE_TONES,
    CONDITION_LABELS,
    CONDITION_TONES,
    STATUS_LABELS,
    STATUS_TONES,
    chip,
    summaryTones,
} from './figma-tokens';
import type { Asset } from './types';

type AssetCardProps = {
    asset: Asset;
    tenantCode: string;
    selected: boolean;
    onToggleSelect: (id: string) => void;
};

function StatusBadge({ status }: { status: string }) {
    const tone = summaryTones[STATUS_TONES[status] ?? 'neutral'];
    const label = STATUS_LABELS[status] ?? status;

    return <span className={cn(chip, tone.card, tone.label)}>{label}</span>;
}

function ConditionBadge({ condition }: { condition: string | null }) {
    if (!condition) {
        return (
            <span
                className={cn(
                    chip,
                    summaryTones.neutral.card,
                    summaryTones.neutral.label,
                )}
            >
                Tidak dicatat
            </span>
        );
    }

    const tone = summaryTones[CONDITION_TONES[condition] ?? 'neutral'];
    const label = CONDITION_LABELS[condition] ?? condition;

    return <span className={cn(chip, tone.card, tone.label)}>{label}</span>;
}

function TypeBadge({ assetType }: { assetType: string | null }) {
    const key = assetType ?? '';
    const tone = summaryTones[ASSET_TYPE_TONES[key] ?? 'neutral'];
    const label = ASSET_TYPE_LABELS[key] ?? 'Tidak ditentukan';

    return <span className={cn(chip, tone.card, tone.label)}>{label}</span>;
}

/** Kode aset + tombol pilih — dipakai bersama kartu bento dan baris lebar. */
function SelectableCode({
    asset,
    selected,
    onToggleSelect,
    compact = false,
}: {
    asset: Asset;
    selected: boolean;
    onToggleSelect: (id: string) => void;
    compact?: boolean;
}) {
    const codeLabel = asset.kode_asset ?? 'Tanpa kode';

    return (
        <div className="flex min-w-0 items-center gap-2">
            <button
                type="button"
                role="checkbox"
                aria-checked={selected}
                aria-label={`Pilih ${codeLabel}`}
                onClick={() => onToggleSelect(asset.id)}
                className={cn(
                    'flex size-4 shrink-0 items-center justify-center rounded transition-colors duration-150',
                    selected
                        ? 'bg-fc-primary text-white'
                        : 'border border-fc-border bg-card text-transparent hover:border-fc-primary',
                )}
            >
                <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                    <path
                        d="M2.5 6.5L4.8 8.8L9.5 3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>
            <span
                className={cn(
                    'min-w-0 truncate font-semibold text-fc-indigo-ink',
                    compact
                        ? 'text-[12px] leading-[16px]'
                        : 'text-[13px] leading-[18px]',
                )}
            >
                {codeLabel}
            </span>
        </div>
    );
}

function specLabel(asset: Asset): string {
    const parts = [asset.brand, asset.model].filter(Boolean) as string[];
    const spec =
        parts.length > 0 ? parts.join(' ') : 'Spesifikasi tidak dicatat';

    return asset.serial_number ? `${spec} · SN: ${asset.serial_number}` : spec;
}

function metaLabel(asset: Asset): string {
    return (
        [asset.location?.name, asset.department?.nama_department]
            .filter(Boolean)
            .join(' · ') || 'Lokasi & PIC tidak dicatat'
    );
}

/**
 * Kartu aset bento 2 kolom (frame FigCraft `1099`): pilih, kode, badge tipe,
 * nama, spesifikasi, meta lokasi/PIC, badge status/kondisi, dan tombol Detail.
 */
export function AssetBentoCard({
    asset,
    tenantCode,
    selected,
    onToggleSelect,
}: AssetCardProps) {
    return (
        <article className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc">
            <div className="flex items-center justify-between gap-2">
                <SelectableCode
                    asset={asset}
                    selected={selected}
                    onToggleSelect={onToggleSelect}
                />
                <TypeBadge assetType={asset.asset_type} />
            </div>

            <Link
                href={show.url({ tenant: tenantCode, asset: asset.id })}
                className="block truncate text-[13px] leading-[18px] font-semibold text-fc-ink hover:underline"
            >
                {asset.item?.name ?? specLabel(asset)}
            </Link>

            <p className="truncate text-[12px] leading-[16px] font-medium text-fc-ink-muted">
                {specLabel(asset)}
            </p>

            <div className="flex flex-col gap-2 border-t border-fc-border-soft pt-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[13px] leading-[18px] text-fc-ink">
                        {asset.location?.name ?? 'Lokasi belum dicatat'}
                    </span>
                    <span className="min-w-0 shrink-0 truncate text-[12px] leading-[16px] font-medium text-fc-ink-muted">
                        {asset.department?.nama_department ??
                            'PIC belum dicatat'}
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={asset.status} />
                        <ConditionBadge condition={asset.condition} />
                    </div>
                    <Link
                        href={show.url({ tenant: tenantCode, asset: asset.id })}
                        className="inline-flex h-6 shrink-0 items-center rounded-md bg-fc-primary-tint px-2 text-[12px] font-medium text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary-tint/70"
                    >
                        Detail
                    </Link>
                </div>
            </div>
        </article>
    );
}

/**
 * Baris aset lebar penuh (frame FigCraft `1284`) — dipakai untuk grup dengan
 * satu kartu saja, atau tampilan ringkas.
 */
export function AssetWideRow({
    asset,
    tenantCode,
    selected,
    onToggleSelect,
}: AssetCardProps) {
    return (
        <article className="flex flex-wrap items-center gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc md:flex-nowrap">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <SelectableCode
                    asset={asset}
                    selected={selected}
                    onToggleSelect={onToggleSelect}
                    compact
                />
                <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg border border-fc-border bg-card text-fc-ink-muted md:flex">
                    <QrCode className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                    <Link
                        href={show.url({ tenant: tenantCode, asset: asset.id })}
                        className="block truncate text-[13px] leading-[18px] font-semibold text-fc-ink hover:underline"
                    >
                        {asset.item?.name ?? specLabel(asset)}
                    </Link>
                    <p className="truncate text-[12px] leading-[16px] font-medium text-fc-ink-muted">
                        {metaLabel(asset)}
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <StatusBadge status={asset.status} />
                <ConditionBadge condition={asset.condition} />
                <Link
                    href={show.url({ tenant: tenantCode, asset: asset.id })}
                    className="inline-flex h-6 items-center rounded-md bg-fc-primary-tint px-2 text-[12px] font-medium text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary-tint/70"
                >
                    Detail
                </Link>
            </div>
        </article>
    );
}

/**
 * Tampilan tabel (frame FigCraft mode "Tampilan Tabel"): header 11px uppercase,
 * sel 13px, baris putih, hairline `fc-border-soft`.
 */
export function AssetTable({
    assets,
    tenantCode,
    selected,
    allSelected,
    onToggleSelect,
    onToggleAll,
}: {
    assets: Asset[];
    tenantCode: string;
    selected: Set<string>;
    allSelected: boolean;
    onToggleSelect: (id: string) => void;
    onToggleAll: () => void;
}) {
    return (
        <div className="overflow-x-auto rounded-[10px] border border-fc-border bg-card">
            <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                    <tr className="bg-fc-panel">
                        <th className="w-10 px-3 py-2.5">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={onToggleAll}
                                aria-label="Pilih semua aset di halaman ini"
                                className="size-4 rounded border-fc-border text-fc-primary focus:ring-fc-primary/40"
                            />
                        </th>
                        {[
                            'Kode Aset',
                            'Nama Aset',
                            'Tipe',
                            'Klasifikasi',
                            'Lokasi / PIC',
                            'Status',
                            'Kondisi',
                            'Aksi',
                        ].map((head) => (
                            <th
                                key={head}
                                className="px-3 py-2.5 text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-fc-ink-muted uppercase"
                            >
                                {head}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {assets.map((asset) => (
                        <tr
                            key={asset.id}
                            className="border-t border-fc-border-soft transition-colors duration-150 hover:bg-fc-track/60"
                        >
                            <td className="px-3 py-2.5">
                                <input
                                    type="checkbox"
                                    checked={selected.has(asset.id)}
                                    onChange={() => onToggleSelect(asset.id)}
                                    aria-label={`Pilih ${asset.kode_asset ?? 'aset'}`}
                                    className="size-4 rounded border-fc-border text-fc-primary focus:ring-fc-primary/40"
                                />
                            </td>
                            <td className="px-3 py-2.5 text-[13px] font-semibold text-fc-indigo-ink">
                                <Link
                                    href={show.url({
                                        tenant: tenantCode,
                                        asset: asset.id,
                                    })}
                                    className="hover:underline"
                                >
                                    {asset.kode_asset ?? '—'}
                                </Link>
                            </td>
                            <td className="px-3 py-2.5 text-[13px] text-fc-ink">
                                {asset.item?.name ?? '—'}
                            </td>
                            <td className="px-3 py-2.5">
                                <TypeBadge assetType={asset.asset_type} />
                            </td>
                            <td className="max-w-[220px] truncate px-3 py-2.5 text-[13px] text-fc-ink">
                                {[
                                    asset.assetGroup?.name,
                                    asset.assetCategory?.name,
                                ]
                                    .filter(Boolean)
                                    .join(' / ') || '—'}
                            </td>
                            <td className="max-w-[200px] truncate px-3 py-2.5 text-[13px] text-fc-ink">
                                {asset.location?.name ?? '—'}
                                {asset.department?.nama_department
                                    ? ` · ${asset.department.nama_department}`
                                    : ''}
                            </td>
                            <td className="px-3 py-2.5">
                                <StatusBadge status={asset.status} />
                            </td>
                            <td className="px-3 py-2.5">
                                <ConditionBadge condition={asset.condition} />
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                                <Link
                                    href={show.url({
                                        tenant: tenantCode,
                                        asset: asset.id,
                                    })}
                                    className="inline-flex h-6 items-center rounded-md bg-fc-primary-tint px-2 text-[12px] font-medium text-fc-indigo-ink transition-colors duration-150 hover:bg-fc-primary-tint/70"
                                >
                                    Detail
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
