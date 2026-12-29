import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    Building2,
    Check,
    Clock3,
    FileText,
    MapPin,
    Network,
    User,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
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
    CONDITION_META,
    assetCode,
    assetName,
    assetStatusLabel,
    destinationLabel,
    flowMeta,
    formatDateTime,
    isCrossTenantTransfer,
    originLabel,
    picFrom,
    picTo,
    statusMeta,
    type TransferRecord,
} from './shared';
import {
    approve as approveRoute,
    index as indexRoute,
    reject as rejectRoute,
} from '@/routes/tenant/asset-transfers';

type PageProps = {
    transfer: TransferRecord;
    tenant?: { code: string | number } | null;
};

type Decision = 'approve' | 'reject';

export default function AssetTransferShow() {
    const { transfer, tenant } = usePage().props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';
    const { can } = useCan();
    const canDecide = can('asset.transfer.edit');
    const isPending = transfer.status === 'pending';
    const status = statusMeta(transfer.status);
    const flow = flowMeta(transfer.flow_type);
    const isCrossTenant = isCrossTenantTransfer(transfer);
    const asset = transfer.asset;
    const condition = asset?.condition
        ? CONDITION_META[asset.condition]
        : undefined;

    const [decision, setDecision] = useState<Decision | null>(null);
    const [processing, setProcessing] = useState(false);

    const submitDecision = () => {
        if (!decision) {
            return;
        }

        setProcessing(true);

        router.post(
            (decision === 'approve' ? approveRoute : rejectRoute)({
                tenant: tenantCode,
                assetTransfer: transfer.id,
            }).url,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setProcessing(false);
                    setDecision(null);
                },
                onError: () => {
                    setProcessing(false);
                    toast.error('Status pengajuan gagal diperbarui.');
                },
                onFinish: () => setProcessing(false),
            },
        );
    };

    const actions = canDecide && isPending && (
        <div className="flex flex-col gap-2 sm:flex-row">
            <Button
                type="button"
                onClick={() => setDecision('approve')}
                className="h-11 gap-1.5 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover sm:h-10 dark:text-fc-canvas"
            >
                <Check className="size-4" aria-hidden="true" />
                Setujui Mutasi
            </Button>
            <Button
                type="button"
                variant="outline"
                onClick={() => setDecision('reject')}
                className="h-11 gap-1.5 rounded-lg border-fc-red/30 bg-fc-panel px-4 text-[13px] font-semibold text-fc-red-ink hover:bg-fc-red-tint sm:h-10"
            >
                <X className="size-4" aria-hidden="true" />
                Tolak
            </Button>
        </div>
    );

    return (
        <>
            <Head title={`Detail Mutasi ${transfer.document_number}`} />

            <div className="relative flex min-h-[100dvh] flex-col bg-background text-foreground">
                <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 p-4 md:p-6">
                    <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0">
                            <Link
                                href={indexRoute.url({ tenant: tenantCode })}
                                className="inline-flex items-center gap-1.5 rounded-sm text-[12px] leading-[16px] font-medium text-fc-ink-muted transition-colors hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 focus-visible:outline-none"
                            >
                                <ArrowLeft
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Kembali ke Daftar Mutasi
                            </Link>
                            <h1 className="mt-1 font-jakarta text-lg leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[24px] lg:leading-8 lg:font-bold lg:tracking-[-0.6px]">
                                Detail Pengajuan Mutasi Aset
                            </h1>
                            <p className="mt-0.5 text-[13px] leading-[18px] text-fc-ink-muted">
                                Informasi unit, alur pemindahan, dan status
                                persetujuan pengajuan.
                            </p>
                        </div>

                        <div className="hidden lg:block">{actions}</div>
                    </header>

                    <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[12px] leading-[16px] font-semibold text-fc-indigo-ink tabular-nums">
                                        {transfer.document_number}
                                    </span>
                                    <span
                                        className={cn(
                                            'inline-flex items-center rounded-md px-2 py-1 text-[12px] leading-[16px] font-semibold',
                                            flow.className,
                                        )}
                                    >
                                        {flow.label}
                                    </span>
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] leading-[16px] font-semibold',
                                            status.className,
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'size-1.5 shrink-0 rounded-full',
                                                status.dot,
                                            )}
                                            aria-hidden="true"
                                        />
                                        {status.full}
                                    </span>
                                </div>
                                <h2 className="mt-2 font-jakarta text-lg leading-7 font-bold text-fc-ink sm:text-xl">
                                    {assetName(asset)}
                                </h2>
                                <p className="mt-1 text-[13px] leading-[18px] text-fc-ink-muted">
                                    Diajukan oleh{' '}
                                    <span className="font-medium text-fc-ink">
                                        {transfer.requester?.name ?? '—'}
                                    </span>{' '}
                                    pada {formatDateTime(transfer.created_at)}
                                </p>
                            </div>

                            <div className="hidden shrink-0 lg:block">
                                {!isPending && (
                                    <DecisionSummary transfer={transfer} />
                                )}
                            </div>
                        </div>
                    </section>

                    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                        <div className="flex min-w-0 flex-col gap-4">
                            <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                                <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                    Unit Aset
                                </h2>
                                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                                    <InfoField
                                        label="Kode Aset"
                                        value={assetCode(asset)}
                                        mono
                                    />
                                    <InfoField
                                        label="Nama Aset"
                                        value={assetName(asset)}
                                    />
                                    <InfoField
                                        label="Serial Number"
                                        value={asset?.serial_number ?? '—'}
                                        mono
                                    />
                                    <div className="min-w-0">
                                        <dt className="text-[12px] font-medium text-fc-ink-muted">
                                            Status &amp; Kondisi Aset
                                        </dt>
                                        <dd className="mt-1 flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex items-center rounded-md bg-fc-track px-2 py-1 text-[12px] leading-[16px] font-semibold text-fc-ink-muted">
                                                {assetStatusLabel(
                                                    asset?.status,
                                                )}
                                            </span>
                                            {asset?.condition && (
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center rounded-md px-2 py-1 text-[12px] leading-[16px] font-semibold',
                                                        condition?.className ??
                                                            'bg-fc-track text-fc-ink-muted',
                                                    )}
                                                >
                                                    {condition?.label ??
                                                        asset.condition}
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </section>

                            <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                                <div className="flex items-center gap-2">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-sky-tint text-fc-sky-ink">
                                        <ArrowLeftRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <div>
                                        <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                            Alur Pemindahan
                                        </h2>
                                        <p className="text-[12px] leading-[18px] text-fc-ink-muted">
                                            Asal dan tujuan mutasi beserta PIC
                                            serah terima.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                                    <RouteCard
                                        eyebrow="Asal"
                                        tone="track"
                                        location={originLabel(transfer)}
                                        department={
                                            transfer.from_department
                                                ?.nama_department ?? '—'
                                        }
                                        pic={picFrom(transfer)}
                                    />
                                    <span
                                        className="hidden items-center justify-center text-fc-ink-muted lg:flex"
                                        aria-hidden="true"
                                    >
                                        <ArrowRight className="size-5" />
                                    </span>
                                    <RouteCard
                                        eyebrow="Tujuan"
                                        tone="tint"
                                        location={destinationLabel(transfer)}
                                        department={
                                            transfer.to_department
                                                ?.nama_department ?? '—'
                                        }
                                        pic={picTo(transfer)}
                                        tenant={
                                            isCrossTenant
                                                ? (transfer.to_tenant?.name ??
                                                  null)
                                                : null
                                        }
                                    />
                                </div>

                                {transfer.to_asset && (
                                    <div className="mt-3 rounded-lg border border-fc-border-soft bg-fc-green-tint px-3 py-2.5">
                                        <p className="text-[12px] font-semibold tracking-[0.2px] text-fc-green-ink uppercase">
                                            Record Aset Baru di Unit Bisnis
                                            Tujuan
                                        </p>
                                        <p className="mt-1 font-mono text-[12px] leading-[18px] font-semibold text-fc-green-ink tabular-nums">
                                            {assetCode(transfer.to_asset)} ·{' '}
                                            {assetName(transfer.to_asset)}
                                        </p>
                                        <p className="mt-0.5 text-[12px] leading-[18px] text-fc-green-ink">
                                            Status saat ini:{' '}
                                            {assetStatusLabel(
                                                transfer.to_asset.status,
                                            )}
                                        </p>
                                    </div>
                                )}
                            </section>

                            <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                                <div className="flex items-center gap-2">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-violet-tint text-fc-violet">
                                        <FileText
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                        Catatan Pengajuan
                                    </h2>
                                </div>
                                <p className="mt-3 text-[13px] leading-[20px] whitespace-pre-line text-fc-ink">
                                    {transfer.notes?.trim()
                                        ? transfer.notes
                                        : 'Tidak ada catatan yang dilampirkan pada pengajuan ini.'}
                                </p>
                            </section>

                            {canDecide && isPending && (
                                <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5 lg:hidden">
                                    <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                        Tindakan Persetujuan
                                    </h2>
                                    <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted">
                                        Tinjau unit dan tujuan sebelum
                                        menyetujui atau menolak pengajuan.
                                    </p>
                                    <div className="mt-3">{actions}</div>
                                </section>
                            )}
                        </div>

                        <aside className="flex flex-col gap-4 xl:sticky xl:top-24">
                            <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                        Status Persetujuan
                                    </h2>
                                    <span
                                        className={cn(
                                            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-semibold',
                                            status.className,
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'size-1.5 shrink-0 rounded-full',
                                                status.dot,
                                            )}
                                            aria-hidden="true"
                                        />
                                        {status.label}
                                    </span>
                                </div>

                                <ol className="mt-4 flex flex-col gap-4">
                                    <TimelineStep
                                        icon={Check}
                                        tone="done"
                                        title="Pengajuan dikirim"
                                        description={`${transfer.requester?.name ?? 'Pemohon'} · ${formatDateTime(transfer.created_at)}`}
                                    />
                                    {isPending ? (
                                        <TimelineStep
                                            icon={Clock3}
                                            tone="active"
                                            title="Menunggu persetujuan"
                                            description="Menunggu ditinjau oleh pemegang izin edit mutasi aset."
                                        />
                                    ) : (
                                        <TimelineStep
                                            icon={
                                                transfer.status === 'approved'
                                                    ? Check
                                                    : X
                                            }
                                            tone={
                                                transfer.status === 'approved'
                                                    ? 'done'
                                                    : 'rejected'
                                            }
                                            title={
                                                transfer.status === 'approved'
                                                    ? 'Mutasi disetujui'
                                                    : 'Pengajuan ditolak'
                                            }
                                            description={`${transfer.approver?.name ?? '—'} · ${formatDateTime(transfer.approved_at)}`}
                                        />
                                    )}
                                </ol>

                                <p className="mt-4 rounded-lg border border-fc-border-soft bg-fc-canvas px-3 py-2.5 text-[12px] leading-[18px] text-fc-ink-muted">
                                    {isPending
                                        ? isCrossTenant
                                            ? 'Saat disetujui, aset asal ditandai Dimutasi tanpa mengubah lokasi, departemen, dan PIC-nya. Record aset baru dibuat di unit bisnis tujuan dengan status Aktif.'
                                            : 'Saat disetujui, lokasi, departemen, dan PIC aset diperbarui otomatis, lalu status aset menjadi Dimutasi.'
                                        : transfer.status === 'approved'
                                          ? isCrossTenant
                                              ? 'Aset asal ditandai Dimutasi dan record aset baru sudah dibuat di unit bisnis tujuan.'
                                              : 'Data aset sudah diperbarui mengikuti tujuan mutasi.'
                                          : 'Aset tidak diubah dan tetap berada di lokasi asal.'}
                                </p>
                            </section>

                            <section className="rounded-xl border border-fc-border bg-fc-panel p-4 shadow-fc sm:p-5">
                                <h2 className="font-jakarta text-[15px] leading-5 font-bold text-fc-ink">
                                    Pemohon &amp; Pemeriksa
                                </h2>
                                <dl className="mt-4 flex flex-col gap-3">
                                    <SummaryRow
                                        label="Pemohon"
                                        value={transfer.requester?.name ?? '—'}
                                    />
                                    <SummaryRow
                                        label="Pemeriksa"
                                        value={transfer.approver?.name ?? '—'}
                                    />
                                    <SummaryRow
                                        label="Tanggal Keputusan"
                                        value={formatDateTime(
                                            transfer.approved_at,
                                        )}
                                    />
                                </dl>
                            </section>
                        </aside>
                    </div>
                </div>
            </div>

            <Dialog
                open={decision !== null}
                onOpenChange={(open) => {
                    if (!open && !processing) {
                        setDecision(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="font-jakarta">
                            {decision === 'approve'
                                ? 'Setujui pengajuan mutasi?'
                                : 'Tolak pengajuan mutasi?'}
                        </DialogTitle>
                        <DialogDescription className="text-[13px] leading-[20px] text-fc-ink-muted">
                            {decision === 'approve' ? (
                                isCrossTenant ? (
                                    <>
                                        Unit{' '}
                                        <span className="font-semibold text-fc-ink">
                                            {assetCode(asset)} —{' '}
                                            {assetName(asset)}
                                        </span>{' '}
                                        akan dimutasi ke unit bisnis{' '}
                                        <span className="font-semibold text-fc-ink">
                                            {transfer.to_tenant?.name ?? '—'}
                                        </span>{' '}
                                        (
                                        <span className="font-semibold text-fc-ink">
                                            {destinationLabel(transfer)}
                                        </span>
                                        ). Aset asal ditandai Dimutasi tanpa
                                        mengubah lokasi, departemen, dan
                                        PIC-nya, lalu record aset baru dibuat di
                                        unit bisnis tujuan dengan status Aktif.
                                    </>
                                ) : (
                                    <>
                                        Unit{' '}
                                        <span className="font-semibold text-fc-ink">
                                            {assetCode(asset)} —{' '}
                                            {assetName(asset)}
                                        </span>{' '}
                                        akan dipindahkan ke{' '}
                                        <span className="font-semibold text-fc-ink">
                                            {destinationLabel(transfer)}
                                        </span>
                                        . Lokasi, departemen, dan PIC aset akan
                                        diperbarui otomatis, lalu status aset
                                        menjadi Dimutasi.
                                    </>
                                )
                            ) : (
                                <>
                                    Pengajuan untuk unit{' '}
                                    <span className="font-semibold text-fc-ink">
                                        {assetCode(asset)} — {assetName(asset)}
                                    </span>{' '}
                                    akan ditandai Ditolak. Data aset tidak
                                    berubah.
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDecision(null)}
                            disabled={processing}
                            className="h-10 rounded-lg border-fc-border text-[13px] font-semibold text-fc-ink"
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={submitDecision}
                            disabled={processing}
                            className={cn(
                                'h-10 gap-2 rounded-lg px-4 text-[13px] font-semibold text-white',
                                decision === 'approve'
                                    ? 'bg-fc-primary hover:bg-fc-primary-hover dark:text-fc-canvas'
                                    : 'bg-fc-red-ink hover:bg-fc-red-deep',
                            )}
                        >
                            {processing && <Spinner className="size-4" />}
                            {decision === 'approve'
                                ? processing
                                    ? 'Menyetujui...'
                                    : 'Ya, Setujui Mutasi'
                                : processing
                                  ? 'Menolak...'
                                  : 'Ya, Tolak Pengajuan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function DecisionSummary({ transfer }: { transfer: TransferRecord }) {
    return (
        <div className="rounded-lg border border-fc-border-soft bg-fc-canvas px-3 py-2.5 text-right">
            <p className="text-[12px] leading-[16px] text-fc-ink-muted">
                {transfer.status === 'approved'
                    ? 'Disetujui oleh'
                    : 'Ditolak oleh'}
            </p>
            <p className="mt-0.5 text-[13px] leading-[18px] font-semibold text-fc-ink">
                {transfer.approver?.name ?? '—'}
            </p>
            <p className="text-[12px] leading-[16px] text-fc-ink-muted tabular-nums">
                {formatDateTime(transfer.approved_at)}
            </p>
        </div>
    );
}

function InfoField({
    label,
    value,
    mono = false,
}: {
    label: string;
    value: string;
    mono?: boolean;
}) {
    return (
        <div className="min-w-0">
            <dt className="text-[12px] font-medium text-fc-ink-muted">
                {label}
            </dt>
            <dd
                className={cn(
                    'mt-1 text-[13px] leading-[18px] font-medium break-words text-fc-ink',
                    mono && 'font-mono text-[12px] tabular-nums',
                )}
            >
                {value}
            </dd>
        </div>
    );
}

function RouteCard({
    eyebrow,
    tone,
    location,
    department,
    pic,
    tenant = null,
}: {
    eyebrow: string;
    tone: 'track' | 'tint';
    location: string;
    department: string;
    pic: string;
    tenant?: string | null;
}) {
    return (
        <div
            className={cn(
                'rounded-lg border px-3 py-3',
                tone === 'tint'
                    ? 'border-fc-primary/15 bg-fc-primary-tint'
                    : 'border-fc-border-soft bg-fc-canvas',
            )}
        >
            <p
                className={cn(
                    'text-[12px] font-semibold tracking-[0.2px] uppercase',
                    tone === 'tint'
                        ? 'text-fc-indigo-ink'
                        : 'text-fc-ink-muted',
                )}
            >
                {eyebrow}
            </p>
            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-[18px] font-semibold text-fc-ink">
                <MapPin
                    className="mt-0.5 size-4 shrink-0 text-fc-ink-muted"
                    aria-hidden="true"
                />
                <span className="break-words">{location}</span>
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-[12px] leading-[18px] text-fc-ink-muted">
                <Building2
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                />
                <span className="break-words">{department}</span>
            </p>
            {tenant && (
                <p className="mt-1 flex items-start gap-1.5 text-[12px] leading-[18px] text-fc-ink-muted">
                    <Network
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="break-words">Unit Bisnis: {tenant}</span>
                </p>
            )}
            <p className="mt-1 flex items-start gap-1.5 text-[12px] leading-[18px] text-fc-ink-muted">
                <User className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="break-words">PIC: {pic}</span>
            </p>
        </div>
    );
}

function TimelineStep({
    icon: Icon,
    tone,
    title,
    description,
}: {
    icon: typeof Check;
    tone: 'done' | 'active' | 'rejected';
    title: string;
    description: string;
}) {
    return (
        <li className="flex gap-3">
            <span
                className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-lg',
                    tone === 'done' && 'bg-fc-green-tint text-fc-green-ink',
                    tone === 'active' && 'bg-fc-amber-tint text-fc-amber-deep',
                    tone === 'rejected' && 'bg-fc-red-tint text-fc-red-ink',
                )}
                aria-hidden="true"
            >
                <Icon className="size-4" />
            </span>
            <div className="min-w-0">
                <p className="text-[13px] leading-[18px] font-semibold text-fc-ink">
                    {title}
                </p>
                <p className="mt-0.5 text-[12px] leading-[17px] text-fc-ink-muted">
                    {description}
                </p>
            </div>
        </li>
    );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-[12px] text-fc-ink-muted">{label}</dt>
            <dd className="min-w-0 text-right text-[13px] font-medium break-words text-fc-ink">
                {value}
            </dd>
        </div>
    );
}

AssetTransferShow.layout = (props: {
    transfer: TransferRecord;
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Mutasi Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
        {
            title: `Detail ${props.transfer.document_number}`,
        },
    ],
});
