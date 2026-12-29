export type Category = {
    id: string;
    name: string;
};

export type Department = {
    id_department: string;
    nama_department: string;
};

export type ItemClassification = {
    group_id: string;
    group_name: string | null;
    category_name: string | null;
    path: string | null;
};

export type ItemRecord = {
    id: string;
    code: string;
    name: string;
    brand: string | null;
    model: string | null;
    useful_life_years: number | null;
    category_id: string | null;
    department_id: string | null;
    description: string | null;
    created_at: string;
    category: Category | null;
    department: Department | null;
    classification: ItemClassification | null;
    population_count: number;
    active_units_count: number;
    is_used: boolean;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

export type Filters = {
    search: string;
    sort: string;
    category: string;
    department: string;
    group: string;
    umur: string;
    status: string;
    per_page: number;
};

export type CatalogStats = {
    total_items: number;
    group_count: number;
    classification_nodes: number;
    active_units: number;
    active_locations: number;
    unused_items: number;
};

export type GroupFacet = {
    id: string;
    name: string;
    item_count: number;
};

export type PageProps = {
    items: PaginatedData<ItemRecord>;
    stats: CatalogStats;
    groups: GroupFacet[];
    groups_total: number;
    categories: Category[];
    departments: Department[];
    filters: Filters;
    tenant?: { code: string | number } | null;
};

export type ItemFormData = {
    code: string;
    name: string;
    brand: string;
    model: string;
    useful_life_years: string;
    category_id: string;
    department_id: string;
    description: string;
};

/**
 * Semua prop katalog yang dihitung ulang di server setelah filter, mutasi,
 * atau assign kategori. Daftar ini dipakai pada setiap partial reload Inertia
 * agar state halaman (statistik, facet group, filter aktif) tetap sinkron.
 */
export const CATALOG_PARTIAL_PROPS: string[] = [
    'items',
    'stats',
    'groups',
    'groups_total',
    'categories',
    'departments',
    'filters',
];
