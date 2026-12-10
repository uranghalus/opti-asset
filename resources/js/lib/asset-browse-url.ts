/**
 * Susun URL daftar aset dari filter aktif — dipakai halaman Data Aset
 * (desktop & mobile) supaya URL, ekspor, dan paginasi memakai parameter yang
 * sama persis (tidak ada filter tersembunyi).
 */
export function buildBrowseQuery(params: {
    level?: string;
    node?: string;
    search?: string;
    status?: string;
    assetType?: string;
    department?: string;
    condition?: string;
    location?: string;
    preset?: string;
    page?: number;
}): Record<string, string> {
    const query: Record<string, string> = {};

    if (params.level) {
        query.level = params.level;
    }

    if (params.node) {
        query.node = params.node;
    }

    if (params.search?.trim()) {
        query.search = params.search.trim();
    }

    if (params.status) {
        query.status = params.status;
    }

    if (params.assetType) {
        query.asset_type = params.assetType;
    }

    if (params.department) {
        query.department = params.department;
    }

    if (params.condition) {
        query.condition = params.condition;
    }

    if (params.location) {
        query.location = params.location;
    }

    if (params.preset && params.preset !== 'all') {
        query.preset = params.preset;
    }

    if (params.page && params.page > 1) {
        query.page = String(params.page);
    }

    return query;
}
