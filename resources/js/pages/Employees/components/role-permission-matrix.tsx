import { Link } from '@inertiajs/react';
import { Pencil, Save, Search, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { compactHitArea } from '@/pages/items/components/item-tokens';
import { index as employeesIndexRoute } from '@/routes/tenant/employees';

import { numId } from './employee-tokens';
import {
    collectActionColumns,
    groupLabel,
    groupPermissionMap,
    isSystemRole,
    roleDescription,
    roleLabel,
} from './role-tokens';
import type { MatrixRole, PermissionGroup } from './role-types';

/** Panel kanan matriks izin desktop (frame FigCraft `31376`–`31679`). */
export function RolePermissionMatrix({
    role,
    permissionGroups,
    draft,
    onDraftChange,
    locked,
    onToggleLocked,
    canEdit,
    canDelete,
    saving,
    onSave,
    onEditRole,
    onDeleteRole,
    tenantCode,
    totalPermissions,
}: {
    role: MatrixRole;
    permissionGroups: PermissionGroup[];
    draft: Set<string>;
    onDraftChange: (next: Set<string>) => void;
    locked: boolean;
    onToggleLocked: () => void;
    canEdit: boolean;
    canDelete: boolean;
    saving: boolean;
    onSave: () => void;
    onEditRole: () => void;
    onDeleteRole: () => void;
    tenantCode: string | number;
    totalPermissions: number;
}) {
    const [moduleQuery, setModuleQuery] = useState('');
    const readOnly = !canEdit || locked;

    const actionColumns = useMemo(
        () => collectActionColumns(permissionGroups),
        [permissionGroups],
    );

    const filteredGroups = useMemo(() => {
        const query = moduleQuery.trim().toLowerCase();

        return permissionGroups
            .filter((group) => {
                if (!query) {
                    return true;
                }

                const label = groupLabel(group.group).toLowerCase();

                return (
                    label.includes(query) ||
                    group.group.toLowerCase().includes(query) ||
                    group.permissions.some((permission) =>
                        permission.name.toLowerCase().includes(query),
                    )
                );
            })
            .map((group) => ({
                group: group.group,
                permissionsByAction: groupPermissionMap(group),
                permissions: group.permissions,
            }));
    }, [moduleQuery, permissionGroups]);

    const visiblePermissionNames = useMemo(
        () =>
            filteredGroups.flatMap((group) =>
                group.permissions.map((permission) => permission.name),
            ),
        [filteredGroups],
    );
    const visibleSelectedCount = visiblePermissionNames.filter((name) =>
        draft.has(name),
    ).length;

    const rolePermissionNames = role.permissions.map(
        (permission) => permission.name,
    );
    const changed =
        draft.size !== rolePermissionNames.length ||
        rolePermissionNames.some((name) => !draft.has(name));

    const togglePermission = (name: string) => {
        if (readOnly) {
            return;
        }

        const next = new Set(draft);

        if (next.has(name)) {
            next.delete(name);
        } else {
            next.add(name);
        }

        onDraftChange(next);
    };

    const selectVisible = () => {
        if (readOnly) {
            return;
        }

        onDraftChange(new Set([...draft, ...visiblePermissionNames]));
    };

    const clearVisible = () => {
        if (readOnly) {
            return;
        }

        const visible = new Set(visiblePermissionNames);
        const next = new Set([...draft].filter((name) => !visible.has(name)));

        onDraftChange(next);
    };

    const system = isSystemRole(role.name);
    const displayName = roleLabel(role.name);
    const employeesLink = employeesIndexRoute(
        { tenant: tenantCode },
        { query: { role: role.name } },
    ).url;

    const toolbarButtonClass =
        'min-h-9 rounded-lg border-fc-border bg-fc-panel px-3 text-[12px] font-semibold text-fc-ink hover:bg-fc-track';

    return (
        <section
            aria-label={`Matriks izin peran ${displayName}`}
            className="flex min-w-0 flex-col overflow-hidden rounded-[10px] border border-fc-border bg-card shadow-fc"
        >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-fc-border-soft p-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.2px] text-fc-ink">
                            {displayName}
                        </h2>
                        <span
                            className={cn(
                                'inline-flex h-[18px] items-center rounded px-2 text-[11px] leading-[14px] font-semibold',
                                system
                                    ? 'bg-fc-primary-tint text-fc-indigo-ink'
                                    : 'bg-fc-track text-fc-ink-muted',
                            )}
                        >
                            {system ? 'Sistem' : 'Kustom'}
                        </span>
                    </div>
                    <p className="mt-1 text-[12px] leading-4 text-fc-ink-muted">
                        {roleDescription(role.name)}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    {canEdit ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={onEditRole}
                            aria-label={`Ubah peran ${displayName}`}
                            title="Ubah nama peran"
                            className="min-h-11 min-w-11 rounded-lg border-fc-border bg-card text-fc-ink hover:bg-fc-track"
                        >
                            <Pencil className="size-4" aria-hidden="true" />
                        </Button>
                    ) : null}
                    {canDelete && role.name !== 'super-admin' ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={onDeleteRole}
                            aria-label={`Hapus peran ${displayName}`}
                            title="Hapus peran"
                            className="min-h-11 min-w-11 rounded-lg border-fc-border bg-card text-fc-red-ink hover:bg-fc-red-tint"
                        >
                            <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                    ) : null}
                    <Button
                        type="button"
                        onClick={onSave}
                        disabled={!canEdit || !changed || saving}
                        className="min-h-11 gap-1.5 rounded-lg bg-fc-primary px-3 text-[13px] font-semibold text-white hover:bg-fc-primary-hover disabled:cursor-not-allowed disabled:opacity-50 dark:text-fc-canvas"
                    >
                        {saving ? (
                            <Spinner className="size-4" />
                        ) : (
                            <Save className="size-4" aria-hidden="true" />
                        )}
                        Simpan Hak Akses
                    </Button>
                </div>
            </div>

            {!canEdit ? (
                <p
                    role="note"
                    className="mx-4 mt-3 rounded-lg bg-fc-amber-tint px-3 py-2 text-[12px] leading-4 text-fc-amber-deep"
                >
                    Anda hanya memiliki izin melihat. Matriks izin dalam mode
                    baca saja dan tidak dapat diubah.
                </p>
            ) : locked ? (
                <p
                    role="status"
                    className="mx-4 mt-3 rounded-lg bg-fc-amber-tint px-3 py-2 text-[12px] leading-4 text-fc-amber-deep"
                >
                    Mode baca saja aktif. Semua checkbox dikunci sampai mode
                    dimatikan.
                </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fc-border-soft px-4 py-3">
                <div className="relative min-w-[220px] flex-1 sm:max-w-[280px]">
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fc-ink-muted"
                        aria-hidden="true"
                    />
                    <Input
                        value={moduleQuery}
                        onChange={(event) => setModuleQuery(event.target.value)}
                        placeholder="Filter nama modul..."
                        aria-label="Filter nama modul"
                        className="h-9 rounded-lg border-fc-border bg-fc-panel pl-9 text-[13px] text-fc-ink placeholder:text-fc-ink-muted focus-visible:border-fc-primary focus-visible:ring-fc-primary/30"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={selectVisible}
                        disabled={
                            readOnly ||
                            visiblePermissionNames.length === 0 ||
                            visibleSelectedCount ===
                                visiblePermissionNames.length
                        }
                        className={cn(toolbarButtonClass, compactHitArea)}
                    >
                        Pilih Semua
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-pressed={locked}
                        onClick={onToggleLocked}
                        disabled={!canEdit}
                        className={cn(
                            toolbarButtonClass,
                            compactHitArea,
                            locked &&
                                'border-fc-primary bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary-tint',
                        )}
                    >
                        Mode Baca Saja
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={clearVisible}
                        disabled={readOnly || visibleSelectedCount === 0}
                        className={cn(toolbarButtonClass, compactHitArea)}
                    >
                        Kosongkan
                    </Button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                    <caption className="sr-only">
                        Matriks izin untuk peran {displayName}
                    </caption>
                    <thead>
                        <tr className="border-b border-fc-border-soft bg-card">
                            <th
                                scope="col"
                                className="px-4 py-3 text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink uppercase"
                            >
                                Modul Aplikasi
                            </th>
                            {actionColumns.map((column) => (
                                <th
                                    key={column.action}
                                    scope="col"
                                    className="px-2 py-3 text-center text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink uppercase"
                                >
                                    {column.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredGroups.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={actionColumns.length + 1}
                                    className="px-4 py-10 text-center text-[13px] text-fc-ink-muted"
                                >
                                    Tidak ada modul yang cocok dengan filter
                                    &ldquo;{moduleQuery.trim()}&rdquo;.
                                </td>
                            </tr>
                        ) : (
                            filteredGroups.map((group) => (
                                <tr
                                    key={group.group}
                                    className="border-b border-fc-border-soft last:border-b-0"
                                >
                                    <th
                                        scope="row"
                                        className="px-4 py-3 text-left align-middle font-normal"
                                    >
                                        <span className="block text-[13px] leading-[18px] font-semibold text-fc-ink">
                                            {groupLabel(group.group)}
                                        </span>
                                        <span className="mt-0.5 block text-[11px] leading-[14px] text-fc-ink-muted">
                                            {group.group}
                                        </span>
                                    </th>
                                    {actionColumns.map((column) => {
                                        const permission =
                                            group.permissionsByAction.get(
                                                column.action,
                                            );

                                        if (!permission) {
                                            return (
                                                <td
                                                    key={column.action}
                                                    className="px-2 py-3 text-center align-middle"
                                                >
                                                    <span className="sr-only">
                                                        Tidak tersedia
                                                    </span>
                                                </td>
                                            );
                                        }

                                        return (
                                            <td
                                                key={column.action}
                                                className="px-2 py-3 text-center align-middle"
                                            >
                                                <label
                                                    className={cn(
                                                        'inline-flex min-h-11 min-w-11 items-center justify-center',
                                                        readOnly
                                                            ? 'cursor-not-allowed'
                                                            : 'cursor-pointer',
                                                    )}
                                                >
                                                    <Checkbox
                                                        checked={draft.has(
                                                            permission.name,
                                                        )}
                                                        onCheckedChange={() =>
                                                            togglePermission(
                                                                permission.name,
                                                            )
                                                        }
                                                        disabled={readOnly}
                                                        aria-label={`${groupLabel(group.group)} — ${column.label}`}
                                                        className="size-[18px]"
                                                    />
                                                </label>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fc-border-soft px-4 py-3">
                <p className="text-[12px] leading-4 text-fc-ink-muted tabular-nums">
                    {numId(draft.size)} dari {numId(totalPermissions)} izin
                    aktif untuk peran {displayName}
                </p>
                <Link
                    href={employeesLink}
                    className="inline-flex min-h-11 items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-fc-sky-deep transition-colors duration-150 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                >
                    <Users className="size-4" aria-hidden="true" />
                    Lihat Karyawan dengan Peran Ini
                </Link>
            </div>
        </section>
    );
}
