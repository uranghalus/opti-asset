import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
    index as indexRoute,
    store as storeRoute,
} from '@/routes/tenant/disposals';
import {
    DisposalFormFields,
    DisposalFormSummary,
} from './components/disposal-shared';
import type {
    AssetOption,
    DisposalFormValues,
    TenantProp,
} from './components/disposal-shared';

type PageProps = {
    assets: AssetOption[];
    preselectedAssetId?: string | null;
    tenant?: TenantProp;
};

export default function AssetDisposalsCreate() {
    const { assets, preselectedAssetId, tenant } = usePage()
        .props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';
    const form = useForm<DisposalFormValues>({
        asset_id: preselectedAssetId ?? '',
        reason: '',
        disposal_date: '',
    });

    const selectedAsset =
        assets.find((asset) => asset.id === form.data.asset_id) ?? null;

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
        event.preventDefault();

        form.post(storeRoute.url({ tenant: tenantCode }), {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Ajukan Penghapusan Aset" />

            <div className="relative flex min-h-[100dvh] flex-col bg-background text-foreground">
                <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-4 p-4 md:p-6 lg:gap-5">
                    <Link
                        href={indexRoute.url({ tenant: tenantCode })}
                        className="inline-flex h-11 items-center gap-1.5 self-start rounded-lg px-1 text-[13px] font-medium text-fc-ink-muted transition-colors hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/40 lg:h-9"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Kembali ke Daftar
                    </Link>

                    <header className="min-w-0">
                        <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                            <span className="lg:hidden">
                                Ajukan Penghapusan
                            </span>
                            <span className="hidden lg:inline">
                                Ajukan Penghapusan Aset
                            </span>
                        </h1>
                        <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted lg:text-[13px]">
                            Pilih aset aktif yang akan dihapus, isi alasan, dan
                            tentukan tanggal rencana penghapusan (FR-07).
                        </p>
                    </header>

                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5"
                    >
                        <section
                            aria-label="Formulir pengajuan penghapusan"
                            className="flex flex-col gap-5 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc md:p-6"
                        >
                            <div>
                                <h2 className="font-jakarta text-[15px] leading-5 font-semibold text-fc-ink">
                                    Data Pengajuan
                                </h2>
                                <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted">
                                    Pengajuan akan berstatus Menunggu sampai
                                    diputuskan oleh Manajemen.
                                </p>
                            </div>

                            <DisposalFormFields
                                assets={assets}
                                data={form.data}
                                errors={form.errors}
                                disabled={form.processing}
                                onChange={(key, value) =>
                                    form.setData(key, value)
                                }
                            />

                            <div className="flex flex-col-reverse gap-2 border-t border-fc-border-soft pt-4 sm:flex-row sm:items-center sm:justify-end">
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 rounded-lg border-fc-border text-[13px] font-semibold text-fc-ink lg:h-9"
                                >
                                    <Link
                                        href={indexRoute.url({
                                            tenant: tenantCode,
                                        })}
                                    >
                                        Batal
                                    </Link>
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={
                                        form.processing || assets.length === 0
                                    }
                                    className="h-11 gap-2 rounded-lg bg-fc-primary px-5 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover lg:h-9 dark:text-fc-canvas"
                                >
                                    {form.processing ? (
                                        <Spinner className="size-4" />
                                    ) : (
                                        <Send
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {form.processing
                                        ? 'Mengajukan...'
                                        : 'Ajukan Penghapusan'}
                                </Button>
                            </div>
                        </section>

                        <DisposalFormSummary selectedAsset={selectedAsset} />
                    </form>
                </div>
            </div>
        </>
    );
}

AssetDisposalsCreate.layout = (props: { tenant?: TenantProp }) => ({
    breadcrumbs: [
        {
            title: 'Penghapusan Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
        {
            title: 'Ajukan Penghapusan',
        },
    ],
});
