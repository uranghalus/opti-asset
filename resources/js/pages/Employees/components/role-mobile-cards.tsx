import { Pencil, Save, Trash2 } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import { numId } from './employee-tokens';
import {
    collectActionColumns,
    groupLabel,
    groupPermissionMap,
    isSystemRole,
    roleDescription,
    roleLabel,
    rolePermissionsSignature,
} from './role-tokens';
import type { MatrixRole, PermissionGroup } from './role-types';

/** Panel matriks mobile (frame FigCraft `31687`): kartu info peran + kartu per modul. */
export function RoleMobilePanel({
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
    totalPermissions: number;
}) {
    const readOnly = !canEdit || locked;
    const system = isSystemRole(role.name);
    const displayName = roleLabel(role.name);

    const actionColumns = useMemo(
        () => collectActionColumns(permissionGroups),
        [permissionGroups],
    );

    const groups = useMemo(
        () =>
            permissionGroups.map((group) => ({
                group: group.group,
                permissionsByAction: groupPermissionMap(group),
            })),
        [permissionGroups],
    );

    const changed =
        rolePermissionsSignature(
            [...draft].map((name) => ({ id: 0, name })),
        ) !== rolePermissionsSignature(role.permissions);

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

    return (
        <div className="flex flex-col gap-3 lg:hidden">
            <section
                aria-label={`Peran terpilih ${displayName}`}
                className="flex flex-col gap-2 rounded-[10px] border border-fc-border bg-fc-panel p-3 shadow-fc"
            >
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.2px] text-fc-ink">
                            {displayName}
                        </h2>
                        <p className="mt-0.5 text-[11px] leading-[14px] text-fc-ink-muted">
                            {roleDescription(role.name)}
                        </p>
                    </div>
                    <span
                        className={cn(
                            'inline-flex h-[22px] shrink-0 items-center rounded px-2 text-[11px] leading-[14px] font-semibold',
                            system
                                ? 'bg-fc-primary-tint text-fc-indigo-ink'
                                : 'bg-fc-track text-fc-ink-muted',
                        )}
                    >
                        {system ? 'Sistem' : 'Kustom'}
                    </span>
                </div>

                {!canEdit ? (
                    <p
                        role="note"
                        className="rounded-lg bg-fc-amber-tint px-3 py-2 text-[11px] leading-4 text-fc-amber-deep"
                    >
                        Anda hanya memiliki izin melihat. Matriks izin dalam
                        mode baca saja.
                    </p>
                ) : locked ? (
                    <p
                        role="status"
                        className="rounded-lg bg-fc-amber-tint px-3 py-2 text-[11px] leading-4 text-fc-amber-deep"
                    >
                        Mode baca saja aktif. Semua checkbox dikunci.
                    </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-1.5 border-t border-fc-border-soft pt-2">
                    {canEdit ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={onEditRole}
                            aria-label={`Ubah peran ${displayName}`}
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
                            className="min-h-11 min-w-11 rounded-lg border-fc-border bg-card text-fc-red-ink hover:bg-fc-red-tint"
                        >
                            <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                    ) : null}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-pressed={locked}
                        onClick={onToggleLocked}
                        disabled={!canEdit}
                        className={cn(
                            'min-h-11 rounded-lg border-fc-border bg-card px-3 text-[12px] font-semibold text-fc-ink hover:bg-fc-track',
                            locked &&
                                'border-fc-primary bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary-tint',
                        )}
                    >
                        Baca Saja
                    </Button>
                    <Button
                        type="button"
                        onClick={onSave}
                        disabled={!canEdit || !changed || saving}
                        className="min-h-11 min-w-[140px] flex-1 gap-1.5 rounded-lg bg-fc-primary px-3 text-[13px] font-semibold text-white hover:bg-fc-primary-hover disabled:cursor-not-allowed disabled:opacity-50 dark:text-fc-canvas"
                    >
                        {saving ? (
                            <Spinner className="size-4" />
                        ) : (
                            <Save className="size-4" aria-hidden="true" />
                        )}
                        Simpan Hak Akses
                    </Button>
                </div>
            </section>

            <div className="flex flex-col gap-2">
                {groups.map((group) => (
                    <article
                        key={group.group}
                        className="flex flex-col gap-2 rounded-[10px] border border-fc-border bg-card p-3 shadow-fc"
                    >
                        <h3 className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                            {groupLabel(group.group)}
                        </h3>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                            {actionColumns.map((column) => {
                                const permission =
                                    group.permissionsByAction.get(
                                        column.action,
                                    );

                                if (!permission) {
                                    return null;
                                }

                                return (
                                    <label
                                        key={column.action}
                                        className={cn(
                                            'flex min-h-11 items-center gap-2 text-[12px] leading-4 text-fc-ink',
                                            readOnly
                                                ? 'cursor-not-allowed'
                                                : 'cursor-pointer',
                                        )}
                                    >
                                        <Checkbox
                                            checked={draft.has(permission.name)}
                                            onCheckedChange={() =>
                                                togglePermission(
                                                    permission.name,
                                                )
                                            }
                                            disabled={readOnly}
                                            aria-label={`${groupLabel(group.group)} — ${column.label}`}
                                            className="size-[18px]"
                                        />
                                        {column.label}
                                    </label>
                                );
                            })}
                        </div>
                    </article>
                ))}
            </div>

            <p className="px-1 text-[11px] leading-[14px] text-fc-ink-muted tabular-nums">
                {numId(draft.size)} dari {numId(totalPermissions)} izin aktif
                untuk peran {displayName}
            </p>
        </div>
    );
}
