import { numId } from '@/pages/assets/components/figma-tokens';

import type {
    ActionColumn,
    PermissionGroup,
    RolePermission,
} from './role-types';

export const SYSTEM_ROLE_NAMES = new Set([
    'super-admin',
    'administrator',
    'manager',
    'staff-asset',
    'akunting',
    'guest',
]);

export const ROLE_HINTS: Record<string, string> = {
    'super-admin': 'Akses penuh ke seluruh sistem (bypass)',
    administrator: 'Mengelola seluruh modul dan pengguna',
    manager: 'Mengelola aset, mutasi, dan persetujuan',
    'staff-asset': 'Pencatatan dan peninjauan aset',
    staff: 'Hak akses lihat dasar',
    akunting: 'Peninjauan nilai aset dan penghapusan',
    guest: 'Akses awal sebelum peran ditetapkan',
};

const ROLE_DISPLAY_NAMES: Record<string, string> = {
    'super-admin': 'Super Admin',
    administrator: 'Administrator',
    manager: 'Manager',
    'staff-asset': 'Staf Aset',
    staff: 'Staf',
    akunting: 'Akunting',
    guest: 'Tamu',
};

const GROUP_LABELS: Record<string, string> = {
    audit: 'Audit Trail',
    asset: 'Data Aset',
    'asset.classification': 'Klasifikasi Aset',
    'asset.category': 'Kategori Aset',
    'asset.location': 'Lokasi Aset',
    'asset.transfer': 'Mutasi Aset',
    'asset.disposal': 'Penghapusan Aset',
    'asset.item': 'Barang & Inventaris',
    organization: 'Organisasi',
    department: 'Departemen',
    employee: 'Karyawan & Pengguna',
    role: 'Peran & Hak Akses',
    permission: 'Katalog Izin',
    setting: 'Pengaturan',
    'super-admin': 'Super Admin',
    tenant: 'Tenant',
};

const ACTION_ORDER = [
    'view',
    'create',
    'edit',
    'delete',
    'grant',
    'revoke',
    'manage',
    'switch',
] as const;

const ACTION_LABELS: Record<string, string> = {
    view: 'Lihat',
    create: 'Tambah',
    edit: 'Ubah',
    delete: 'Hapus',
    grant: 'Setujui',
    revoke: 'Cabut',
    manage: 'Kelola',
    switch: 'Ganti',
};

function titleCase(value: string): string {
    return value
        .split(/[-_.\s]+/)
        .filter(Boolean)
        .map((word) => word[0]?.toUpperCase() + word.slice(1))
        .join(' ');
}

export function roleLabel(name: string): string {
    return ROLE_DISPLAY_NAMES[name] ?? titleCase(name);
}

export function roleDescription(name: string): string {
    return ROLE_HINTS[name] ?? 'Peran kustom untuk kebutuhan akses spesifik.';
}

export function isSystemRole(name: string): boolean {
    return SYSTEM_ROLE_NAMES.has(name);
}

export function groupLabel(group: string): string {
    return GROUP_LABELS[group] ?? titleCase(group);
}

export function actionOf(permissionName: string): string {
    const separator = permissionName.lastIndexOf('.');

    return separator === -1
        ? permissionName
        : permissionName.slice(separator + 1);
}

export function actionLabel(action: string): string {
    return ACTION_LABELS[action] ?? titleCase(action);
}

export function collectActionColumns(
    groups: PermissionGroup[],
): ActionColumn[] {
    const present = new Set<string>();

    for (const group of groups) {
        for (const permission of group.permissions) {
            present.add(actionOf(permission.name));
        }
    }

    const ordered = [
        ...ACTION_ORDER.filter((action) => present.has(action)),
        ...[...present]
            .filter((action) => !ACTION_ORDER.includes(action as never))
            .sort((a, b) => a.localeCompare(b)),
    ];

    return ordered.map((action) => ({
        action,
        label: actionLabel(action),
    }));
}

export function groupPermissionMap(
    group: PermissionGroup,
): Map<string, RolePermission> {
    const map = new Map<string, RolePermission>();

    for (const permission of group.permissions) {
        map.set(actionOf(permission.name), permission);
    }

    return map;
}

export function rolePermissionsSignature(
    permissions: RolePermission[],
): string {
    return permissions
        .map((permission) => permission.name)
        .sort()
        .join('|');
}

export function permissionCountLabel(active: number, total: number): string {
    return `${numId(active)} / ${numId(total)}`;
}
