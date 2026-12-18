import { Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ChevronRight,
    ExternalLink,
    Eye,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { numId } from '@/pages/assets/components/figma-tokens';
import { index as assetsIndex } from '@/routes/tenant/assets';
import type {
    ClassificationLevel,
    ClassificationNode,
} from '@/types/classification';
import { TIPE_LABELS } from '@/types/classification';
import { PAGE_LEVEL_LABELS } from './classification-utils';

export type NodeActionHandlers = {
    tenantCode: string | number;
    canEdit: boolean;
    canDelete: boolean;
    canReorder: boolean;
    reordering: boolean;
    onEdit: (level: ClassificationLevel, node: ClassificationNode) => void;
    onDelete: (level: ClassificationLevel, node: ClassificationNode) => void;
    onMove: (
        level: ClassificationLevel,
        parentId: string | null,
        siblings: ClassificationNode[],
        index: number,
        direction: 'up' | 'down',
    ) => void;
};

export type BulkSelectProps = {
    active: boolean;
    lockedLevel: ClassificationLevel | null;
    selectedIds: Set<string>;
    onToggle: (level: ClassificationLevel, id: string) => void;
};

export function ClassificationEmptyState({
    icon: Icon,
    message,
    ctaLabel,
    canCreate,
    onCta,
}: {
    icon: ComponentType<{ className?: string }>;
    message: string;
    ctaLabel?: string;
    canCreate: boolean;
    onCta?: () => void;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl bg-fc-track text-fc-ink-muted">
                <Icon className="size-5" aria-hidden="true" />
            </div>
            <p className="max-w-[240px] text-[13px] leading-relaxed text-fc-ink-muted">
                {message}
            </p>
            {ctaLabel && onCta && canCreate && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onCta}
                    className="h-9 gap-1.5 rounded-lg border-fc-border bg-fc-canvas text-[12px] font-semibold text-fc-ink hover:bg-fc-track"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    {ctaLabel}
                </Button>
            )}
        </div>
    );
}

export function DashedAddButton({
    label,
    onClick,
}: {
    label: string;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-fc-border px-3 py-2 text-[13px] font-semibold text-fc-ink-muted transition-colors duration-150 hover:border-fc-primary hover:bg-fc-primary-tint hover:text-fc-indigo-ink"
        >
            <Plus className="size-4" aria-hidden="true" />
            <span>{label}</span>
        </button>
    );
}

