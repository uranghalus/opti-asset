import {
    ChevronDown,
    ChevronRight,
    PanelLeftClose,
    Search,
} from 'lucide-react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ClassificationLevel } from '@/types/classification';

import type { BrowseNode } from './types';

function TreeRow({
    node,
    selectedId,
    expanded,
    depth,
    onSelect,
}: {
    node: BrowseNode;
    selectedId: string | null;
    expanded: boolean;
    depth: number;
    onSelect: (n: BrowseNode) => void;
}) {
    const isSel = selectedId === node.id;
    const hasChildren = (node.children ?? []).length > 0;
    const Chevron = expanded ? ChevronDown : ChevronRight;

    return (
        <button
            type="button"
            onClick={() => onSelect(node)}
            role="treeitem"
            aria-selected={isSel}
            aria-expanded={hasChildren ? expanded : undefined}
            className={cn(
                'group flex w-full items-center justify-between gap-2 text-left transition-colors',
                'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                depth === 0
                    ? 'rounded-lg px-2.5 py-1.5 text-xs font-medium'
                    : 'rounded-md px-2 py-1 text-xs',
                isSel
                    ? 'bg-primary text-primary-foreground'
                    : depth === 0
                      ? 'text-foreground hover:bg-surface-sunken'
                      : 'text-ink-body hover:bg-surface-sunken hover:text-foreground',
            )}
        >
            <span className="flex min-w-0 items-center gap-1">
                <Chevron
                    aria-hidden="true"
                    className={cn(
                        'shrink-0',
                        depth === 0 ? 'size-[15px]' : 'size-3.5',
                        hasChildren
                            ? isSel
                                ? 'text-primary-foreground/80'
                                : 'text-subtle'
                            : 'text-transparent',
                    )}
                />
                <span className="truncate">{node.name}</span>
            </span>
            <span
                className={cn(
                    'shrink-0 tabular-nums',
                    depth === 0 ? 'text-xs' : 'text-[11px]',
                    isSel
                        ? 'text-primary-foreground/90'
                        : depth === 0
                          ? 'text-muted-foreground'
                          : 'text-muted-foreground',
                )}
            >
                {node.asset_count ?? 0}
            </span>
        </button>
    );
}

/**
 * Rel indeks klasifikasi (gaya Stitch "Indeks Klasifikasi"): panel abu
 * sisi lembar kerja dengan pencarian internal, baris akar "Semua
 * Klasifikasi", dan daftar node drill-down bertingkat. Fungsi tree
 * (pilih, cari, reset, sembunyikan) tidak berubah.
 */
