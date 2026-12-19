import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArchiveX,
    Calendar,
    Check,
    Package,
    Pencil,
    Trash2,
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
import { cn } from '@/lib/utils';
import {
    approve as approveRoute,
    destroy,
    edit as editRoute,
    index as indexRoute,
    reject as rejectRoute,
} from '@/routes/tenant/disposals';

type Disposal = {
    id: number;
    asset: {
        id: string;
        kode_asset: string | null;
        nama_asset: string | null;
        serial_number: string | null;
    } | null;
    disposedBy: { id: number; name: string } | null;
    reason: string | null;
    disposal_date: string | null;
    status: 'pending' | 'approved' | 'rejected';
    created_at: string;
};

type PageProps = {
    disposal: Disposal;
};

const STATUS_STYLES: Record<string, string> = {
    pending:
        'bg-fc-amber-tint text-fc-amber border-fc-amber/15 dark:text-fc-amber',
    approved:
        'bg-fc-teal-tint text-fc-teal-ink border-fc-teal/15 dark:text-fc-teal-ink',
    rejected:
        'bg-fc-red-tint text-fc-red-ink border-fc-red/15 dark:text-fc-red-ink',
};

const STATUS_LABELS: Record<string, string> = {
    pending: 'Menunggu',
    approved: 'Disetujui',
    rejected: 'Ditolak',
};

