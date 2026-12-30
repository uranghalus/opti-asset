import type { PaginatedData, PaginationLink } from '@/pages/items/components/types';

export type { PaginatedData, PaginationLink };

export type DepartmentRef = {
    id_department: string;
    kode_department: string | null;
    nama_department: string | null;
};

export type LocationRecord = {
    id: string;
    code: string | null;
    name: string;
    building: string | null;
    floor_zone: string | null;
    department_id: string | null;
    is_active: boolean;
    assets_count: number;
    created_at: string;
    department: DepartmentRef | null;
};

export type DepartmentRecord = {
    id_department: string;
    kode_department: string | null;
    nama_department: string | null;
    employees_count: number;
};

export type DepartmentOption = {
    id_department: string;
    kode_department: string | null;
    nama_department: string | null;
};

export type LocationStats = {
    total_locations: number;
    total_buildings: number;
    total_departments: number;
    mapped_assets: number;
};

export type Filters = {
    tab: 'locations' | 'units';
    search: string;
    sort: string;
    unit_search: string;
};

export type LocationFormData = {
    code: string;
    name: string;
    building: string;
    floor_zone: string;
    department_id: string;
    is_active: boolean;
};

export type PageProps = {
    locations: PaginatedData<LocationRecord>;
    departments: PaginatedData<DepartmentRecord>;
    departmentOptions: DepartmentOption[];
    stats: LocationStats;
    filters: Filters;
    tenant?: {
        code?: string;
        name?: string;
    } | null;
};
