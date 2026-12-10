import { Link } from '@inertiajs/react';
import { ArrowRight, ClipboardList, Inbox } from 'lucide-react';
import { useState } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { show as transferShow } from '@/routes/tenant/asset-transfers';
import { show as assetShow } from '@/routes/tenant/assets';
import { dueDate, num } from './register-types';
import type {
    LoanedAsset,
    PendingTransferRow,
    WarrantyAlerts,
} from './register-types';

type RowTone = 'red' | 'amber' | 'sky';

const STATUS_TONE: Record<RowTone, string> = {
    red: 'border-fc-red/20 bg-fc-red-tint text-fc-red-ink',
    amber: 'border-fc-amber/20 bg-fc-amber-tint text-fc-amber',
    sky: 'border-fc-sky/20 bg-fc-sky-tint text-fc-sky-ink',
};

type FollowUpRow = {
    key: string;
    kode: string;
    name: string;
    sub?: string | null;
    meta: string;
    note?: string | null;
    status: string;
    tone: RowTone;
    href: string | null;
};

type FollowUpTab = 'persetujuan' | 'garansi' | 'peminjaman';

function StatusPill({ row }: { row: FollowUpRow }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
                STATUS_TONE[row.tone],
            )}
        >
            {row.status}
        </span>
    );
}

function DetailLink({ href }: { href: string | null }) {
    if (!href) {
        return <span className="text-[12px] text-fc-ink-muted">—</span>;
    }

    return (
        <Link
            href={href}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-fc-primary hover:underline"
        >
            Detail
            <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
    );
}

function EmptyState({ title, label }: { title: string; label: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-fc-track text-fc-ink-muted">
                <Inbox aria-hidden="true" className="size-5" />
            </span>
            <p className="text-[13px] font-semibold text-fc-ink">{title}</p>
            <p className="max-w-xs text-[12px] leading-snug text-fc-ink-muted">
                {label}
            </p>
        </div>
    );
}

function FollowUpCards({ rows }: { rows: FollowUpRow[] }) {
    return (
        <ul className="divide-y divide-fc-border-soft sm:hidden">
            {rows.map((row) => (
                <li key={row.key} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium text-fc-ink-muted">
                            {row.kode}
                        </span>
                        <StatusPill row={row} />
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-fc-ink">
                        {row.name}
                    </p>
                    {row.sub ? (
                        <p className="text-[11px] text-fc-ink-muted">
                            {row.sub}
                        </p>
                    ) : null}
                    <div className="mt-1 flex items-end justify-between gap-3">
                        <span className="min-w-0">
                            <span className="block truncate text-[12px] text-fc-ink-muted">
                                {row.meta}
                            </span>
                            {row.note ? (
                                <span className="block truncate text-[11px] text-fc-ink-muted">
                                    {row.note}
                                </span>
                            ) : null}
                        </span>
                        <span className="shrink-0">
                            <DetailLink href={row.href} />
                        </span>
                    </div>
                </li>
            ))}
        </ul>
    );
}

