import { Head, usePage } from '@inertiajs/react';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { InventoryHero } from '@/components/dashboard/inventory-hero';
import type {
    DashboardPageProps,
    Stats,
} from '@/components/dashboard/register-types';
import { StatusConditionCard } from '@/components/dashboard/status-condition-card';
import { WalkthroughBanner } from '@/components/dashboard/walkthrough-banner';
import { WorkspaceTable } from '@/components/dashboard/workspace-table';
import { dashboard } from '@/routes/tenant';
import { index as transfersIndex } from '@/routes/tenant/asset-transfers';
import {
    index as assetsIndex,
    labels as assetLabels,
} from '@/routes/tenant/assets';
import { index as auditLogsIndex } from '@/routes/tenant/audit-logs';

const EMPTY_STATS: Stats = {
    total_assets: 0,
    asset_by_status: { ACT: 0, LOAN: 0, RPR: 0, MUT: 0, DSP: 0 },
    pending_transfers: 0,
    pending_disposals: 0,
};

/**
 * Dashboard Operasional Aset — rekonstruksi komposisi screen Stitch
 * `c5da5db3…`:
 *
 * 1. banner walkthrough "Panduan Mulai Cepat" (4 langkah),
 * 2. bento hero: kartu gelap total inventaris + matriks metrik 2×2,
 * 3. telemetri: siklus status & kondisi fisik (7/12) + audit trail (5/12),
 * 4. panel workspace: tab garansi / peminjaman / persetujuan mutasi + tabel.
 *
 * Semua angka berasal dari payload `DashboardController`; dataset yang belum
 * tersedia di backend (tenggat peminjaman, jadwal servis, sesi opname)
 * dirender sebagai catatan netral atau empty state — tidak ada angka contoh.
 * Shell sidebar/header tetap milik aplikasi, jadi konten dimulai dari banner
 * seperti pada screen acuan.
 */
export default function Dashboard() {
    const pageProps = usePage().props as unknown as Partial<DashboardPageProps>;

    const stats = pageProps.stats ?? EMPTY_STATS;
    const conditions = pageProps.condition_breakdown ?? [];
    const assetByType = pageProps.asset_by_type ?? [];
    const warranty = pageProps.warranty_alerts ?? null;
    const pendingTransfers = pageProps.pending_transfer_rows ?? [];
    const recentActivity = pageProps.recent_activity ?? [];
    const integrityScore = pageProps.integrity_score ?? 0;

    const tenantCode = pageProps.tenant?.code ?? null;

    /** Href Wayfinder; null saat tenant tidak aktif (aksi dinonaktifkan). */
    const hrefFor = (route: (args: { tenant: string }) => { url: string }) =>
        tenantCode ? route({ tenant: tenantCode }).url : null;

    const hrefs = {
        assets: hrefFor(assetsIndex),
        labels: hrefFor(assetLabels),
        transfers: hrefFor(transfersIndex),
        auditLogs: hrefFor(auditLogsIndex),
    };

    return (
        <>
            <Head title="Dashboard" />

            <div
                data-print-scope="dashboard"
                className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:gap-5 md:p-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
                <h1 className="sr-only">Dashboard Operasional Aset</h1>

                <WalkthroughBanner
                    totalAssets={stats.total_assets}
                    integrityScore={integrityScore}
                    hrefs={hrefs}
                />

                <InventoryHero
                    stats={stats}
                    assetByType={assetByType}
                    integrityScore={integrityScore}
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <StatusConditionCard
                        stats={stats}
                        conditions={conditions}
                        className="lg:col-span-7"
                    />

                    <ActivityFeed
                        entries={recentActivity}
                        href={hrefs.auditLogs}
                        className="lg:col-span-5"
                    />
                </div>

                <WorkspaceTable
                    warranty={warranty}
                    pendingTransfers={pendingTransfers}
                    pendingTransferCount={stats.pending_transfers}
                    hrefs={hrefs}
                />
            </div>
        </>
    );
}

Dashboard.layout = (props: { tenant?: { code: string } | null }) => ({
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: props.tenant?.code
                ? dashboard({ tenant: props.tenant.code }).url
                : '/',
        },
    ],
});
