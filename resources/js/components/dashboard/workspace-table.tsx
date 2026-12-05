import { Link } from '@inertiajs/react';
import { ArrowRight, CalendarClock } from 'lucide-react';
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
import { num } from './register-types';
import type {
    PendingTransferRow,
    WarrantyAlerts,
    WarrantyAsset,
} from './register-types';

type WorkspaceTab = 'schedule' | 'loan' | 'approval';

const headerCell =
    'px-5 py-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase';
const bodyCell = 'px-5 py-3.5 text-sm';

/** `30 Nov 2026` — format kolom jatuh tempo seperti screen acuan. */
function dueDate(iso: string | null | undefined): string {
    if (!iso) {
        return '—';
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function warrantyStatus(days: number): {
    label: string;
    tone: 'danger' | 'warning' | 'neutral';
} {
    if (days < 0) {
        return {
            label: `Kedaluwarsa ${Math.abs(days)} Hari`,
            tone: 'danger',
        };
    }

    if (days === 0) {
        return { label: 'Jatuh Tempo Hari Ini', tone: 'danger' };
    }

    if (days <= 7) {
        return { label: `Dalam ${days} Hari`, tone: 'warning' };
    }

    return { label: 'Terjadwal', tone: 'neutral' };
}

function StatusChip({
    label,
    tone,
}: {
    label: string;
    tone: 'danger' | 'warning' | 'neutral';
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap tabular-nums',
                tone === 'danger' && 'bg-destructive/10 text-destructive',
                tone === 'warning' && 'bg-warning/10 text-warning',
                tone === 'neutral' && 'bg-muted text-muted-foreground',
            )}
        >
            {label}
        </span>
    );
}