export function ClassificationSidebar({
    tree,
    selectedId,
    selectedNode,
    visibleFolders,
    treeSearch,
    totalAssets,
    unclassifiedCount,
    unclassifiedLevel,
    drawerOpen,
    onTreeSearch,
    onSelect,
    onClear,
    onCollapse,
}: {
    tree: BrowseNode[];
    selectedId: string | null;
    selectedNode: BrowseNode | null;
    visibleFolders: BrowseNode[];
    treeSearch: string;
    totalAssets: number;
    unclassifiedCount: number;
    unclassifiedLevel: ClassificationLevel;
    drawerOpen: boolean;
    onTreeSearch: (value: string) => void;
    onSelect: (node: BrowseNode) => void;
    onClear: () => void;
    onCollapse: () => void;
}) {
    const unclassifiedNode: BrowseNode = {
        id: 'unclassified',
        level: unclassifiedLevel,
        code: null,
        name: 'Tanpa Klasifikasi',
        description: null,
        child_count: 0,
        asset_count: unclassifiedCount,
        asset_code_prefix: null,
        is_active: true,
        children: [],
    } as BrowseNode;
    const showUnclassified =
        unclassifiedCount > 0 &&
        ('tanpa klasifikasi'.includes(treeSearch.trim().toLowerCase()) ||
            treeSearch.trim() === '');
    const atRoot = !selectedId;

    return (
        <aside
            aria-label="Indeks klasifikasi"
            className={cn(
                'flex w-full shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-surface-sunken/70',
                'xl:sticky xl:top-4 xl:w-60',
                drawerOpen ? 'flex' : 'hidden xl:flex',
            )}
        >
            <div className="flex items-center justify-between border-b border-border bg-card px-3.5 py-3">
                <h2 className="text-[13px] font-semibold text-foreground">
                    Indeks Klasifikasi
                </h2>
                <div className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-surface-sunken px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                        {tree.length}
                    </span>
                    <button
                        type="button"
                        onClick={onCollapse}
                        title="Sembunyikan Indeks Klasifikasi"
                        aria-label="Sembunyikan indeks klasifikasi"
                        className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-sunken hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                        <PanelLeftClose className="size-4" />
                    </button>
                </div>
            </div>

            <div className="border-b border-border p-2.5">
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle" />
                    <Input
                        placeholder="Cari klasifikasi..."
                        value={treeSearch}
                        onChange={(e) => onTreeSearch(e.target.value)}
                        aria-label="Cari klasifikasi"
                        className="h-8 rounded-lg border-border bg-card pr-2.5 pl-8 text-xs placeholder:text-subtle"
                    />
                </div>
            </div>

            <div
                className="manifest-scroll max-h-[50vh] space-y-0.5 overflow-y-auto p-2 xl:max-h-[60vh]"
                role="tree"
                aria-label="Klasifikasi"
            >
                <button
                    type="button"
                    onClick={onClear}
                    role="treeitem"
                    aria-selected={atRoot}
                    className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors',
                        atRoot
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground hover:bg-surface-sunken',
                    )}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                            className={cn(
                                'size-1.5 shrink-0 rounded-full',
                                atRoot
                                    ? 'bg-accent-brand'
                                    : 'bg-muted-foreground/60',
                            )}
                            aria-hidden="true"
                        />
                        <span className="truncate">Semua Klasifikasi</span>
                    </span>
                    <span
                        className={cn(
                            'shrink-0 tabular-nums',
                            atRoot
                                ? 'text-primary-foreground/90'
                                : 'text-muted-foreground',
                        )}
                    >
                        {totalAssets}
                    </span>
                </button>

                {visibleFolders.length === 0 && !showUnclassified ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                        Tidak ada klasifikasi.
                    </p>
                ) : (
                    visibleFolders.map((n) => {
                        const isParent = selectedNode
                            ? (selectedNode.children ?? []).some(
                                  (c) => c.id === n.id,
                              )
                            : false;
                        const expanded =
                            selectedId === n.id ||
                            (isParent && (n.children ?? []).length > 0);

                        return (
                            <div key={n.id} className="space-y-0.5">
                                <TreeRow
                                    node={n}
                                    selectedId={selectedId}
                                    expanded={expanded}
                                    depth={0}
                                    onSelect={onSelect}
                                />
                                {expanded && (n.children ?? []).length > 0 && (
                                    <div className="ml-3 space-y-0.5 border-l border-border pl-2">
                                        {(n.children ?? []).map((ch) => (
                                            <TreeRow
                                                key={ch.id}
                                                node={ch}
                                                selectedId={selectedId}
                                                expanded={false}
                                                depth={1}
                                                onSelect={onSelect}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}

                {showUnclassified && (
                    <button
                        type="button"
                        onClick={() => onSelect(unclassifiedNode)}
                        role="treeitem"
                        aria-selected={selectedId === 'unclassified'}
                        className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                            selectedId === 'unclassified'
                                ? 'bg-primary font-medium text-primary-foreground'
                                : 'text-muted-foreground hover:bg-surface-sunken hover:text-foreground',
                        )}
                    >
                        <span className="flex min-w-0 items-center gap-1">
                            <ChevronRight
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">Tanpa Klasifikasi</span>
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums">
                            {unclassifiedCount}
                        </span>
                    </button>
                )}
            </div>
        </aside>
    );
}
