export type RolePermission = {
    id: number;
    name: string;
};

export type PermissionGroup = {
    group: string;
    permissions: RolePermission[];
};

export type MatrixRole = {
    id: number;
    name: string;
    permissions: RolePermission[];
    users_count: number;
    created_at?: string;
    updated_at?: string;
};

export type RoleStats = {
    total_roles: number;
    protected_modules: number;
    total_permissions: number;
    linked_accounts: number;
};

export type ActionColumn = {
    action: string;
    label: string;
};
