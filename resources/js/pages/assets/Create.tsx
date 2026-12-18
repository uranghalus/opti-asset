import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

import { AssetForm } from '@/components/assets/asset-form';
import type { AssetOption } from '@/components/assets/asset-form';
import { assetListUrl } from '@/lib/asset-return';
import { index as indexRoute } from '@/routes/tenant/assets';

type CreateProps = {
    tenant?: { code: string | number } | null;
    items: AssetOption[];
    locations: { id: string; name: string }[];
    departments: { id_department: string; nama_department: string }[];
    employees: { id_employee: string; nama_employee: string }[];
    nextSequences: Record<string, number>;
};

export default function AssetCreate() {
    const { tenant } = usePage().props as unknown as {
        tenant?: { code: string | number } | null;
    };
    const tenantCode = tenant?.code as string | number;
    const props = usePage().props as unknown as CreateProps;

    return (
        <>
            <Head title="Tambah Aset" />

            <div className="relative flex min-h-[100dvh] flex-col bg-fc-canvas p-4 text-fc-ink md:p-8">
                <div className="mx-auto w-full max-w-6xl">
                    <header className="flex flex-col gap-4 border-b border-fc-border pb-5 md:flex-row md:items-start md:justify-between">
                        <div className="flex items-start gap-3">
                            <Link
                                href={assetListUrl()}
                                aria-label="Kembali ke Data Aset"
                                className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-fc-panel text-fc-ink-muted transition-colors hover:text-fc-ink"
                            >
                                <ArrowLeft className="size-4" />
                            </Link>
                            <div>
                                <h1 className="font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5px] text-fc-ink">
                                    Tambah Data Aset Baru
                                </h1>
                                <p className="mt-1 text-[12px] leading-[18px] font-medium text-fc-ink-muted">
                                    Pendataan identitas, klasifikasi, tipe kapitalisasi otomatis (FR-13), serta lokasi &amp; kondisi fisik
                                </p>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1 rounded-lg bg-fc-panel p-1">
                            <span className="inline-flex h-8 items-center rounded-md bg-fc-sky-deep px-3 text-[12px] font-medium text-white">
                                Mode Tambah
                            </span>
                            <Link
                                href={indexRoute({ tenant: tenantCode }).url}
                                className="inline-flex h-8 items-center rounded-md px-3 text-[12px] font-medium text-fc-ink-muted transition-colors hover:text-fc-ink"
                            >
                                Mode Ubah
                            </Link>
                        </div>
                    </header>

                    <div className="mt-5">
                        <AssetForm
                            mode="create"
                            items={props.items}
                            locations={props.locations}
                            departments={props.departments}
                            employees={props.employees}
                            nextSequences={props.nextSequences}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

AssetCreate.layout = (props: {
    tenant?: { code: string | number } | null;
}) => ({
    breadcrumbs: [
        {
            title: 'Daftar Aset',
            href: props.tenant?.code
                ? indexRoute({ tenant: props.tenant.code }).url
                : '/',
        },
        {
            title: 'Tambah Aset',
        },
    ],
});
