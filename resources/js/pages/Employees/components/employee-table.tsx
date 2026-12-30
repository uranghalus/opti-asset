import { Link } from '@inertiajs/react';

import { cn } from '@/lib/utils';
import { show as showRoute } from '@/routes/tenant/employees';

import {
    HEADER_CELL,
    accountEmail,
    actionPillClass,
    divisionLabel,
    employeeInitials,
    positionLabel,
    roleChipTone,
} from './employee-tokens';
import type { EmployeeRecord } from './types';

function AccountBadge({ linked }: { linked: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex h-[22px] shrink-0 items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                linked
                    ? 'bg-fc-green-tint text-fc-green-ink'
                    : 'bg-fc-amber-tint text-fc-amber-deep',
            )}
        >
            {linked ? 'Terhubung' : 'Belum Punya Akun'}
        </span>
    );
}

function EmployeeAvatar({ employee }: { employee: EmployeeRecord }) {
    return (
        <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fc-primary-tint text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-indigo-ink"
        >
            {employee.photo_url ? (
                <img
                    src={employee.photo_url}
                    alt=""
                    className="size-full object-cover"
                />
            ) : (
                employeeInitials(employee.nama_employee)
            )}
        </span>
    );
}

/** Tabel direktori karyawan desktop (frame FigCraft `30587`). */
export function EmployeeTable({
    employees,
    tenantCode,
    tenantName,
    canEdit,
    onConfigure,
}: {
    employees: EmployeeRecord[];
    tenantCode: string | number;
    tenantName: string;
    canEdit: boolean;
    onConfigure: (employee: EmployeeRecord) => void;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
                <caption className="sr-only">
                    Direktori karyawan beserta divisi, jabatan, relasi akun
                    user, peran RBAC, dan tenant
                </caption>
                <thead>
                    <tr className="h-[41px] bg-card">
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[230px]')}
                        >
                            Karyawan
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[200px]')}
                        >
                            Divisi &amp; Jabatan
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[230px]')}
                        >
                            Relasi Akun User
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Peran &amp; Tenant
                        </th>
                        <th
                            scope="col"
                            className={cn(HEADER_CELL, 'w-[168px] text-right')}
                        >
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {employees.map((employee) => {
                        const linked = employee.user !== null;
                        const email = accountEmail(employee);

                        return (
                            <tr
                                key={employee.id_employee}
                                className="h-[64px] border-t border-fc-border-soft transition-colors duration-150 hover:bg-fc-panel/70"
                            >
                                <td className="px-4 py-2">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <EmployeeAvatar employee={employee} />
                                        <div className="min-w-0">
                                            <p
                                                title={employee.nama_employee}
                                                className="truncate text-[13px] leading-[18px] font-semibold text-fc-ink"
                                            >
                                                {employee.nama_employee}
                                            </p>
                                            <p
                                                title={
                                                    employee.nik_employee ?? '-'
                                                }
                                                className="truncate font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted"
                                            >
                                                {employee.nik_employee ?? '—'}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-2">
                                    <p
                                        title={positionLabel(employee)}
                                        className={cn(
                                            'truncate text-[13px] leading-[18px]',
                                            employee.position?.nama_position
                                                ? 'font-medium text-fc-ink'
                                                : 'text-fc-ink-muted',
                                        )}
                                    >
                                        {positionLabel(employee)}
                                    </p>
                                    <p
                                        title={divisionLabel(employee)}
                                        className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted"
                                    >
                                        {divisionLabel(employee)}
                                    </p>
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex min-w-0 flex-col items-start gap-1">
                                        <AccountBadge linked={linked} />
                                        <span
                                            title={
                                                email ??
                                                'Belum terhubung dengan akun login aplikasi.'
                                            }
                                            className={cn(
                                                'max-w-full truncate text-[12px] leading-4',
                                                linked
                                                    ? 'font-medium text-fc-ink-muted'
                                                    : 'text-fc-ink-muted',
                                            )}
                                        >
                                            {linked
                                                ? (email ??
                                                  'Email akun belum diisi')
                                                : 'Belum ada relasi user_id'}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-4 py-2">
                                    {employee.roles.length > 0 ? (
                                        <div className="flex min-w-0 flex-col gap-1">
                                            <div className="flex flex-wrap items-center gap-1">
                                                {employee.roles.map(
                                                    (role, index) => (
                                                        <span
                                                            key={role.id}
                                                            title={role.name}
                                                            className={cn(
                                                                'inline-flex h-[22px] max-w-[170px] shrink-0 items-center truncate rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                                                roleChipTone(
                                                                    index,
                                                                ),
                                                            )}
                                                        >
                                                            {role.name}
                                                        </span>
                                                    ),
                                                )}
                                            </div>
                                            <span
                                                title={tenantName}
                                                className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted"
                                            >
                                                {tenantName}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-[12px] text-fc-ink-muted">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-2">
                                    <div className="flex items-center justify-end gap-1.5">
                                        <Link
                                            href={
                                                showRoute({
                                                    tenant: tenantCode,
                                                    employee:
                                                        employee.id_employee,
                                                }).url
                                            }
                                            aria-label={`Lihat detail ${employee.nama_employee}`}
                                            className={cn(
                                                actionPillClass,
                                                'bg-fc-track text-fc-ink hover:bg-fc-border-soft',
                                            )}
                                        >
                                            Detail
                                        </Link>
                                        {canEdit ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onConfigure(employee)
                                                }
                                                aria-label={`Konfigurasi peran ${employee.nama_employee}`}
                                                className={cn(
                                                    actionPillClass,
                                                    'bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary/20',
                                                )}
                                            >
                                                Konfig Peran
                                            </button>
                                        ) : null}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