function FollowUpTable({
    rows,
    emptyTitle,
    emptyLabel,
}: {
    rows: FollowUpRow[];
    emptyTitle: string;
    emptyLabel: string;
}) {
    if (rows.length === 0) {
        return <EmptyState title={emptyTitle} label={emptyLabel} />;
    }

    return (
        <>
            <FollowUpCards rows={rows} />
            <div className="hidden sm:block">
                <Table>
                    <TableHeader>
                        <TableRow className="border-fc-border hover:bg-transparent">
                            <TableHead className="h-9 pl-4 text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                                Kode Aset
                            </TableHead>
                            <TableHead className="h-9 text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                                Nama Aset
                            </TableHead>
                            <TableHead className="h-9 text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                                Lokasi / PIC
                            </TableHead>
                            <TableHead className="h-9 text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                                Status
                            </TableHead>
                            <TableHead className="h-9 pr-4 text-right text-[11px] font-semibold tracking-wide text-fc-ink-muted uppercase">
                                Aksi
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow
                                key={row.key}
                                className="border-fc-border-soft hover:bg-fc-track/60"
                            >
                                <TableCell className="pl-4 font-mono text-[11px] font-medium text-fc-ink-muted">
                                    {row.kode}
                                </TableCell>
                                <TableCell className="whitespace-normal">
                                    <span className="block max-w-[16rem] truncate text-[13px] font-medium text-fc-ink">
                                        {row.name}
                                    </span>
                                    {row.sub ? (
                                        <span className="block max-w-[16rem] truncate text-[11px] text-fc-ink-muted">
                                            {row.sub}
                                        </span>
                                    ) : null}
                                </TableCell>
                                <TableCell className="whitespace-normal">
                                    <span className="block max-w-[14rem] truncate text-[13px] text-fc-ink-muted">
                                        {row.meta}
                                    </span>
                                    {row.note ? (
                                        <span className="block max-w-[14rem] truncate text-[11px] text-fc-ink-muted">
                                            {row.note}
                                        </span>
                                    ) : null}
                                </TableCell>
                                <TableCell>
                                    <StatusPill row={row} />
                                </TableCell>
                                <TableCell className="pr-4 text-right">
                                    <DetailLink href={row.href} />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}

function CountBadge({ value }: { value: number }) {
    if (value <= 0) {
        return null;
    }

    return (
        <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-fc-track px-1.5 py-0.5 font-mono text-[11px] font-semibold text-fc-ink-muted tabular-nums">
            {num(value)}
        </span>
    );
}

const TAB_TRIGGER =
    'min-h-9 flex-none rounded-md px-2.5 py-1.5 text-[12px] font-semibold text-fc-ink-muted data-[state=active]:bg-white data-[state=active]:text-fc-ink data-[state=active]:shadow-sm dark:data-[state=active]:bg-fc-panel';

export function FollowUpCard({
    warranty,
    loaned,
    pendingTransfers,
    pendingTransferCount,
    pendingDisposals,
    loanedTotal,
    pendingDisposalsHref,
    tenantCode,
    viewAllHrefs,
    className,
}: {
    warranty: WarrantyAlerts | null;
    loaned: LoanedAsset[];
    pendingTransfers: PendingTransferRow[];
    pendingTransferCount: number;
    pendingDisposals: number;
    loanedTotal: number;
    pendingDisposalsHref: string | null;
    tenantCode: string | null;
    viewAllHrefs: Record<FollowUpTab, string | null>;
    className?: string;
}) {
    const initialTab: FollowUpTab =
        pendingTransferCount > 0
            ? 'persetujuan'
            : (warranty?.expiring_30 ?? 0) > 0
              ? 'garansi'
              : loanedTotal > 0
                ? 'peminjaman'
                : 'persetujuan';

    const [tab, setTab] = useState<FollowUpTab>(initialTab);

    const pendingRows: FollowUpRow[] = pendingTransfers
        .slice(0, 5)
        .map((row) => ({
            key: `transfer-${row.id}`,
            kode: row.asset_kode,
            name: row.asset_name ?? 'Tanpa nama',
            meta: `${row.from} → ${row.to}`,
            note: `Diajukan ${dueDate(row.date)}`,
            status: 'Menunggu',
            tone: 'amber',
            href: tenantCode
                ? transferShow({
                      tenant: tenantCode,
                      assetTransfer: row.id,
                  }).url
                : null,
        }));

    const warrantyRows: FollowUpRow[] = (warranty?.assets ?? [])
        .slice(0, 5)
        .map((asset) => ({
            key: `warranty-${asset.id}`,
            kode: asset.kode_asset ?? '—',
            name: asset.name ?? 'Tanpa nama',
            meta: asset.location ?? 'Lokasi belum diisi',
            note: `Garansi s.d. ${dueDate(asset.warranty_expire)}`,
            status:
                asset.days_until < 0
                    ? `Lewat ${Math.abs(asset.days_until)} hari`
                    : asset.days_until === 0
                      ? 'Jatuh tempo hari ini'
                      : `${asset.days_until} hari lagi`,
            tone: asset.days_until < 0 ? 'red' : 'amber',
            href: tenantCode
                ? assetShow({ tenant: tenantCode, asset: asset.id }).url
                : null,
        }));

    const loanRows: FollowUpRow[] = loaned.slice(0, 5).map((asset) => ({
        key: `loan-${asset.id}`,
        kode: asset.kode_asset ?? '—',
        name: asset.name ?? 'Tanpa nama',
        sub: asset.pic ? `PIC: ${asset.pic}` : null,
        meta: asset.location ?? 'Lokasi belum diisi',
        status: 'Dipinjamkan',
        tone: 'sky',
        href: tenantCode
            ? assetShow({ tenant: tenantCode, asset: asset.id }).url
            : null,
    }));

    return (
        <section
            aria-labelledby="follow-up-title"
            className={cn(
                'flex h-full flex-col overflow-hidden rounded-xl border border-fc-border bg-fc-panel shadow-fc',
                className,
            )}
        >
            <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <ClipboardList
                            aria-hidden="true"
                            className="size-4 text-fc-primary"
                        />
                        <h3
                            id="follow-up-title"
                            className="font-jakarta text-[13px] font-bold tracking-tight text-fc-ink sm:text-sm"
                        >
                            Tindak Lanjut Aset
                        </h3>
                    </div>
                    <p className="mt-0.5 text-[12px] text-fc-ink-muted">
                        Persetujuan mutasi, garansi, dan peminjaman aktif.
                    </p>
                    {pendingDisposals > 0 ? (
                        <p className="mt-1 text-[12px] text-fc-ink-muted">
                            {pendingDisposalsHref ? (
                                <Link
                                    href={pendingDisposalsHref}
                                    className="font-semibold text-fc-primary hover:underline"
                                >
                                    {num(pendingDisposals)} pengajuan
                                    penghapusan
                                </Link>
                            ) : (
                                `${num(pendingDisposals)} pengajuan penghapusan`
                            )}{' '}
                            juga menunggu persetujuan.
                        </p>
                    ) : null}
                </div>
                {viewAllHrefs[tab] ? (
                    <Link
                        href={viewAllHrefs[tab]}
                        className="shrink-0 text-[12px] font-semibold text-fc-primary hover:underline"
                    >
                        Lihat semua
                    </Link>
                ) : null}
            </div>

            <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as FollowUpTab)}
                className="flex flex-1 flex-col"
            >
                <div className="mx-4 mb-1 no-scrollbar overflow-x-auto sm:mx-5">
                    <TabsList className="h-auto w-max min-w-full justify-start gap-1 rounded-lg bg-fc-track p-1">
                        <TabsTrigger
                            value="persetujuan"
                            className={TAB_TRIGGER}
                        >
                            Persetujuan
                            <CountBadge value={pendingTransferCount} />
                        </TabsTrigger>
                        <TabsTrigger value="garansi" className={TAB_TRIGGER}>
                            Garansi
                            <CountBadge value={warranty?.expiring_30 ?? 0} />
                        </TabsTrigger>
                        <TabsTrigger value="peminjaman" className={TAB_TRIGGER}>
                            Dipinjamkan
                            <CountBadge value={loanedTotal} />
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent
                    value="persetujuan"
                    className="mt-0 flex-1 border-t border-fc-border-soft"
                >
                    <FollowUpTable
                        rows={pendingRows}
                        emptyTitle="Tidak ada persetujuan tertunda"
                        emptyLabel="Pengajuan mutasi yang menunggu persetujuan akan tampil di sini."
                    />
                </TabsContent>
                <TabsContent
                    value="garansi"
                    className="mt-0 flex-1 border-t border-fc-border-soft"
                >
                    <FollowUpTable
                        rows={warrantyRows}
                        emptyTitle="Tidak ada garansi mendekati tempo"
                        emptyLabel="Aset dengan garansi lewat atau habis dalam 30 hari akan tampil di sini."
                    />
                </TabsContent>
                <TabsContent
                    value="peminjaman"
                    className="mt-0 flex-1 border-t border-fc-border-soft"
                >
                    <FollowUpTable
                        rows={loanRows}
                        emptyTitle="Tidak ada aset dipinjamkan"
                        emptyLabel="Unit yang sedang dipinjamkan beserta PIC-nya akan tampil di sini."
                    />
                </TabsContent>
            </Tabs>
        </section>
    );
}
