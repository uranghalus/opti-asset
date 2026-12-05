import { cn } from '@/lib/utils';
import { ActionButton } from './register-section';

/**
 * Header halaman dashboard (gaya Stitch "Dashboard Operasional Aset"):
 * judul 30px/700 Inter + deskripsi di kiri, aksi utama di kanan — tanpa
 * kartu hero; angka besar hidup di kartu KPI pada RegisterStrip.
 *
 * CTA utama memakai varian `brand` (accent-brand oranye #FF7A45, DESIGN.md
 * v3 — "orange accent for primary actions"); teks near-black agar kontras
 * teks ≥ 4.5:1. Aksi dinonaktifkan (bukan hilang) saat tenant null lewat
 * ActionButton. Tombol disembunyikan saat print.
 */
export function DashboardHeader({
    tenantName,
    hrefs,
    className,
}: {
    tenantName?: string | null;
    hrefs?: { assets?: string | null; transfers?: string | null };
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between print:break-inside-avoid',
                className,
            )}
        >
            <div className="min-w-0">
                <h1 className="text-[30px] leading-[1.2] font-bold tracking-tight text-foreground">
                    Dashboard
                </h1>
                <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
                    Ringkasan kondisi aset, pengajuan menunggu, dan peringatan
                    garansi
                    {tenantName ? (
                        <>
                            {' '}
                            untuk{' '}
                            <span className="font-medium text-foreground">
                                {tenantName}
                            </span>
                        </>
                    ) : null}
                    .
                </p>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
                <ActionButton
                    href={hrefs?.assets}
                    variant="brand"
                    size="default"
                >
                    Kelola Aset
                </ActionButton>

                <ActionButton
                    href={hrefs?.transfers}
                    variant="outline"
                    size="default"
                >
                    Mutasi
                </ActionButton>
            </div>
        </div>
    );
}
