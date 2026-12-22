import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
    index as indexRoute,
    update as updateRoute,
} from '@/routes/tenant/disposals';
import {
    DisposalFormFields,
    DisposalFormSummary,
    DisposalStatusBadge,
    toDateInputValue,
} from './components/disposal-shared';
import type {
    AssetOption,
    DisposalFormValues,
    DisposalStatusValue,
    TenantProp,
} from './components/disposal-shared';

type EditableDisposal = {
    id: number;
    asset: {
        id: string;
        kode_asset: string | null;
        item?: { id: string; name: string; code: string } | null;
    } | null;
    reason: string | null;
    disposal_date: string | null;
    status: DisposalStatusValue;
};

type PageProps = {
    disposal: EditableDisposal;
    assets: AssetOption[];
    tenant?: TenantProp;
};

export default function AssetDisposalsEdit() {
    const { disposal, assets, tenant } = usePage()
        .props as unknown as PageProps;
    const tenantCode = tenant?.code ?? '';
    const form = useForm<DisposalFormValues>({
        asset_id: disposal.asset?.id ?? '',
        reason: disposal.reason ?? '',
        disposal_date: toDateInputValue(disposal.disposal_date),
    });

    const selectedAsset: AssetOption | null =
        assets.find((asset) => asset.id === form.data.asset_id) ??
        (disposal.asset
            ? {
                  id: disposal.asset.id,
                  kode_asset: disposal.asset.kode_asset,
                  serial_number: null,
                  brand: null,
                  model: null,
                  item: disposal.asset.item ?? null,
              }
            : null);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
        event.preventDefault();

        form.patch(
            updateRoute.url({ tenant: tenantCode, disposal: disposal.id }),
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Edit Penghapusan Aset" />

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
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="font-jakarta text-[18px] leading-6 font-semibold tracking-[-0.4px] text-fc-ink lg:text-[22px] lg:leading-7 lg:tracking-[-0.5px]">
                                <span className="lg:hidden">
                                    Edit Pengajuan
                                </span>
                                <span className="hidden lg:inline">
                                    Edit Penghapusan Aset
                                </span>
                            </h1>
                            <DisposalStatusBadge status={disposal.status} />
                        </div>
                        <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted lg:text-[13px]">
                            Perbarui pengajuan #{disposal.id}. Hanya pengajuan
                            berstatus menunggu yang dapat diedit.
                        </p>
                    </header>

                    <form
                        onSubmit={handleSubmit}
                        noValidate
                        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5"
                    >
                        <section
                            aria-label="Formulir edit pengajuan penghapusan"
                            className="flex flex-col gap-5 rounded-[10px] border border-fc-border bg-fc-panel p-4 shadow-fc md:p-6"
                        >
                            <div>
                                <h2 className="font-jakarta text-[15px] leading-5 font-semibold text-fc-ink">
                                    Data Pengajuan
                                </h2>
                                <p className="mt-0.5 text-[12px] leading-[18px] text-fc-ink-muted">
                                    Ubah aset, alasan, atau tanggal rencana
                                    penghapusan. Perubahan dicatat pada riwayat
                                    aset.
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
                                    disabled={form.processing}
                                    className="h-11 gap-2 rounded-lg bg-fc-primary px-5 text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover lg:h-9 dark:text-fc-canvas"
                                >
                                    {form.processing ? (
                                        <Spinner className="size-4" />
                                    ) : (
                                        <Save
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                    {form.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Perubahan'}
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

AssetDisposalsEdit.layout = (props: {
    disposal: EditableDisposal;
    tenant?: TenantProp;
}) => ({
    breadcrumbs: [
        {
            title: 'Penghapusan Aset',
            href: props.tenant?.code
                ? indexRoute.url({ tenant: props.tenant.code })
                : '/',
        },
        {
            title: `Edit #${props.disposal.id}`,
        },
    ],
});
