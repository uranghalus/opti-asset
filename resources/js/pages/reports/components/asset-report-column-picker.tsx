import { ChevronDown, Columns3 } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    ASSET_REPORT_ALL_COLUMNS,
    ASSET_REPORT_COLUMN_KEYS,
    DEFAULT_COLUMN_KEYS,
} from '@/lib/asset-report-columns';
import type { AssetReportColumn } from '@/lib/asset-report-columns';

type Props = {
    columns: string[];
    onChange: (cols: string[]) => void;
};

export function AssetReportColumnPicker({ columns, onChange }: Props) {
    const groups = useMemo(() => {
        const map = new Map<string, AssetReportColumn[]>();

        for (const col of ASSET_REPORT_ALL_COLUMNS) {
            if (!map.has(col.group)) {
                map.set(col.group, []);
            }

            map.get(col.group)!.push(col);
        }

        return Array.from(map.entries());
    }, []);

    const activeCount = columns.length;

    const toggle = (key: string) => {
        const isActive = columns.includes(key);
        let next: string[];

        if (isActive) {
            next = columns.filter((k) => k !== key);

            if (next.length === 0) {
                return;
            }
        } else {
            next = [...columns, key];
        }

        // pertahankan urutan kanonik
        next = ASSET_REPORT_COLUMN_KEYS.filter((k) => next.includes(k));
        onChange(next);
    };

    const toggleGroup = (cols: AssetReportColumn[]) => {
        const keys = cols.map((c) => c.key);
        const allActive = keys.every((k) => columns.includes(k));
        let next: string[];

        if (allActive) {
            next = columns.filter((k) => !keys.includes(k));

            if (next.length === 0) {
                return;
            }
        } else {
            next = [...new Set([...columns, ...keys])];
        }

        onChange(ASSET_REPORT_COLUMN_KEYS.filter((k) => next.includes(k)));
    };

    const selectAll = () => {
        onChange([...ASSET_REPORT_COLUMN_KEYS]);
    };

    const resetToDefault = () => {
        onChange([...DEFAULT_COLUMN_KEYS]);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 min-h-11 gap-1.5 rounded-lg border-fc-border bg-card text-xs font-semibold text-fc-ink shadow-none hover:bg-fc-track md:h-9 md:min-h-9 md:text-[13px]"
                >
                    <Columns3 className="size-4" />
                    Kolom
                    <span className="ml-1 hidden rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums sm:inline-flex">
                        {activeCount}
                    </span>
                    <ChevronDown className="size-4 opacity-60" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[260px]">
                <div className="max-h-80 overflow-y-auto">
                    <DropdownMenuLabel>Pilih kolom</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onSelect={(e) => {
                            e.preventDefault();
                            selectAll();
                        }}
                    >
                        Pilih semua
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onSelect={(e) => {
                            e.preventDefault();
                            resetToDefault();
                        }}
                    >
                        Kembalikan default ({DEFAULT_COLUMN_KEYS.length} kolom)
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {groups.map(([group, cols]) => {
                        const groupKeys = cols.map((c) => c.key);
                        const allActive = groupKeys.every((k) =>
                            columns.includes(k),
                        );

                        return (
                            <div key={group}>
                                <DropdownMenuCheckboxItem
                                    checked={allActive}
                                    onCheckedChange={() => toggleGroup(cols)}
                                    disabled={
                                        allActive &&
                                        activeCount === groupKeys.length
                                    }
                                    className="font-medium"
                                >
                                    {group}
                                </DropdownMenuCheckboxItem>
                                {cols.map((col) => {
                                    const active = columns.includes(col.key);

                                    return (
                                        <DropdownMenuCheckboxItem
                                            key={col.key}
                                            checked={active}
                                            onCheckedChange={() =>
                                                toggle(col.key)
                                            }
                                            disabled={
                                                activeCount === 1 && active
                                            }
                                            className="pl-7"
                                        >
                                            {col.label}
                                        </DropdownMenuCheckboxItem>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
