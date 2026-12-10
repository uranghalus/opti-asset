import { Head, Link, usePage } from '@inertiajs/react';
import { Boxes, Landmark, Plus, TriangleAlert, Wrench } from 'lucide-react';
import { FollowUpCard } from '@/components/dashboard/follow-up-card';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { OpnameSummary } from '@/components/dashboard/opname-summary';
import { PriorityList } from '@/components/dashboard/priority-list';
import { num, pct, money } from '@/components/dashboard/register-types';
import type {
    DashboardPageProps,
    NeedsAction,
    Stats,
    WarrantyAlerts,
} from '@/components/dashboard/register-types';
import {
    ClassificationCard,
    ConditionCard,
    LifecycleStatusCard,
} from '@/components/dashboard/summary-cards';
import { WalkthroughBanner } from '@/components/dashboard/walkthrough-banner';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { dashboard } from '@/routes/tenant';
import { index as transfersIndex } from '@/routes/tenant/asset-transfers';
import {
    create as assetsCreate,
    index as assetsIndex,
    labels as assetLabels,
} from '@/routes/tenant/assets';
import { index as auditLogsIndex } from '@/routes/tenant/audit-logs';
import { index as disposalsIndex } from '@/routes/tenant/disposals';

const EMPTY_STATS: Stats = {
    total_assets: 0,
    created_this_month: 0,
    fixed_asset_count: 0,
    equipment_count: 0,
    asset_by_status: { ACT: 0, LOAN: 0, RPR: 0, MUT: 0, DSP: 0 },
    pending_transfers: 0,
    pending_disposals: 0,
};

const EMPTY_NEEDS_ACTION: NeedsAction = {
    rusak_berat: 0,
    warranty_due: 0,
    total: 0,
};

/**
 * Dashboard Operasional Aset — rekonstruksi frame Figcraft
 * "Opti-Asset — Dashboard Desktop (1440px)" & "… Mobile (390px)":
 *
 * 1. banner panduan 4 langkah (indigo/teal/amber/violet),
 * 2. strip KPI: populasi, aktiva tetap, peralatan, perlu tindak lanjut,
 * 3. ringkasan populasi: siklus hidup, kondisi fisik, sebaran klasifikasi,
 * 4. operasional 8+4: tindak lanjut (persetujuan/garansi/pinjaman) + opname,
 * 5. prioritas hari ini (khusus mobile).
 *
 * Semua angka berasal dari payload `DashboardController`. Widget yang belum
 * punya sumber data (sesi stock opname) dirender sebagai empty state jujur —
 * tidak ada angka contoh atau baris palsu.
 */
