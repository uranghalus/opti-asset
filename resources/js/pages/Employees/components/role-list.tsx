import { Plus, Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { compactHitArea } from '@/pages/items/components/item-tokens';

import { numId } from './employee-tokens';
import { isSystemRole, roleDescription, roleLabel } from './role-tokens';
import type { MatrixRole } from './role-types';

/** Panel kiri Daftar Peran (frame FigCraft `31255`). */
export function RoleList({
    roles,
    selectedRoleId,
    search,
    onSearchChange,
    onSelect,
    onCreate,
    canCreate,
    totalPermissions,
    systemCount,
    customCount,
}: {
    roles: MatrixRole[];
    selectedRoleId: number | null;
    search: string;
    onSearchChange: (value: string) => void;
    onSelect: (role: MatrixRole) => void;
    onCreate: () => void;
    canCreate: boolean;
    totalPermissions: number;
    systemCount: number;
    customCount: number;
}) {
    return (
        <aside
            aria-label="Daftar peran"
            className="flex min-h-0 flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc"
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.2px] text-fc-ink">
                        Daftar Peran
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-[14px] font-medium tracking-[0.2px] text-fc-ink-muted">
                        {numId(systemCount)} Sistem + {numId(customCount)}{' '}
                        Kustom
                    </p>
                </div>
                <Button
                    type="button"
                    size="sm"
                    onClick={onCreate}
                    disabled={!canCreate}
                    title={
                        canCreate
                            ? 'Tambah peran kustom'
                            : 'Anda tidak punya akses menambah peran'
                    }
                    className="min-h-11 shrink-0 gap-1.5 rounded-lg bg-fc-primary px-3 text-[12px] font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Tambah
                </Button>
            </div>

            <div className="relative">
                <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fc-ink-muted"
                    aria-hidden="true"
                />
                <Input
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder="Cari peran..."
                    aria-label="Cari peran"
                    className="h-11 rounded-lg border-fc-border bg-card pr-10 pl-9 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                />
                {search ? (
                    <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        aria-label="Bersihkan pencarian peran"
                        className={cn(
                            'absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                            compactHitArea,
                        )}
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                ) : null}
            </div>

            {roles.length === 0 ? (
                <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-fc-border px-3 py-8 text-center">
                    <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                        {search.trim()
                            ? 'Tidak ada peran ditemukan'
                            : 'Belum ada peran'}
                    </p>
                    <p className="text-[11px] leading-4 text-fc-ink-muted">
                        {search.trim()
                            ? 'Coba kata kunci lain untuk mencari peran.'
                            : 'Buat peran pertama untuk mulai mengatur hak akses.'}
                    </p>
                    {search.trim() ? (
                        <button
                            type="button"
                            onClick={() => onSearchChange('')}
                            className="mt-1 inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-fc-border bg-card px-3 text-[12px] font-semibold text-fc-ink transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                        >
                            Hapus pencarian
                        </button>
                    ) : null}
                </div>
            ) : (
                <div
                    aria-label="Daftar peran RBAC"
                    className="flex max-h-[690px] flex-col gap-1 overflow-y-auto pr-0.5"
                >
                    {roles.map((role) => {
                        const selected = role.id === selectedRoleId;
                        const system = isSystemRole(role.name);

                        return (
                            <button
                                key={role.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onSelect(role)}
                                className={cn(
                                    'flex w-full cursor-pointer flex-col gap-1 rounded-[10px] border p-3 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                                    selected
                                        ? 'border-fc-primary bg-fc-primary-tint'
                                        : 'border-fc-border bg-card hover:bg-fc-track/70',
                                )}
                            >
                                <span className="flex items-center justify-between gap-2">
                                    <span
                                        className={cn(
                                            'truncate text-[13px] leading-[18px] font-semibold',
                                            selected
                                                ? 'text-fc-indigo-ink'
                                                : 'text-fc-ink',
                                        )}
                                    >
                                        {roleLabel(role.name)}
                                    </span>
                                    <span
                                        className={cn(
                                            'inline-flex h-4 shrink-0 items-center rounded px-1 text-[11px] leading-[14px] font-semibold',
                                            system
                                                ? 'bg-fc-primary-tint text-fc-indigo-ink'
                                                : 'bg-fc-track text-fc-ink-muted',
                                        )}
                                    >
                                        {system ? 'Sistem' : 'Kustom'}
                                    </span>
                                </span>

                                <span className="line-clamp-2 min-h-7 text-[11px] leading-[14px] text-fc-ink-muted">
                                    {roleDescription(role.name)}
                                </span>

                                <span className="flex items-center justify-between gap-2 pt-1 text-[11px] leading-[14px] font-medium text-fc-ink-muted tabular-nums">
                                    <span className="truncate">
                                        {numId(role.users_count)} Akun terikat
                                    </span>
                                    <span className="shrink-0">
                                        {numId(role.permissions.length)} /{' '}
                                        {numId(totalPermissions)} izin
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </aside>
    );
}