function WarrantyTable({
    assets,
    emptyHref,
}: {
    assets: WarrantyAsset[];
    emptyHref: string | null;
}) {
    if (assets.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                <CalendarClock
                    aria-hidden="true"
                    className="size-6 text-muted-foreground"
                />
                <p className="text-sm font-medium text-foreground">
                    Belum ada garansi yang mendekati jatuh tempo
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                    Aset dengan tanggal garansi dalam 30 hari ke depan akan
                    muncul di sini.
                </p>
                {emptyHref ? (
                    <Link
                        href={emptyHref}
                        className="mt-1 text-xs font-semibold text-accent-brand hover:text-accent-brand-hover"
                    >
                        Kelola Data Aset →
                    </Link>
                ) : null}
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow className="border-border bg-muted/50 hover:bg-muted/50">
                    <TableHead className={headerCell}>Kode Aset</TableHead>
                    <TableHead className={headerCell}>
                        Nama Aset &amp; Tipe
                    </TableHead>
                    <TableHead className={headerCell}>Lokasi / Unit</TableHead>
                    <TableHead className={headerCell}>Jatuh Tempo</TableHead>
                    <TableHead className={headerCell}>Kondisi Fisik</TableHead>
                    <TableHead className={cn(headerCell, 'text-right')}>
                        Status Garansi
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {assets.map((asset) => {
                    const status = warrantyStatus(asset.days_until);
                    const name =
                        asset.name ??
                        [asset.brand, asset.model].filter(Boolean).join(' ') ??
                        '—';

                    return (
                        <TableRow
                            key={asset.id}
                            className="border-border hover:bg-muted/50"
                        >
                            <TableCell
                                className={cn(
                                    bodyCell,
                                    'font-mono font-medium tabular-nums',
                                )}
                            >
                                {asset.kode_asset ?? '—'}
                            </TableCell>
                            <TableCell className={bodyCell}>
                                {name || '—'}
                                <span className="text-muted-foreground">
                                    {' '}
                                    ({asset.asset_type_label})
                                </span>
                            </TableCell>
                            <TableCell
                                className={cn(
                                    bodyCell,
                                    'text-muted-foreground',
                                )}
                            >
                                {asset.location ?? '—'}
                            </TableCell>
                            <TableCell className={cn(bodyCell, 'tabular-nums')}>
                                {dueDate(asset.warranty_expire)}
                            </TableCell>
                            <TableCell className={bodyCell}>
                                {asset.condition ?? '—'}
                            </TableCell>
                            <TableCell className={cn(bodyCell, 'text-right')}>
                                <StatusChip
                                    label={status.label}
                                    tone={status.tone}
                                />
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
}

function ApprovalTable({ rows }: { rows: PendingTransferRow[] }) {
    if (rows.length === 0) {
        return (
            <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium text-foreground">
                    Tidak ada pengajuan mutasi menunggu persetujuan
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                    Pengajuan baru akan tampil di sini untuk ditinjau.
                </p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow className="border-border bg-muted/50 hover:bg-muted/50">
                    <TableHead className={headerCell}>Kode Aset</TableHead>
                    <TableHead className={headerCell}>Nama Aset</TableHead>
                    <TableHead className={headerCell}>Rute Mutasi</TableHead>
                    <TableHead className={headerCell}>Diajukan</TableHead>
                    <TableHead className={cn(headerCell, 'text-right')}>
                        Status
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((row) => (
                    <TableRow
                        key={row.id}
                        className="border-border hover:bg-muted/50"
                    >
                        <TableCell
                            className={cn(
                                bodyCell,
                                'font-mono font-medium tabular-nums',
                            )}
                        >
                            {row.asset_kode}
                        </TableCell>
                        <TableCell className={bodyCell}>
                            {row.asset_name ?? '—'}
                        </TableCell>
                        <TableCell className={bodyCell}>
                            <span className="text-muted-foreground">
                                {row.from}
                            </span>
                            <span aria-hidden="true" className="mx-1.5">
                                →
                            </span>
                            {row.to}
                        </TableCell>
                        <TableCell className={cn(bodyCell, 'tabular-nums')}>
                            {dueDate(row.date)}
                        </TableCell>
                        <TableCell className={cn(bodyCell, 'text-right')}>
                            <StatusChip label="Menunggu" tone="warning" />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

/**
 * Panel workspace bawah: tab jadwal/garansi, peminjaman lewat tenggat, dan
 * persetujuan mutasi, masing-masing dengan tabel 6 kolom bergaya enterprise.
 *
 * Tab garansi memakai data `warranty_alerts`; tab persetujuan memakai
 * `pending_transfer_rows`. Backend belum punya modul peminjaman bertenggat,
 * jadi tab tersebut menampilkan empty state jujur, bukan baris contoh.
 */
export function WorkspaceTable({
    warranty,
    pendingTransfers,
    pendingTransferCount,
    hrefs,
}: {
    warranty: WarrantyAlerts | null;
    pendingTransfers: PendingTransferRow[];
    pendingTransferCount: number;
    hrefs: { assets: string | null; transfers: string | null };
}) {
    const [activeTab, setActiveTab] = useState<WorkspaceTab>('schedule');

    const warrantyCount = warranty?.expiring_30 ?? 0;

    const seeAllHref =
        activeTab === 'approval' ? hrefs.transfers : hrefs.assets;

    return (
        <section
            aria-labelledby="workspace-title"
            className="w-full overflow-hidden rounded-lg border border-border bg-card print:break-inside-avoid"
        >
            <h2 id="workspace-title" className="sr-only">
                Workspace tindak lanjut aset
            </h2>

            <Tabs
                value={activeTab}
                onValueChange={(value) => setActiveTab(value as WorkspaceTab)}
                className="gap-0"
            >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5">
                    <TabsList
                        variant="line"
                        className="h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-0 bg-transparent p-0 sm:w-auto"
                    >
                        <TabsTrigger
                            value="schedule"
                            className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0 py-4 text-sm font-semibold whitespace-nowrap text-muted-foreground after:hidden hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
                        >
                            Garansi Akan Habis &amp; Terlambat (
                            {num(warrantyCount)})
                        </TabsTrigger>
                        <TabsTrigger
                            value="loan"
                            className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0 py-4 text-sm font-semibold whitespace-nowrap text-muted-foreground after:hidden hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
                        >
                            Peminjaman Melewati Tenggat (0)
                        </TabsTrigger>
                        <TabsTrigger
                            value="approval"
                            className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-0 py-4 text-sm font-semibold whitespace-nowrap text-muted-foreground after:hidden hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent"
                        >
                            Persetujuan Mutasi ({num(pendingTransferCount)})
                        </TabsTrigger>
                    </TabsList>

                    {seeAllHref ? (
                        <Link
                            href={seeAllHref}
                            className="flex shrink-0 items-center gap-1 text-sm font-semibold text-accent-brand hover:text-accent-brand-hover"
                        >
                            Lihat Semua
                            <ArrowRight
                                aria-hidden="true"
                                className="size-3.5"
                            />
                        </Link>
                    ) : null}
                </div>

                <TabsContent value="schedule">
                    <WarrantyTable
                        assets={warranty?.assets ?? []}
                        emptyHref={hrefs.assets}
                    />
                </TabsContent>

                <TabsContent value="loan">
                    <div className="px-5 py-12 text-center">
                        <p className="text-sm font-medium text-foreground">
                            Belum ada data peminjaman bertenggat
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Modul peminjaman dengan jatuh tempo belum tersedia
                            di tenant ini.
                        </p>
                    </div>
                </TabsContent>

                <TabsContent value="approval">
                    <ApprovalTable rows={pendingTransfers} />
                </TabsContent>
            </Tabs>
        </section>
    );
}
