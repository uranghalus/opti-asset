import type { PaginatedData, PaginationLink } from '@/pages/items/components/types';

export type { PaginatedData, PaginationLink };

export type ClassificationLevel = 'GROUP' | 'CATEGORY' | 'CLUSTER' | 'SUBCLUSTER';

export type ChainNode = {
    level: ClassificationLevel;
    id: string;
    code: string | null;
    name: string;
};

export type CategoryRecord = {
    id: string;
    name: string;
    code: string | null;
    classification_type: ClassificationLevel | null;
    classification_id: string | null;
    chain: ChainNode[];
    item_count: number;
    created_at: string;
};

export type ClassificationOption = {
    id: string;
    code: string | null;
    name: string;
    asset_group_id?: string;
    asset_category_id?: string;
    asset_cluster_id?: string;
};

export type GroupOption = {
    id: string;
    code: string | null;
    name: string;
};

export type CatalogStats = {
    total_categories: number;
    linked_classification: number;
    used_categories: number;
    unused_categories: number;
    linked_items: number;
};

export type LevelCounts = {
    all: number;
    GROUP: number;
    CATEGORY: number;
    CLUSTER: number;
    SUBCLUSTER: number;
};

export type Filters = {
    search: string;
    sort: string;
    level: string;
    group: string;
    status: string;
    per_page: number;
};

export type GenerateSummary = {
    created: number;
    skipped: number;
    total: number;
};

export type PageProps = {
    categories: PaginatedData<CategoryRecord>;
    stats: CatalogStats;
    level_counts: LevelCounts;
    groups: GroupOption[];
    optionCategories: ClassificationOption[];
    optionClusters: ClassificationOption[];
    optionSubClusters: ClassificationOption[];
    filters: Filters;
    tenant?: { code: string | number } | null;
};

export type CategoryFormData = {
    name: string;
    classification_type: ClassificationLevel | '';
    classification_id: string;
};
