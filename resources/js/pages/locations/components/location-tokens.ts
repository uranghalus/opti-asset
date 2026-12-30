import { numId } from '@/pages/assets/components/figma-tokens';

import type { DepartmentRef, LocationRecord } from './types';

/**
 * Konstanta halaman Master Lokasi & Unit Kerja (frame FigCraft `17398`
 * desktop & `18065` mobile).
 */

export const LOCATION_PARTIAL_PROPS = [
    'locations',
    'departments',
    'departmentOptions',
    'stats',
    'filters',
] as const;

export const SORT_OPTIONS = [
    { value: '', label: 'Terbaru' },
    { value: 'code', label: 'Kode (A–Z)' },
    { value: '-code', label: 'Kode (Z–A)' },
    { value: 'name', label: 'Nama (A–Z)' },
    { value: '-name', label: 'Nama (Z–A)' },
] as const;

export const LOCATION_PLACEHOLDERS = {
    desktop: 'Cari kode, gedung, atau ruangan...',
    mobile: 'Cari kode atau nama ruangan...',
    unit: 'Cari kode atau nama unit kerja...',
} as const;

export { numId };

export function floorRoomLabel(
    location: Pick<LocationRecord, 'floor_zone' | 'name'>,
): string {
    const zone = location.floor_zone?.trim();

    return zone ? `${zone} · ${location.name}` : location.name;
}

export function assetCountLabel(count: number): string {
    return `${numId(count)} Unit`;
}

export function departmentName(
    department: Pick<DepartmentRef, 'nama_department'> | null,
): string {
    return department?.nama_department?.trim() || '—';
}

export function buildingLabel(building: string | null): string {
    return building?.trim() || '—';
}
