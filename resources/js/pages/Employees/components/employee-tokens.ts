import { compactHitArea, numId } from '@/pages/items/components/item-tokens';

export { numId };

/** Nilai sentinel Radix Select (item value kosong tidak diizinkan Radix). */
export const ALL = 'all';

export const PER_PAGE_OPTIONS = [8, 16, 32];

export const SEARCH_PLACEHOLDER =
    'Cari NIP, nama karyawan, jabatan, atau email akun...';

export const MOBILE_SEARCH_PLACEHOLDER = 'Cari NIP, nama, atau email...';

export type AccountRelation = '' | 'linked' | 'unlinked' | 'admin_auditor';

export const ACCOUNT_CHIPS: {
    value: AccountRelation;
    label: string;
    mobileLabel?: string;
}[] = [
    { value: '', label: 'Semua' },
    { value: 'linked', label: 'Sudah Punya Akun', mobileLabel: 'Punya Akun' },
    { value: 'unlinked', label: 'Belum Punya Akun' },
    { value: 'admin_auditor', label: 'Admin & Auditor' },
];

export const HEADER_CELL =
    'px-4 py-3 text-left text-[11px] leading-[14px] font-semibold tracking-[0.3px] whitespace-nowrap text-fc-ink-muted uppercase';

export const actionPillClass = [
    'inline-flex h-[22px] shrink-0 cursor-pointer items-center rounded-md px-2 text-[11px] leading-[14px] font-semibold tracking-[0.3px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-primary/40 disabled:cursor-not-allowed disabled:opacity-50',
    compactHitArea,
].join(' ');

export const ROLE_CHIP_TONES = [
    'bg-fc-primary-tint text-fc-indigo-ink',
    'bg-fc-teal-tint text-fc-teal-ink',
    'bg-fc-sky-tint text-fc-sky-deep',
    'bg-fc-violet-tint text-fc-violet-ink',
    'bg-fc-amber-tint text-fc-amber-deep',
    'bg-fc-green-tint text-fc-green-ink',
];

export function roleChipTone(index: number): string {
    return ROLE_CHIP_TONES[index % ROLE_CHIP_TONES.length];
}

export function employeeInitials(name: string): string {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase();
}

type EmployeeRecordForLabel = {
    department: { nama_department: string | null } | null;
    division: { nama_division: string | null } | null;
    position: { nama_position: string | null } | null;
    user: { email: string } | null;
    email: string | null;
};

export function divisionLabel(
    employee: Pick<EmployeeRecordForLabel, 'division' | 'department'>,
): string {
    return (
        employee.division?.nama_division?.trim() ||
        employee.department?.nama_department?.trim() ||
        '—'
    );
}

export function positionLabel(
    employee: Pick<EmployeeRecordForLabel, 'position'>,
): string {
    return employee.position?.nama_position?.trim() || 'Jabatan belum diisi';
}

export function accountEmail(
    employee: Pick<EmployeeRecordForLabel, 'user' | 'email'>,
): string | null {
    return employee.user?.email?.trim() || employee.email?.trim() || null;
}

export function rangeLabel(
    from: number | null,
    to: number | null,
    total: number,
): string {
    if (total > 0 && from !== null && to !== null) {
        return `Menampilkan ${numId(from)}–${numId(to)} dari ${numId(total)} karyawan`;
    }

    return `Menampilkan 0 dari ${numId(total)} karyawan`;
}
