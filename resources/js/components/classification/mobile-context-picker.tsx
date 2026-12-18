import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { numId } from '@/pages/assets/components/figma-tokens';
import type { ClassificationNode } from '@/types/classification';

type ClassificationContextPickerProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: ClassificationNode[];
    groupId: string | null;
    categoryId: string | null;
    query: string;
    onSelect: (groupId: string, categoryId: string) => void;
};

function matchesSelf(node: ClassificationNode, q: string): boolean {
    return (
        node.name.toLowerCase().includes(q) ||
        (node.code?.toLowerCase().includes(q) ?? false)
    );
}

function subtreeMatches(node: ClassificationNode, q: string): boolean {
    if (matchesSelf(node, q)) {
        return true;
    }

    return (node.children ?? []).some((child) => subtreeMatches(child, q));
}

function PickerRow({
    node,
    isSelected,
    onClick,
}: {
    node: ClassificationNode;
    isSelected: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={isSelected}
            onClick={onClick}
            className={cn(
                'flex w-full items-center gap-2 rounded-[10px] border px-3 py-2.5 text-left transition-colors duration-150',
                isSelected
                    ? 'border-fc-primary/30 bg-fc-primary-tint'
                    : 'border-transparent hover:border-fc-border-soft hover:bg-fc-track',
            )}
        >
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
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
                <span className="mt-1 block text-[12px] text-fc-ink-muted tabular-nums">
                    {numId(node.asset_count)} unit
                </span>
            </span>
            <ChevronRight
                className={cn(
                    'size-[18px] shrink-0',
                    isSelected ? 'text-fc-primary' : 'text-fc-ink-muted',
                )}
                aria-hidden="true"
            />
        </button>
    );
}

export function ClassificationContextPicker({
    open,
    onOpenChange,
    groups,
    groupId,
    categoryId,
    query,
    onSelect,
}: ClassificationContextPickerProps) {
    const [pickedGroupId, setPickedGroupId] = useState<string | null>(null);

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            setPickedGroupId(null);
        }

        onOpenChange(nextOpen);
    };

    const q = query.trim().toLowerCase();
    const activeGroups = groups.filter(
        (node) => node.is_active && (!q || subtreeMatches(node, q)),
    );
    const pickedGroup =
        pickedGroupId === null
            ? null
            : (groups.find((node) => node.id === pickedGroupId) ?? null);
    const activeCategories = (
        pickedGroup?.is_active
            ? (pickedGroup.children ?? []).filter((node) => node.is_active)
            : []
    ).filter(
        (node) =>
            !q ||
            (pickedGroup !== null && matchesSelf(pickedGroup, q)) ||
            subtreeMatches(node, q),
    );

    const handleSelectCategory = (nextCategoryId: string) => {
        if (pickedGroupId === null) {
            return;
        }

        setPickedGroupId(null);
        onSelect(pickedGroupId, nextCategoryId);
        onOpenChange(false);
    };

    return (
        <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetContent
                side="bottom"
                className="max-h-[85dvh] rounded-t-xl border-fc-border bg-fc-canvas pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
                <SheetHeader className="border-b border-fc-border-soft bg-fc-panel px-5 py-4 text-left">
                    <SheetTitle className="font-jakarta text-[16px] font-bold text-fc-ink">
                        Pilih Konteks Klasifikasi
                    </SheetTitle>
                    <SheetDescription className="text-[13px] text-fc-ink-muted">
                        {pickedGroup
                            ? `${pickedGroup.code ? `${pickedGroup.code} • ` : ''}${pickedGroup.name}`
                            : 'Pilih group terlebih dahulu, lalu category.'}
                    </SheetDescription>
                </SheetHeader>

                {pickedGroup && (
                    <div className="px-4 pt-2">
                        <button
                            type="button"
                            onClick={() => setPickedGroupId(null)}
                            aria-label="Kembali ke daftar group"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-fc-primary transition-colors duration-150 hover:bg-fc-primary-tint"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Semua Group
                        </button>
                    </div>
                )}

                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
                    {pickedGroup ? (
                        activeCategories.length > 0 ? (
                            activeCategories.map((node) => (
                                <PickerRow
                                    key={node.id}
                                    node={node}
                                    isSelected={categoryId === node.id}
                                    onClick={() =>
                                        handleSelectCategory(node.id)
                                    }
                                />
                            ))
                        ) : (
                            <p className="px-3 py-8 text-center text-[13px] text-fc-ink-muted">
                                Belum ada category aktif pada group ini.
                            </p>
                        )
                    ) : activeGroups.length > 0 ? (
                        activeGroups.map((node) => (
                            <PickerRow
                                key={node.id}
                                node={node}
                                isSelected={groupId === node.id}
                                onClick={() => setPickedGroupId(node.id)}
                            />
                        ))
                    ) : (
                        <p className="px-3 py-8 text-center text-[13px] text-fc-ink-muted">
                            Tidak ada group yang sesuai.
                        </p>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
