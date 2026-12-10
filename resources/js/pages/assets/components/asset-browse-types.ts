import type { Asset } from './types';

/** Section inventaris per klasifikasi — dipakai desktop & mobile. */
export type GroupSection = {
    key: string;
    name: string;
    count: number;
    percent: number;
    meta: string | null;
    assets: Asset[];
};

export const percentOf = (part: number, total: number): number =>
    total > 0 ? Math.round((part / total) * 1000) / 10 : 0;

/**
 * Kelompokkan aset menurut grup klasifikasi (frame FigCraft: inventaris
 * dikelompokkan per klasifikasi dengan judul, jumlah, dan persentase).
 */
export function groupAssetsByClassification(assets: Asset[]): GroupSection[] {
    const buckets = new Map<string, { name: string; assets: Asset[] }>();

    for (const asset of assets) {
        const key = asset.assetGroup?.id ?? 'unclassified';

        if (!buckets.has(key)) {
            buckets.set(key, {
                name: asset.assetGroup?.name ?? 'Tanpa Klasifikasi',
                assets: [],
            });
        }

        buckets.get(key)!.assets.push(asset);
    }

    const total = assets.length;

    return Array.from(buckets.entries()).map(([key, bucket]) => {
        const clusters = Array.from(
            new Set(
                bucket.assets
                    .map((asset) => asset.assetCategory?.name)
                    .filter(Boolean) as string[],
            ),
        );

        return {
            key,
            name: bucket.name,
            count: bucket.assets.length,
            percent: percentOf(bucket.assets.length, total),
            meta:
                clusters.length > 0
                    ? clusters.length <= 2
                        ? clusters.join(', ')
                        : `${clusters.slice(0, 2).join(', ')} +${clusters.length - 2}`
                    : null,
            assets: bucket.assets,
        };
    });
}