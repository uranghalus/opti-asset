import type {
    PaginatedData,
    PaginationLink,
} from '@/pages/items/components/types';

import type { MatrixRole, PermissionGroup, RoleStats } from './role-types';

export type { PaginatedData, PaginationLink };
export type { MatrixRole, PermissionGroup, RoleStats };

export type RoleOption = {
    id: number;
    name: string;
};

export type DepartmentRef = {
    id_department: string;
    kode_department: string;
    nama_department: string | null;
};

export type DivisionRef = {
    id_division: string;
    kode_division: string | null;
    nama_division: string | null;
};

export type PositionRef = {
    id_position: string;
    kode_position: string | null;
    nama_position: string | null;
};

export type LinkedUser = {
    id: number;
    name: string;
    email: string;
};

export type EmployeeRecord = {
    id_employee: string;
    nik_employee: string | null;
    nama_employee: string;
    email: string | null;
    number: string | null;
    photo_url: string | null;
    id_department: string | null;
    department: DepartmentRef | null;
    division: DivisionRef | null;
    position: PositionRef | null;
    roles: RoleOption[];
    user: LinkedUser | null;
    created_at: string;
};

export type DivisionOption = {
    id_division: string;
    kode_division: string | null;
    nama_division: string | null;
};

export type EmployeeStats = {
    total_employees: number;
    linked_accounts: number;
    unlinked_accounts: number;
    total_roles: number;
};

export type EmployeeFilters = {
    search: string;
    department: string;
    division: string;
    role: string;
    account: string;
    per_page: number;
    tab: 'data' | 'matrix';
    matrix_role: string;
};

export type PageProps = {
    employees: PaginatedData<EmployeeRecord>;
    stats: EmployeeStats;
    departments: DepartmentRef[];
    divisions: DivisionOption[];
    roles: RoleOption[];
    filters: EmployeeFilters;
    roleMatrix?: MatrixRole[];
    permissionGroups?: PermissionGroup[];
    roleStats?: RoleStats;
    tenant?: {
        code?: string | number;
        name?: string;
    } | null;
};

export const EMPLOYEE_PARTIAL_PROPS: string[] = [
    'employees',
    'stats',
    'divisions',
    'roles',
    'filters',
];

export const ROLE_MATRIX_PARTIAL_PROPS: string[] = [
    'roleMatrix',
    'permissionGroups',
    'roleStats',
    'filters',
];
