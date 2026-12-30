import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { compactHitArea } from '@/pages/items/components/item-tokens';

import { numId } from './location-tokens';
import type { DepartmentRecord } from './types';

const HEADER_CELL =
    'px-4 py-3 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted uppercase';

function unitName(record: DepartmentRecord): string {
    return record.nama_department?.trim() || '—';
}

function unitCode(record: DepartmentRecord): string {
    return record.kode_department?.trim() || '—';
}

/** Tabel tab Unit Kerja / Divisi desktop — sumber data `tb_department`. */
export function DepartmentTable({
    departments,
    departmentUrlFor,
}: {
    departments: DepartmentRecord[];
    departmentUrlFor: (record: DepartmentRecord) => string;
}) {
    return (
        <div className="overflow-x-auto rounded-[10px] border border-fc-border bg-fc-panel shadow-fc">
            <table className="w-full min-w-[720px] border-collapse text-left">
                <caption className="sr-only">
                    Daftar unit kerja dan divisi existing beserta kode dan jumlah karyawan
                </caption>
                <thead>
                    <tr className="h-[39px] border-b border-fc-border bg-card">
                        <th scope="col" className={cn(HEADER_CELL, 'w-[180px]')}>
                            Kode Unit
                        </th>
                        <th scope="col" className={HEADER_CELL}>
                            Nama Unit Kerja / Divisi
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[180px]')}>
                            Jumlah Karyawan
                        </th>
                        <th scope="col" className={cn(HEADER_CELL, 'w-[130px] text-center')}>
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {departments.map((department) => (
                        <tr
                            key={department.id_department}
                            className="h-[50px] border-t border-fc-border-soft transition-colors duration-150 first:border-t-0 hover:bg-card/60"
                        >
                            <td className="px-4 py-2">
                                <span
                                    title={unitCode(department)}
                                    className="font-mono text-[12px] leading-[18px] font-semibold tracking-[0.1px] text-fc-ink tabular-nums"
                                >
                                    {unitCode(department)}
                                </span>
                            </td>
                            <td className="max-w-[360px] px-4 py-2">
                                <span
                                    title={unitName(department)}
                                    className="block truncate text-[12px] leading-[18px] font-semibold text-fc-ink"
                                >
                                    {unitName(department)}
                                </span>
                            </td>
                            <td className="px-4 py-2 text-[12px] leading-[18px] font-medium text-fc-ink tabular-nums">
                                {numId(department.employees_count ?? 0)} Karyawan
                            </td>
                            <td className="px-4 py-2 text-center">
                                <Link
                                    href={departmentUrlFor(department)}
                                    aria-label={`Lihat unit kerja ${unitName(department)}`}
                                    className={cn(
                                        'inline-flex h-[22px] shrink-0 items-center rounded-md bg-fc-sky-tint px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-sky-deep transition-colors duration-150 outline-none hover:bg-fc-sky/20 focus-visible:ring-2 focus-visible:ring-fc-primary/40',
                                        compactHitArea,
                                    )}
                                >
                                    Lihat
                                    <ChevronRight className="ml-0.5 size-3" aria-hidden="true" />
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** Kartu tab Unit Kerja / Divisi mobile. */
export function DepartmentMobileCards({
    departments,
    departmentUrlFor,
}: {
    departments: DepartmentRecord[];
    departmentUrlFor: (record: DepartmentRecord) => string;
}) {
    return (
        <div role="list" aria-label="Daftar unit kerja" className="flex flex-col gap-2">
            {departments.map((department) => (
                <article
                    key={department.id_department}
                    role="listitem"
                    className="flex flex-col gap-3 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc"
                >
                    <div className="min-w-0">
                        <p className="font-mono text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted tabular-nums">
                            {unitCode(department)}
                        </p>
                        <h3
                            title={unitName(department)}
                            className="mt-1 truncate font-jakarta text-[13px] leading-[18px] font-semibold tracking-[-0.1px] text-fc-ink"
                        >
                            {unitName(department)}
                        </h3>
                        <p className="mt-1 text-[12px] leading-[14px] font-medium tracking-[0.1px] text-fc-ink-muted tabular-nums">
                            {numId(department.employees_count ?? 0)} Karyawan
                        </p>
                    </div>
                    <Link
                        href={departmentUrlFor(department)}
                        aria-label={`Lihat unit kerja ${unitName(department)}`}
                        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg bg-fc-primary-tint px-3 text-[12px] leading-4 font-semibold text-fc-indigo-ink transition-colors duration-150 outline-none hover:bg-fc-primary/15 focus-visible:ring-2 focus-visible:ring-fc-primary/40"
                    >
                        Lihat Unit Kerja
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                </article>
            ))}
        </div>
    );
}
