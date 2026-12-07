import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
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

/* Node cocok bila dirinya sendiri atau keturunan mana pun cocok —
   seperti pencarian desktop, leluhur hasil cocok dipertahankan
   supaya tetap bisa dinavigasi menuju hasil. */
function subtreeMatches(node: ClassificationNode, q: string): boolean {
    if (matchesSelf(node, q)) {
        return true;
    }

    return (node.children ?? []).some((child) => subtreeMatches(child, q));
}

function formatCount(value: number): string {
    return value.toLocaleString('id-ID');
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
                'flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors duration-150',
                isSelected
                    ? 'border-accent-brand/40 bg-accent-brand/10'
                    : 'border-transparent hover:border-border hover:bg-muted/60',
            )}
        >
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                    {node.code && (
                        <span
                            className={cn(
                                'shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                                isSelected
                                    ? 'bg-accent-brand text-accent-brand-ink'
                                    : 'bg-muted text-muted-foreground',
                            )}
                        >
                            {node.code}
                        </span>
                    )}
                    <span className="truncate text-sm font-semibold text-foreground">
                        {node.name}
                    </span>
                </span>
                <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
                    {formatCount(node.asset_count)} unit
                </span>
            </span>
            <ChevronRight
                className={cn(
                    'size-[18px] shrink-0',
                    isSelected ? 'text-accent-brand' : 'text-muted-foreground',
                )}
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

    /* Setiap kali picker dibuka, mulai lagi dari tahap Group. */
    useEffect(() => {
        if (open) {
            setPickedGroupId(null);
        }
    }, [open]);

    /* Hanya Group efektif-aktif yang ditawarkan (flag sendiri aktif;
       leluhur tidak ada untuk root). Category efektif-aktif berarti
       group induknya aktif dan flag category sendiri aktif. Kata kunci
       diperlakukan sebagai filter jalur: leluhur dari hasil yang cocok
       tetap tampil. Bila group yang diketuk sendiri yang cocok, semua
       category efektif-aktifnya ditawarkan. */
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

    const handleSelectCategory = (categoryId: string) => {
        if (pickedGroupId === null) {
            return;
        }

        onSelect(pickedGroupId, categoryId);
        onOpenChange(false);
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="max-h-[85dvh] rounded-t-lg pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
                <SheetHeader>
                    <SheetTitle>Pilih Klasifikasi</SheetTitle>
                    <SheetDescription>
                        {pickedGroup
                            ? `${pickedGroup.code ? `${pickedGroup.code} • ` : ''}${pickedGroup.name}`
                            : 'Pilih group, lalu category.'}
                    </SheetDescription>
                </SheetHeader>

                {pickedGroup && (
                    <div className="px-5.5">
                        <button
                            type="button"
                            onClick={() => setPickedGroupId(null)}
                            aria-label="Kembali ke daftar group"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                        >
                            <ArrowLeft className="size-4" />
                            Semua Group
                        </button>
                    </div>
                )}

                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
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
                            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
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
                        <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                            Tidak ada group yang sesuai.
                        </p>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
