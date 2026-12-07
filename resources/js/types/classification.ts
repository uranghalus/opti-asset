export type ClassificationLevel =
    'group' | 'category' | 'cluster' | 'sub-cluster';

export type ClassificationNode = {
    id: string;
    code: string | null;
    name: string;
    description: string | null;
    classification_type?: string | null;
    notes?: string | null;
    child_count: number;
    asset_count: number;
    asset_code_prefix: string | null;
    is_active: boolean;
    item_count?: number;
    level: ClassificationLevel;
    children?: ClassificationNode[];
};

export type ClassificationFormValues = {
    code: string;
    name: string;
    description: string;
    notes: string;
    classification_type: string;
    asset_code_prefix: string;
    is_active: boolean;
};

export type ClassificationParentOption = {
    id: string;
    label: string;
    classificationType: string | null;
};

export const LEVEL_LABELS: Record<ClassificationLevel, string> = {
    group: 'Golongan Asset',
    category: 'Kategori Asset',
    cluster: 'Cluster Asset',
    'sub-cluster': 'Sub Cluster Asset',
};

export const TIPE_LABELS: Record<string, string> = {
    peralatan: 'Peralatan',
    aktiva_tetap: 'Aktiva Tetap',
};

export const CHILD_LABELS: Record<
    Exclude<ClassificationLevel, 'sub-cluster'>,
    string
> = {
    group: 'kategori',
    category: 'cluster',
    cluster: 'sub cluster',
};