function formatDate(value: string | null): string {
    if (!value) {
        return '-';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export default function DisposalShow() {
    const { disposal } = usePage().props as unknown as PageProps;
    const [deleting, setDeleting] = useState<Disposal | null>(null);
    const [deletingState, setDeletingState] = useState(false);
    const updateStatus = (action: 'approve' | 'reject') => {
        router.post(
            (action === 'approve' ? approveRoute : rejectRoute)(disposal.id)
                .url,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(
                        action === 'approve'
                            ? 'Pengajuan disetujui.'
                            : 'Pengajuan ditolak.',
                    ),
                onError: () =>
                    toast.error('Status pengajuan gagal diperbarui.'),
            },
        );
    };

    const handleDelete = () => {
        if (!deleting) {
            return;
        }

        setDeletingState(true);
        router.delete(destroy({ disposal: deleting.id }).url, {
            only: ['disposal'],
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                setDeletingState(false);
                setDeleting(null);
                toast.success('Penghapusan aset berhasil dihapus.');
                router.visit(indexRoute().url);
            },
            onError: () => {
                setDeletingState(false);
                toast.error('Gagal menghapus penghapusan aset.');
            },
        });
    };

    return (
        <>
            <Head title="Detail Penghapusan Aset" />

            <div className="relative flex min-h-[100dvh] flex-col p-4 md:p-8">
                <div className="mx-auto w-full max-w-3xl">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-center gap-4">
                            <Link
                                href={indexRoute().url}
                                className="group inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-fc-ink-muted transition-colors hover:text-fc-ink"
                            >
                                <ArrowLeft className="size-4 duration-200" />
                                Kembali
                            </Link>
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                <ArchiveX
                                    className="size-6"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div>
                                <h1 className="font-jakarta text-[24px] leading-8 font-bold tracking-[-0.6px] text-fc-ink">
                                    Detail Penghapusan
                                </h1>
                                <p className="mt-1 text-sm text-fc-ink-muted">
                                    #{disposal.id} &middot;{' '}
                                    {disposal.asset?.kode_asset}
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            {disposal.status === 'pending' && (
                                <>
                                    <Button
                                        variant="outline"
                                        className="h-10 gap-2 rounded-xl border-emerald-500/30 text-fc-teal-ink hover:bg-fc-teal-tint"
                                        onClick={() => updateStatus('approve')}
                                    >
                                        <Check className="size-4" />
                                        Setujui
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-10 gap-2 rounded-xl border-rose-500/30 text-fc-red-ink hover:bg-fc-red-tint"
                                        onClick={() => updateStatus('reject')}
                                    >
                                        <X className="size-4" />
                                        Tolak
                                    </Button>
                                    <Link href={editRoute(disposal.id).url}>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-10 w-10 shrink-0 rounded-xl border-fc-border"
                                        >
                                            <Pencil className="size-4" />
                                        </Button>
                                    </Link>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-10 w-10 shrink-0 rounded-xl border-fc-border"
                                        onClick={() => setDeleting(disposal)}
                                        aria-label="Hapus"
                                    >
                                        <Trash2 className="size-4 text-destructive" />
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="mt-5 rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-3 p-5 shadow-fc md:p-7">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl rounded-xl border border-fc-border bg-fc-panel p-5 text-fc-primary shadow-fc">
                                    <Package
                                        className="size-7"
                                        strokeWidth={1.5}
                                    />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-fc-ink">
                                        {disposal.asset?.nama_asset ?? 'Aset'}
                                    </h2>
                                    <p className="mt-0.5 font-mono text-sm text-fc-ink-muted">
                                        {disposal.asset?.kode_asset ?? '-'}
                                    </p>
                                    {disposal.asset?.serial_number && (
                                        <p className="mt-0.5 text-xs text-fc-ink-muted">
                                            Serial:{' '}
                                            {disposal.asset.serial_number}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <span
                                className={cn(
                                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase',
                                    STATUS_STYLES[disposal.status] ??
                                        'bg-slate-500/10 text-slate-600 ring-slate-500/20',
                                )}
                            >
                                {STATUS_LABELS[disposal.status] ??
                                    disposal.status}
                            </span>
                        </div>

                        <div className="mt-6 grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5 rounded-xl border border-fc-border bg-fc-panel/50 p-4">
                                <p className="text-xs font-semibold tracking-wider text-fc-ink-muted uppercase">
                                    Alasan
                                </p>
                                <p className="text-sm whitespace-pre-wrap text-fc-ink">
                                    {disposal.reason ?? 'Tidak ada alasan.'}
                                </p>
                            </div>

                            <div className="space-y-1.5 rounded-xl border border-fc-border bg-fc-panel/50 p-4">
                                <p className="text-xs font-semibold tracking-wider text-fc-ink-muted uppercase">
                                    Tanggal Penghapusan
                                </p>
                                <div className="flex items-center gap-2 text-sm text-fc-ink">
                                    <Calendar className="size-4 text-fc-ink-muted" />
                                    {formatDate(disposal.disposal_date)}
                                </div>
                            </div>

                            <div className="space-y-1.5 rounded-xl border border-fc-border bg-fc-panel/50 p-4">
                                <p className="text-xs font-semibold tracking-wider text-fc-ink-muted uppercase">
                                    Diajukan Oleh
                                </p>
                                <p className="text-sm text-fc-ink">
                                    {disposal.disposedBy?.name ?? '-'}
                                </p>
                            </div>

                            <div className="space-y-1.5 rounded-xl border border-fc-border bg-fc-panel/50 p-4">
                                <p className="text-xs font-semibold tracking-wider text-fc-ink-muted uppercase">
                                    Tanggal Pengajuan
                                </p>
                                <p className="text-sm text-fc-ink">
                                    {formatDate(disposal.created_at)}
                                </p>
                            </div>
                        </div>

                        {disposal.status === 'pending' && (
                            <div className="mt-6 flex gap-3">
                                <Link href={editRoute(disposal.id).url}>
                                    <Button className="flex-1 gap-2 rounded-xl">
                                        <Pencil className="size-4" />
                                        Edit
                                    </Button>
                                </Link>
                                <Button
                                    variant="destructive"
                                    className="flex-1 gap-2 rounded-xl"
                                    onClick={() => setDeleting(disposal)}
                                >
                                    <Trash2 className="size-4" />
                                    Hapus
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <Dialog
                open={!!deleting}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Penghapusan Aset</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus pengajuan
                            penghapusan aset ini? Tindakan tidak dapat
                            dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setDeleting(null)}
                            disabled={deletingState}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deletingState}
                            className="gap-2"
                        >
                            {deletingState && <Spinner className="size-4" />}
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

DisposalShow.layout = (props: { disposal: Disposal }) => ({
    breadcrumbs: [
        {
            title: 'Daftar Penghapusan',
            href: indexRoute().url,
        },
        {
            title: `Detail #${props.disposal.id}`,
        },
    ],
});
