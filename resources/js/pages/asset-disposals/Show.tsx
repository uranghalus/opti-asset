import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Check, Package, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import {
    approve as approveRoute,
    destroy as destroyRoute,
    edit as editRoute,
    index as indexRoute,
    reject as rejectRoute,
} from '@/routes/tenant/disposals';
import {
    assetBrandModel,
    assetDisplayName,
    assetSecondary,
    assetStatusLabel,
    DisposalStatusBadge,
    formatDate,
    IconActionButton,
    InfoHint,
    statusMeta,
} from './components/disposal-shared';
import type { Disposal, TenantProp } from './components/disposal-shared';

type PageProps = {
    disposal: Disposal;
    tenant?: TenantProp;
};

type ConfirmType = 'approve' | 'reject' | 'delete';

export default function DisposalShow() {
    const { disposal, tenant } = usePage().props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';
    const { can } = useCan();
    const canEdit = can('asset.disposal.edit');
    const canDelete = can('asset.disposal.delete');
    const [confirm, setConfirm] = useState<ConfirmType | null>(null);
    const [processing, setProcessing] = useState(false);

    const isPending = disposal.status === 'pending';
    const meta = statusMeta(disposal.status);
    const MetaIcon = meta.icon;
    const asset = disposal.asset;
    const brandModel = assetBrandModel(asset);

    const handleConfirm = (): void => {
        if (!confirm || processing) {
            return;
        }

        const routeArgs = { tenant: tenantCode, disposal: disposal.id };
        const type = confirm;

        setProcessing(true);

        const options = {
            preserveScroll: true,
            onFinish: () => {
                setProcessing(false);
                setConfirm(null);
            },
        };

        if (type === 'approve') {
            router.post(approveRoute.url(routeArgs), {}, options);
        } else if (type === 'reject') {
            router.post(rejectRoute.url(routeArgs), {}, options);
        } else {
            router.delete(destroyRoute.url(routeArgs), options);
        }
    };

    const calloutClass =
        disposal.status === 'pending'
            ? 'border-fc-amber/25 bg-fc-amber-tint'
            : disposal.status === 'approved'
              ? 'border-fc-green/25 bg-fc-green-tint'
              : 'border-fc-red/25 bg-fc-red-tint';

    const calloutTitleClass =
        disposal.status === 'pending'
            ? 'text-fc-amber-deep'
            : disposal.status === 'approved'
              ? 'text-fc-green-ink'
              : 'text-fc-red-ink';

    return (
        <>
            <Head title="Detail Penghapusan Aset" />

            <div className="relative flex min-h-[100dvh] flex-col bg-background text-foreground">
                <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-4 p-4 md:p-6 lg:gap-5">
                    <div className="flex flex-col gap-2">
                        <Link
                            href={indexRoute.url({ tenant: tenantCode })}
                            className="inline-flex h-11 items-center gap-1.5 self-start rounded-lg px-1 text-[13px] font-medium text-fc-ink-muted transition-colors hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-9"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Kembali ke Daftar
                        </Link>

                        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                                        Detail Penghapusan Aset
                                    </h1>
                                    <DisposalStatusBadge
                                        status={disposal.status}
                                    />
                                </div>
                                <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted lg:text-[13px]">
                                    Pengajuan #{disposal.id} · Diajukan{' '}
                                    {formatDate(disposal.created_at)}
                                </p>
                            </div>

                            {isPending && (canEdit || canDelete) && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {canEdit && (
                                        <>
                                            <Button
                                                type="button"
                                                onClick={() =>
                                                    setConfirm('approve')
                                                }
                                                className="h-11 gap-1.5 rounded-lg border border-fc-green/25 bg-fc-green-tint px-4 text-[13px] font-semibold text-fc-green-ink shadow-none hover:bg-fc-green-tint/80 focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-9"
                                            >
                                                <Check
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Setujui
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setConfirm('reject')
                                                }
                                                className="h-11 gap-1.5 rounded-lg border-fc-amber/25 bg-fc-amber-tint px-4 text-[13px] font-semibold text-fc-amber-deep shadow-none hover:bg-fc-amber-tint/80 focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-9"
                                            >
                                                <X
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Tolak
                                            </Button>
                                            <IconActionButton
                                                label="Edit pengajuan"
                                                hint="Ubah aset, alasan, atau tanggal penghapusan."
                                                icon={Pencil}
                                                tone="primary"
                                                href={editRoute.url({
                                                    tenant: tenantCode,
                                                    disposal: disposal.id,
                                                })}
                                                className="size-11 lg:size-9"
                                            />
                                        </>
                                    )}
                                    {canDelete && (
                                        <IconActionButton
                                            label="Hapus pengajuan"
                                            hint="Pengajuan menunggu dihapus permanen; aset tetap aktif."
                                            icon={Trash2}
                                            tone="danger"
                                            onClick={() => setConfirm('delete')}
                                            className="size-11 lg:size-9"
                                        />
                                    )}
                                </div>
                            )}
                        </header>
                    </div>

                    <section
                        aria-label="Informasi pengajuan penghapusan"
                        className="flex flex-col gap-5 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc md:p-6"
                    >
                        <div
                            className={cn(
                                'flex items-start gap-2.5 rounded-lg border p-3.5',
                                calloutClass,
                            )}
                        >
                            <MetaIcon
                                className={cn(
                                    'mt-0.5 size-4 shrink-0',
                                    calloutTitleClass,
                                )}
                                aria-hidden="true"
                            />
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        'text-[12px] leading-[18px] font-semibold',
                                        calloutTitleClass,
                                    )}
                                >
                                    {meta.full}
                                </p>
                                <p
                                    className={cn(
                                        'mt-0.5 text-[12px] leading-[18px]',
                                        calloutTitleClass,
                                    )}
                                >
                                    {meta.hint}
                                </p>
                                {isPending && (
                                    <p
                                        className={cn(
                                            'mt-1 text-[12px] leading-[18px] font-medium',
                                            calloutTitleClass,
                                        )}
                                    >
                                        Menyetujui pengajuan akan menandai aset
                                        Disposed dan mengunci mutasi serta
                                        transaksi aktif (FR-07.6).
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-fc-primary-tint text-fc-primary">
                                <Package
                                    className="size-6"
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                />
                            </span>
                            <div className="min-w-0 flex-1">
                                <h2 className="font-jakarta text-[16px] leading-6 font-semibold text-fc-ink">
                                    {asset
                                        ? assetDisplayName(asset)
                                        : 'Aset tidak tersedia'}
                                </h2>
                                <p className="mt-0.5 font-mono text-[12px] leading-[18px] text-fc-ink-muted">
                                    {asset
                                        ? assetSecondary(asset)
                                        : 'Data aset tidak ditemukan.'}
                                </p>
                                {brandModel && (
                                    <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted">
                                        Merek/Model: {brandModel}
                                    </p>
                                )}
                            </div>
                        </div>

                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <DetailField
                                label="Alasan Penghapusan"
                                hint="Alasan yang dicatat saat pengajuan dibuat. Dapat diperbarui selama status masih menunggu."
                                className="sm:col-span-2 lg:col-span-3"
                            >
                                {disposal.reason?.trim() ? (
                                    <span className="break-words whitespace-pre-wrap">
                                        {disposal.reason}
                                    </span>
                                ) : (
                                    <span className="text-fc-ink-muted">
                                        Tanpa alasan.
                                    </span>
                                )}
                            </DetailField>

                            <DetailField
                                label="Tanggal Penghapusan"
                                hint="Tanggal rencana atau pelaksanaan penghapusan aset yang diisi saat pengajuan."
                            >
                                {formatDate(disposal.disposal_date)}
                            </DetailField>

                            <DetailField
                                label="Diajukan Oleh"
                                hint="Pengguna yang membuat pengajuan penghapusan."
                            >
                                {disposal.disposedBy?.name ?? '—'}
                            </DetailField>

                            <DetailField
                                label="Tanggal Pengajuan"
                                hint="Waktu pengajuan penghapusan dicatat di sistem."
                            >
                                {formatDate(disposal.created_at)}
                            </DetailField>

                            <DetailField
                                label="Status Aset Saat Ini"
                                hint="Status aset di master aset. Berubah menjadi Disposed (DSP) setelah pengajuan disetujui."
                            >
                                {assetStatusLabel(asset?.status)}
                            </DetailField>

                            <DetailField
                                label="ID Pengajuan"
                                hint="Nomor urut internal pengajuan penghapusan."
                            >
                                <span className="tabular-nums">
                                    #{disposal.id}
                                </span>
                            </DetailField>

                            <DetailField
                                label="Kode Aset"
                                hint="Kode aset dari master aset; dipakai pada pencarian dan riwayat."
                            >
                                <span className="font-mono">
                                    {asset?.kode_asset ?? '—'}
                                </span>
                            </DetailField>
                        </dl>
                    </section>
                </div>
            </div>

            <Dialog
                open={confirm !== null}
                onOpenChange={(open) => {
                    if (!open && !processing) {
                        setConfirm(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    {confirm && (
                        <>
                            <DialogHeader>
                                <DialogTitle>
                                    {confirm === 'approve'
                                        ? 'Setujui pengajuan penghapusan?'
                                        : confirm === 'reject'
                                          ? 'Tolak pengajuan penghapusan?'
                                          : 'Hapus pengajuan penghapusan?'}
                                </DialogTitle>
                                <DialogDescription>
                                    {confirm === 'approve' &&
                                        `Aset ${assetDisplayName(asset)} (${asset?.kode_asset ?? '—'}) akan ditandai Disposed dan terkunci dari mutasi serta transaksi aktif (FR-07.6). Tindakan ini tidak dapat dibatalkan.`}
                                    {confirm === 'reject' &&
                                        `Pengajuan #${disposal.id} akan ditolak. Aset tetap pada status saat ini dan dapat diajukan ulang untuk penghapusan.`}
                                    {confirm === 'delete' &&
                                        `Pengajuan #${disposal.id} akan dihapus permanen. Aset terkait tetap aktif dan dapat diajukan kembali.`}
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setConfirm(null)}
                                    disabled={processing}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    variant={
                                        confirm === 'delete'
                                            ? 'destructive'
                                            : 'default'
                                    }
                                    onClick={handleConfirm}
                                    disabled={processing}
                                    className={cn(
                                        'gap-2',
                                        confirm === 'approve' &&
                                            'bg-fc-primary text-white hover:bg-fc-primary-hover dark:text-fc-canvas',
                                        confirm === 'reject' &&
                                            'border border-fc-amber/25 bg-fc-amber-tint text-fc-amber-deep shadow-none hover:bg-fc-amber-tint/80',
                                    )}
                                >
                                    {processing && (
                                        <Spinner className="size-4" />
                                    )}
                                    {confirm === 'approve'
                                        ? 'Setujui & Disposed'
                                        : confirm === 'reject'
                                          ? 'Tolak Pengajuan'
                                          : 'Hapus Pengajuan'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

function DetailField({
    label,
    hint,
    children,
    className,
}: {
    label: string;
    hint: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'rounded-lg border border-fc-border-soft bg-card p-3.5',
                className,
            )}
        >
            <dt className="flex items-center gap-0.5 text-[11px] leading-[14px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                {label}
                <InfoHint label={`Info ${label}`} className="-my-1">
                    {hint}
                </InfoHint>
            </dt>
            <dd className="mt-1.5 text-[13px] leading-[20px] text-fc-ink">
                {children}
            </dd>
        </div>
    );
}

DisposalShow.layout = (props: { disposal: Disposal; tenant?: TenantProp }) => ({
    breadcrumbs: [
        {
            title: 'Penghapusan Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
        {
            title: `Detail #${props.disposal.id}`,
        },
    ],
});