function NodeOverflowMenu({
    node,
    level,
    parentId,
    siblings,
    index,
    handlers,
    includeEditDelete = true,
}: {
    node: ClassificationNode;
    level: ClassificationLevel;
    parentId: string | null;
    siblings: ClassificationNode[];
    index: number;
    handlers: NodeActionHandlers;
    includeEditDelete?: boolean;
}) {
    const browseUrl = handlers.tenantCode
        ? assetsIndex.url(
              { tenant: handlers.tenantCode },
              { query: { level, node: node.id } },
          )
        : null;

    const showReorder =
        handlers.canReorder && handlers.canEdit && siblings.length > 1;
    const hasActions =
        browseUrl !== null ||
        showReorder ||
        (includeEditDelete && (handlers.canEdit || handlers.canDelete));

    if (!hasActions) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Menu aksi ${node.name}`}
                    title="Aksi lainnya"
                    onClick={(event) => event.stopPropagation()}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 focus-visible:outline-none"
                >
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-48 border-fc-border bg-fc-canvas text-fc-ink"
                onClick={(event) => event.stopPropagation()}
            >
                {browseUrl && (
                    <DropdownMenuItem asChild>
                        <Link
                            href={browseUrl}
                            className="flex cursor-pointer items-center gap-2 text-[13px]"
                        >
                            <ExternalLink
                                className="size-3.5 text-fc-ink-muted"
                                aria-hidden="true"
                            />
                            <span>
                                Lihat Aset ({numId(node.asset_count)})
                            </span>
                        </Link>
                    </DropdownMenuItem>
                )}

                {showReorder && (
                    <>
                        {browseUrl && <DropdownMenuSeparator />}
                        <DropdownMenuItem
                            disabled={handlers.reordering || index === 0}
                            onSelect={() =>
                                handlers.onMove(
                                    level,
                                    parentId,
                                    siblings,
                                    index,
                                    'up',
                                )
                            }
                            className="cursor-pointer text-[13px]"
                        >
                            <ArrowUp
                                className="size-3.5 text-fc-ink-muted"
                                aria-hidden="true"
                            />
                            <span>Naikkan Urutan</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            disabled={
                                handlers.reordering ||
                                index === siblings.length - 1
                            }
                            onSelect={() =>
                                handlers.onMove(
                                    level,
                                    parentId,
                                    siblings,
                                    index,
                                    'down',
                                )
                            }
                            className="cursor-pointer text-[13px]"
                        >
                            <ArrowDown
                                className="size-3.5 text-fc-ink-muted"
                                aria-hidden="true"
                            />
                            <span>Turunkan Urutan</span>
                        </DropdownMenuItem>
                    </>
                )}

                {includeEditDelete &&
                    (handlers.canEdit || handlers.canDelete) && (
                        <>
                            {(browseUrl || showReorder) && (
                                <DropdownMenuSeparator />
                            )}
                            {handlers.canEdit && (
                                <DropdownMenuItem
                                    onSelect={() =>
                                        handlers.onEdit(level, node)
                                    }
                                    className="cursor-pointer text-[13px]"
                                >
                                    <Pencil
                                        className="size-3.5 text-fc-ink-muted"
                                        aria-hidden="true"
                                    />
                                    <span>Edit Klasifikasi</span>
                                </DropdownMenuItem>
                            )}
                            {handlers.canDelete && (
                                <DropdownMenuItem
                                    variant="destructive"
                                    onSelect={() =>
                                        handlers.onDelete(level, node)
                                    }
                                    className="cursor-pointer text-[13px]"
                                >
                                    <Trash2
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                    <span>Hapus Klasifikasi</span>
                                </DropdownMenuItem>
                            )}
                        </>
                    )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function NodeActions({
    node,
    level,
    parentId,
    siblings,
    index,
    handlers,
    onInspectChildren,
}: {
    node: ClassificationNode;
    level: ClassificationLevel;
    parentId: string | null;
    siblings: ClassificationNode[];
    index: number;
    handlers: NodeActionHandlers;
    onInspectChildren?: () => void;
}) {
    const btnClass =
        'flex size-7 items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink';

    return (
        <div
            className="flex shrink-0 items-center gap-0.5"
            onClick={(event) => event.stopPropagation()}
        >
            {onInspectChildren && (
                <button
                    type="button"
                    aria-label={`Lihat sub-cluster ${node.name}`}
                    title="Lihat sub-cluster"
                    onClick={onInspectChildren}
                    className={btnClass}
                >
                    <Eye className="size-4" aria-hidden="true" />
                </button>
            )}

            {handlers.canEdit && (
                <button
                    type="button"
                    aria-label={`Edit ${node.name}`}
                    title="Edit"
                    onClick={() => handlers.onEdit(level, node)}
                    className={btnClass}
                >
                    <Pencil className="size-3.5" aria-hidden="true" />
                </button>
            )}

            {handlers.canDelete && (
                <button
                    type="button"
                    aria-label={`Hapus ${node.name}`}
                    title="Hapus"
                    onClick={() => handlers.onDelete(level, node)}
                    className={cn(
                        btnClass,
                        'hover:bg-fc-red-tint hover:text-fc-red-deep',
                    )}
                >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
            )}

            <NodeOverflowMenu
                node={node}
                level={level}
                parentId={parentId}
                siblings={siblings}
                index={index}
                handlers={handlers}
                includeEditDelete={false}
            />
        </div>
    );
}

export function ClassificationListRow({
    node,
    level,
    parentId,
    siblings,
    index,
    isSelected,
    isEffectivelyActive,
    onSelect,
    handlers,
    bulk,
}: {
    node: ClassificationNode;
    level: 'group' | 'category';
    parentId: string | null;
    siblings: ClassificationNode[];
    index: number;
    isSelected: boolean;
    isEffectivelyActive: boolean;
    onSelect: (id: string) => void;
    handlers: NodeActionHandlers;
    bulk: BulkSelectProps;
}) {
    const bulkDisabled =
        bulk.lockedLevel !== null && bulk.lockedLevel !== level;
    const isChecked = bulk.selectedIds.has(node.id);

    return (
        <div
            className={cn(
                'group flex items-center gap-1.5 rounded-[10px] border px-2.5 py-2 transition-colors duration-150',
                isSelected
                    ? 'border-fc-primary/35 bg-fc-primary-tint'
                    : 'border-transparent hover:border-fc-border-soft hover:bg-fc-canvas',
            )}
        >
            {bulk.active && (
                <div
                    className="flex shrink-0 items-center pl-0.5"
                    title={
                        bulkDisabled
                            ? `Kosongkan pilihan ${PAGE_LEVEL_LABELS[bulk.lockedLevel!]} terlebih dahulu`
                            : `Pilih ${node.name}`
                    }
                >
                    <Checkbox
                        checked={isChecked}
                        disabled={bulkDisabled}
                        aria-label={`Pilih massal ${node.name}`}
                        onCheckedChange={() => bulk.onToggle(level, node.id)}
                    />
                </div>
            )}

            <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`Pilih ${PAGE_LEVEL_LABELS[level]} ${node.name}`}
                onClick={() => onSelect(node.id)}
                className="min-w-0 flex-1 text-left"
            >
                <span className="flex items-center gap-1.5">
                    {node.code && (
                        <span
                            className={cn(
                                'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                isSelected
                                    ? 'bg-fc-primary text-white dark:text-fc-canvas'
                                    : 'bg-fc-track text-fc-ink-muted',
                            )}
                        >
                            {node.code}
                        </span>
                    )}
                    <span
                        className={cn(
                            'truncate text-[13px] font-semibold',
                            isSelected ? 'text-fc-indigo-ink' : 'text-fc-ink',
                        )}
                    >
                        {node.name}
                    </span>
                </span>

                <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-fc-ink-muted tabular-nums">
                    <span>{numId(node.asset_count)} unit</span>
                    {level === 'group' && node.classification_type && (
                        <span className="rounded bg-fc-track px-1.5 py-0.5 text-[11px] font-medium text-fc-ink-muted">
                            {TIPE_LABELS[node.classification_type] ??
                                node.classification_type}
                        </span>
                    )}
                    {!isEffectivelyActive && (
                        <span className="rounded bg-fc-track px-1.5 py-0.5 text-[11px] font-medium text-fc-ink-muted">
                            Nonaktif
                        </span>
                    )}
                </span>
            </button>

            <div className="flex shrink-0 items-center gap-0.5">
                <NodeOverflowMenu
                    node={node}
                    level={level}
                    parentId={parentId}
                    siblings={siblings}
                    index={index}
                    handlers={handlers}
                />
                <ChevronRight
                    className={cn(
                        'size-4 shrink-0',
                        isSelected ? 'text-fc-primary' : 'text-fc-ink-muted',
                    )}
                    aria-hidden="true"
                />
            </div>
        </div>
    );
}

export function ClassificationDetailCard({
    node,
    level,
    parentId,
    siblings,
    index,
    isSelected,
    isEffectivelyActive,
    onSelect,
    onInspectChildren,
    handlers,
    bulk,
}: {
    node: ClassificationNode;
    level: 'cluster' | 'sub-cluster';
    parentId: string | null;
    siblings: ClassificationNode[];
    index: number;
    isSelected: boolean;
    isEffectivelyActive: boolean;
    onSelect: () => void;
    onInspectChildren?: () => void;
    handlers: NodeActionHandlers;
    bulk: BulkSelectProps;
}) {
    const bulkDisabled =
        bulk.lockedLevel !== null && bulk.lockedLevel !== level;
    const isChecked = bulk.selectedIds.has(node.id);

    return (
        <div
            onClick={onSelect}
            className={cn(
                'cursor-pointer space-y-2 rounded-[10px] border p-3.5 shadow-fc transition-colors duration-150',
                isSelected
                    ? 'border-fc-primary/40 bg-fc-primary-tint'
                    : 'border-fc-border bg-fc-canvas hover:border-fc-primary/35',
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                    {bulk.active && (
                        <div
                            className="mt-0.5 shrink-0"
                            onClick={(event) => event.stopPropagation()}
                            title={
                                bulkDisabled
                                    ? `Kosongkan pilihan ${PAGE_LEVEL_LABELS[bulk.lockedLevel!]} terlebih dahulu`
                                    : `Pilih ${node.name}`
                            }
                        >
                            <Checkbox
                                checked={isChecked}
                                disabled={bulkDisabled}
                                aria-label={`Pilih massal ${node.name}`}
                                onCheckedChange={() =>
                                    bulk.onToggle(level, node.id)
                                }
                            />
                        </div>
                    )}

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {node.code && (
                                <span
                                    className={cn(
                                        'rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                        isSelected
                                            ? 'bg-fc-primary text-white dark:text-fc-canvas'
                                            : 'bg-fc-track text-fc-ink',
                                    )}
                                >
                                    {node.code}
                                </span>
                            )}
                            <h3 className="text-[13px] font-semibold text-fc-ink">
                                {node.name}
                            </h3>
                        </div>
                    </div>
                </div>

                <NodeActions
                    node={node}
                    level={level}
                    parentId={parentId}
                    siblings={siblings}
                    index={index}
                    handlers={handlers}
                    onInspectChildren={onInspectChildren}
                />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-semibold text-fc-ink-muted tabular-nums">
                    {numId(node.asset_count)} Unit
                </span>
                <span
                    className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold',
                        isEffectivelyActive
                            ? 'bg-fc-green-tint text-fc-green-ink'
                            : 'bg-fc-track text-fc-ink-muted',
                    )}
                >
                    <span
                        className={cn(
                            'size-1.5 rounded-full',
                            isEffectivelyActive
                                ? 'bg-fc-green-ink'
                                : 'bg-fc-ink-muted',
                        )}
                    />
                    {isEffectivelyActive ? 'Aktif' : 'Nonaktif'}
                </span>
                {node.asset_code_prefix && (
                    <span className="rounded-md bg-fc-sky-tint px-2 py-0.5 font-mono text-[11px] font-semibold text-fc-sky-deep">
                        Prefix {node.asset_code_prefix}
                    </span>
                )}
            </div>

            {node.description && (
                <p className="text-[12px] leading-relaxed text-fc-ink-muted">
                    {node.description}
                </p>
            )}

            {level === 'sub-cluster' && node.notes && (
                <p className="rounded-md bg-fc-panel px-2.5 py-1.5 text-[12px] text-fc-ink-muted">
                    Catatan: {node.notes}
                </p>
            )}
        </div>
    );
}
