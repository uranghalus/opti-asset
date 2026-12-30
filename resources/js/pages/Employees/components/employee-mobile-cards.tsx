import { Link } from '@inertiajs/react';

import { cn } from '@/lib/utils';
import { show as showRoute } from '@/routes/tenant/employees';

import {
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

/** Daftar kartu karyawan mobile (frame FigCraft `30357`). */
export function EmployeeMobileCards({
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
        <div
            role="list"
            aria-label="Daftar karyawan"
            className="flex flex-col gap-2"
        >
            {employees.map((employee) => {
                const linked = employee.user !== null;
                const email = accountEmail(employee);

                return (
                    <article
                        key={employee.id_employee}
                        role="listitem"
                        className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-card p-4 shadow-fc"
                    >
                        <div className="flex items-start gap-3">
                            <span
                                aria-hidden="true"
                                className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fc-primary-tint text-[12px] leading-4 font-semibold text-fc-indigo-ink"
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
                            <div className="min-w-0 flex-1">
                                <h3
                                    title={employee.nama_employee}
                                    className="truncate text-[14px] leading-5 font-semibold text-fc-ink"
                                >
                                    {employee.nama_employee}
                                </h3>
                                <p
                                    title={`${employee.nik_employee ?? '—'} • ${positionLabel(employee)}`}
                                    className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted"
                                >
                                    {employee.nik_employee ?? '—'} •{' '}
                                    {positionLabel(employee)}
                                </p>
                                <p
                                    title={divisionLabel(employee)}
                                    className="mt-0.5 truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted"
                                >
                                    {divisionLabel(employee)}
                                </p>
                            </div>
                            <AccountBadge linked={linked} />
                        </div>

                        <div className="rounded-lg bg-fc-panel px-3 py-2">
                            <p className="text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                RELASI AKUN USER
                            </p>
                            <p
                                title={
                                    linked
                                        ? (email ?? 'Email akun belum diisi')
                                        : 'Belum terhubung dengan akun login aplikasi.'
                                }
                                className={cn(
                                    'mt-0.5 truncate text-[12px] leading-4',
                                    linked
                                        ? 'font-medium text-fc-ink'
                                        : 'text-fc-ink-muted',
                                )}
                            >
                                {linked
                                    ? (email ?? 'Email akun belum diisi')
                                    : 'Belum terhubung dengan akun login aplikasi.'}
                            </p>
                            {employee.roles.length > 0 ? (
                                <div className="mt-2 flex flex-wrap items-center gap-1">
                                    {employee.roles.map((role, index) => (
                                        <span
                                            key={role.id}
                                            title={role.name}
                                            className={cn(
                                                'inline-flex h-[22px] max-w-[170px] shrink-0 items-center truncate rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px]',
                                                roleChipTone(index),
                                            )}
                                        >
                                            {role.name}
                                        </span>
                                    ))}
                                    <span className="truncate text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted">
                                        • {tenantName}
                                    </span>
                                </div>
                            ) : null}
                        </div>

                        <div className="flex items-center justify-end gap-1.5 border-t border-fc-border-soft pt-2">
                            <Link
                                href={
                                    showRoute({
                                        tenant: tenantCode,
                                        employee: employee.id_employee,
                                    }).url
                                }
                                aria-label={`Lihat detail ${employee.nama_employee}`}
                                className={cn(
                                    actionPillClass,
                                    'h-8 bg-fc-track px-3 text-[12px] text-fc-ink hover:bg-fc-border-soft',
                                )}
                            >
                                Detail
                            </Link>
                            {canEdit ? (
                                <button
                                    type="button"
                                    onClick={() => onConfigure(employee)}
                                    aria-label={`Konfigurasi peran ${employee.nama_employee}`}
                                    className={cn(
                                        actionPillClass,
                                        'h-8 bg-fc-primary-tint px-3 text-[12px] text-fc-indigo-ink hover:bg-fc-primary/20',
                                    )}
                                >
                                    Konfig Peran
                                </button>
                            ) : null}
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
