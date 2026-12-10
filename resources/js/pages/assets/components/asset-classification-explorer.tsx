import {
    ChevronDown,
    ChevronRight,
    Folder,
    FolderTree,
    Info,
    Layers,
} from 'lucide-react';
import { useState } from 'react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { ClassificationLevel } from '@/types/classification';

import { numId } from './figma-tokens';
import type { BrowseNode } from './types';

const LEVEL_LABEL: Record<ClassificationLevel, string> = {
    group: 'Group',
    category: 'Kategori',
    cluster: 'Klaster',
    'sub-cluster': 'Sub-Klaster',
};

/**
 * Penjelajah klasifikasi — frame FigCraft `990` ("HIERARKI KLASIFIKASI"):
 * tombol akar "Semua Klasifikasi" dengan badge total, lalu grup berikon folder
 * yang bisa dibuka/tutup menampakkan anaknya. Semua angka dari database.
 */
export function AssetClassificationExplorer({
    tree,
    selectedId,
    totalAssets,
    onSelect,
    onClear,
}: {
    tree: BrowseNode[];
    selectedId: string | null;
    totalAssets: number;
    onSelect: (node: BrowseNode) => void;
    onClear: () => void;
}) {
    const [manual, setManual] = useState<Record<string, boolean>>({});
    // Grup terpilih selalu terbuka, seperti penjelajah file pada frame.
    const expanded: Record<string, boolean> = {
        ...manual,
        ...(selectedId ? { [selectedId]: true } : {}),
    };
    const atRoot = !selectedId;

    const toggle = (id: string) =>
        setManual((prev) => ({ ...prev, [id]: !(prev[id] ?? false) }));

    return (
        <aside
            aria-label="Penjelajah klasifikasi aset"
            className="flex w-full shrink-0 flex-col gap-4 self-start xl:w-[282px]"
        >
            <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-fc-indigo-ink uppercase">
                    Hierarki Klasifikasi
                </span>
                <span className="text-[12px] font-medium text-fc-ink-muted tabular-nums">
                    {numId(tree.length)} Group
                </span>
            </div>

            <button
                type="button"
                onClick={onClear}
                aria-pressed={atRoot}
                className={cn(
                    'flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left transition-colors duration-150',
                    atRoot
                        ? 'bg-fc-primary-tint text-fc-indigo-ink'
                        : 'text-fc-ink hover:bg-fc-track',
                )}
            >
                <Layers
                    className={cn(
                        'size-[17px] shrink-0',
                        atRoot ? 'text-fc-primary' : 'text-fc-ink-muted',
                    )}
                    aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">
                    Semua Klasifikasi
                </span>
                <span
                    className={cn(
                        'inline-flex h-6 shrink-0 items-center rounded-md bg-card px-2 text-[12px] font-medium tabular-nums',
                        atRoot ? 'text-fc-indigo-ink' : 'text-fc-ink-muted',
                    )}
                >
                    {numId(totalAssets)}
                </span>
            </button>

            <div className="flex flex-col gap-1">
                {tree.map((node) => (
                    <ExplorerRow
                        key={node.id}
                        node={node}
                        depth={0}
                        selectedId={selectedId}
                        expanded={expanded}
                        onToggle={toggle}
                        onSelect={onSelect}
                    />
                ))}
            </div>
        </aside>
    );
}

function ExplorerRow({
    node,
    depth,
    selectedId,
    expanded,
    onToggle,
    onSelect,
}: {
    node: BrowseNode;
    depth: number;
    selectedId: string | null;
    expanded: Record<string, boolean>;
    onToggle: (id: string) => void;
    onSelect: (node: BrowseNode) => void;
}) {
    const isSelected = selectedId === node.id;
    const hasChildren = (node.children ?? []).length > 0;
    const isOpen = expanded[node.id] ?? false;
    const Chevron = isOpen ? ChevronDown : ChevronRight;

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
                {hasChildren ? (
                    <button
                        type="button"
                        onClick={() => onToggle(node.id)}
                        aria-label={`${isOpen ? 'Tutup' : 'Buka'} ${node.name}`}
                        aria-expanded={isOpen}
                        className="flex size-4 shrink-0 items-center justify-center rounded text-fc-ink-muted transition-colors duration-150 hover:text-fc-ink"
                    >
                        <Chevron className="size-[15px]" aria-hidden="true" />
                    </button>
                ) : (
                    <span className="size-4 shrink-0" aria-hidden="true" />
                )}

                <button
                    type="button"
                    onClick={() => onSelect(node)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={cn(
                        'flex h-6 min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 text-left transition-colors duration-150',
                        isSelected ? 'bg-fc-primary-tint' : 'hover:bg-fc-track',
                    )}
                >
                    <Folder
                        className={cn(
                            'size-4 shrink-0',
                            isSelected
                                ? 'text-fc-primary'
                                : 'text-fc-ink-muted',
                        )}
                        aria-hidden="true"
                    />
                    <span
                        className={cn(
                            'min-w-0 flex-1 truncate text-[12px] font-medium',
                            isSelected ? 'text-fc-indigo-ink' : 'text-fc-ink',
                        )}
                    >
                        {node.name}
                    </span>
                    <span
                        className={cn(
                            'shrink-0 text-[12px] font-medium tabular-nums',
                            isSelected
                                ? 'text-fc-indigo-ink'
                                : 'text-fc-teal-ink',
                        )}
                    >
                        {numId(node.asset_count ?? 0)}
                    </span>
                    <span className="sr-only">{LEVEL_LABEL[node.level]}</span>
                </button>
            </div>

            {isOpen && hasChildren && (
                <div className="ml-4 flex flex-col gap-1 border-l border-fc-border-soft pl-2">
                    {(node.children ?? []).map((child) => (
                        <ExplorerRow
                            key={child.id}
                            node={child}
                            depth={depth + 1}
                            selectedId={selectedId}
                            expanded={expanded}
                            onToggle={onToggle}
                            onSelect={onSelect}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export function ExplorerHeading({
    title,
    onExpandAll,
}: {
    title: string;
    onExpandAll?: () => void;
}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fc-border-soft pb-3">
            <div className="flex min-w-0 items-center gap-2">
                <FolderTree
                    className="size-[17px] shrink-0 text-fc-primary"
                    aria-hidden="true"
                />
                <span className="min-w-0 truncate text-[13px] font-semibold text-fc-ink">
                    {title}
                </span>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            type="button"
                            aria-label="Info penjelajah klasifikasi"
                            className="-m-1 rounded-full p-1 text-fc-ink-muted transition-colors duration-150 outline-none hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50"
                        >
                            <Info className="size-4" aria-hidden="true" />
                        </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-64 text-xs leading-relaxed">
                        Pilih grup untuk mempersempit daftar; angka di kanan
                        adalah jumlah aset pada node tersebut.
                    </TooltipContent>
                </Tooltip>
            </div>

            {onExpandAll && (
                <button
                    type="button"
                    onClick={onExpandAll}
                    className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink"
                >
                    <Layers className="size-[15px]" aria-hidden="true" />
                    Buka Semua Folder
                </button>
            )}
        </div>
    );
}
