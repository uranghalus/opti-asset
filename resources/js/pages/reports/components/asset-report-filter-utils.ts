export type ReportFilterState = Record<
    string,
    string | string[] | null | undefined
>;

export type ReportFilterParams = Record<string, string | string[]>;

/** Apakah nilai filter benar-benar terisi (bukan kosong/null/array kosong). */
export function hasFilterValue(
    value: string | string[] | null | undefined,
): boolean {
    if (value === '' || value === null || value === undefined) {
        return false;
    }

    return !(Array.isArray(value) && value.length === 0);
}

/** Jumlah filter aktif pada state (draft maupun yang sudah diterapkan). */
export function countActiveFilters(state: ReportFilterState): number {
    return Object.values(state).filter(hasFilterValue).length;
}

/** Bentuk parameter query dari state filter, membuang nilai kosong. */
export function buildFilterParams(
    state: ReportFilterState,
): ReportFilterParams {
    const params: ReportFilterParams = {};

    Object.entries(state).forEach(([key, value]) => {
        if (!hasFilterValue(value)) {
            return;
        }

        if (Array.isArray(value)) {
            if (value.length > 0) {
                params[key] = value;
            }

            return;
        }

        params[key] = value as string;
    });

    return params;
}

/** Serialisasi state untuk membandingkan draft vs filter yang diterapkan. */
export function normalizeFilterState(state: ReportFilterState): string {
    const entries: Record<string, string> = {};

    Object.entries(state).forEach(([key, value]) => {
        if (!hasFilterValue(value)) {
            return;
        }

        if (Array.isArray(value)) {
            entries[key] = [...value].sort().join(',');
        } else {
            entries[key] = String(value);
        }
    });

    return Object.keys(entries)
        .sort()
        .map((key) => `${key}=${entries[key]}`)
        .join('&');
}