export default function Dashboard() {
    const pageProps = usePage().props as unknown as Partial<DashboardPageProps>;
    const { can } = useCan();

    const stats = pageProps.stats ?? EMPTY_STATS;
    const conditions = pageProps.condition_breakdown ?? [];
    const classification = pageProps.asset_by_classification ?? [];
    const warranty: WarrantyAlerts | null = pageProps.warranty_alerts ?? null;
    const needsAction = pageProps.needs_action ?? EMPTY_NEEDS_ACTION;
    const pendingTransfers = pageProps.pending_transfer_rows ?? [];
    const loanedAssets = pageProps.loaned_assets ?? [];
    const priorityItems = pageProps.priority_items ?? [];
    const stockOpname = pageProps.stock_opname ?? null;

    const tenantCode = pageProps.tenant?.code ?? null;
    const canCreate = can('asset.create');

    /** Href Wayfinder; null saat tenant tidak aktif (aksi dinonaktifkan). */
    const hrefFor = (
        route: (args: { tenant: string }) => { url: string },
    ): string | null => (tenantCode ? route({ tenant: tenantCode }).url : null);

    const hrefs = {
        assets: hrefFor(assetsIndex),
        labels: hrefFor(assetLabels),
        transfers: hrefFor(transfersIndex),
        auditLogs: hrefFor(auditLogsIndex),
        create: hrefFor(assetsCreate),
        disposals: hrefFor(disposalsIndex),
    };

    const shownCreated = Math.min(stats.created_this_month, stats.total_assets);

    const fixedAssetBookValue = money(
        pageProps.asset_by_type?.find((type) => type.type === 'fixed_asset')
            ?.book_value,
    );

    const hasBookValue =
        fixedAssetBookValue !== null &&
        Number(
            pageProps.asset_by_type?.find((type) => type.type === 'fixed_asset')
                ?.book_value ?? 0,
        ) > 0;

    const needsActionParts: string[] = [];

    if (needsAction.rusak_berat > 0) {
        needsActionParts.push(`${num(needsAction.rusak_berat)} Rusak Berat`);
    }

    if (needsAction.warranty_due > 0) {
        needsActionParts.push(`${num(needsAction.warranty_due)} Garansi`);
    }

    const incidentHref =
        tenantCode && needsAction.total > 0
            ? assetsIndex(
                  { tenant: tenantCode },
                  { query: { condition: 'Rusak Berat' } },
              ).url
            : null;

    const loanedHref = tenantCode
        ? assetsIndex({ tenant: tenantCode }, { query: { status: 'LOAN' } }).url
        : null;

    return (
        <>
            <Head title="Dashboard" />

            <div
                data-print-scope="dashboard"
                className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:gap-6 md:p-6 md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
                {/* Page intro + aksi utama */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="min-w-0 space-y-1">
                        <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                            Dashboard Operasional Aset
                        </h1>
                        <p className="text-[13px] leading-snug text-fc-ink-muted">
                            Ringkasan populasi, status, dan siklus hidup aset
                            organisasi.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canCreate && hrefs.create ? (
                            <Button
                                asChild
                                className="h-9 gap-1.5 rounded-lg bg-fc-primary px-3.5 text-[13px] font-semibold text-white shadow-sm hover:bg-fc-primary-hover dark:text-fc-canvas"
                            >
                                <Link href={hrefs.create}>
                                    <Plus
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                    Tambah Aset
                                </Link>
                            </Button>
                        ) : null}
                        {hrefs.transfers ? (
                            <Button
                                asChild
                                variant="outline"
                                className="h-9 gap-1.5 rounded-lg border-fc-border bg-white px-3.5 text-[13px] font-semibold text-fc-ink hover:bg-fc-track dark:bg-fc-panel"
                            >
                                <Link href={hrefs.transfers}>Lihat Mutasi</Link>
                            </Button>
                        ) : null}
                    </div>
                </div>

                <WalkthroughBanner
                    totalAssets={stats.total_assets}
                    hrefs={hrefs}
                    tenantCode={tenantCode}
                />

                {/* Strip KPI */}
                <section
                    aria-label="Indikator utama aset"
                    className="grid grid-cols-2 gap-3 min-[1366px]:grid-cols-4"
                >
                    <KpiCard
                        label="Total Populasi Aset"
                        value={num(stats.total_assets)}
                        unit="Unit"
                        tone="teal"
                        icon={Boxes}
                        sub={
                            stats.created_this_month > 0
                                ? `+${num(shownCreated)} unit bulan ini`
                                : 'Belum ada penambahan bulan ini'
                        }
                    />
                    <KpiCard
                        label="Aktiva Tetap"
                        value={num(stats.fixed_asset_count)}
                        unit="Unit"
                        tone="indigo"
                        icon={Landmark}
                        sub={
                            hasBookValue && fixedAssetBookValue
                                ? `${pct(stats.fixed_asset_count, stats.total_assets)}% dari total · ${fixedAssetBookValue} nilai buku`
                                : `${pct(stats.fixed_asset_count, stats.total_assets)}% dari total aset`
                        }
                        tooltip="Tipe Aset otomatis dikapitalisasikan sebagai Aktiva Tetap jika melewati ambang batas kapitalisasi organisasi."
                    />
                    <KpiCard
                        label="Peralatan / Perlengkapan"
                        value={num(stats.equipment_count)}
                        unit="Unit"
                        tone="sky"
                        icon={Wrench}
                        sub={`${pct(stats.equipment_count, stats.total_assets)}% dari total aset`}
                        tooltip="Aset operasional non-kapitalisasi yang dicatat sebagai Peralatan."
                    />
                    <KpiCard
                        label="Perlu Tindak Lanjut"
                        value={num(needsAction.total)}
                        unit="Unit"
                        tone="red"
                        icon={TriangleAlert}
                        sub={
                            needsActionParts.length > 0
                                ? needsActionParts.join(' · ')
                                : 'Tidak ada tindak lanjut mendesak'
                        }
                        href={incidentHref}
                        tooltip="Gabungan aset kondisi Rusak Berat dan aset dengan garansi yang sudah lewat atau akan habis dalam 30 hari."
                    />
                </section>

                {/* Ringkasan populasi */}
                <section
                    aria-label="Ringkasan populasi unit aset"
                    className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
                >
                    <LifecycleStatusCard stats={stats} />
                    <ConditionCard
                        breakdown={conditions}
                        total={stats.total_assets}
                    />
                    <ClassificationCard slices={classification} />
                </section>

                {/* Prioritas hari ini — hanya mobile, seperti frame 1348 */}
                <PriorityList
                    className="xl:hidden"
                    items={priorityItems}
                    tenantCode={tenantCode}
                />

                {/* Operasional: tabel tindak lanjut + ringkasan opname */}
                <section
                    aria-label="Rincian operasional aset"
                    className="grid grid-cols-1 gap-3 xl:grid-cols-12"
                >
                    <FollowUpCard
                        className="xl:col-span-8"
                        warranty={warranty}
                        loaned={loanedAssets}
                        pendingTransfers={pendingTransfers}
                        pendingTransferCount={stats.pending_transfers}
                        pendingDisposals={stats.pending_disposals}
                        pendingDisposalsHref={hrefs.disposals}
                        loanedTotal={stats.asset_by_status.LOAN}
                        tenantCode={tenantCode}
                        viewAllHrefs={{
                            persetujuan: hrefs.transfers,
                            garansi: hrefs.assets,
                            peminjaman: loanedHref,
                        }}
                    />
                    <OpnameSummary
                        className="xl:col-span-4"
                        session={stockOpname}
                    />
                </section>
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
