import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Palette,
    PanelLeft,
    ScanLine,
    ShieldCheck,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NotificationBell } from '@/components/notification-bell';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useInitials } from '@/hooks/use-initials';
import { resolvePageTitle } from '@/lib/page-title';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import { scan } from '@/routes/tenant/assets';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import type { User as AuthUser } from '@/types/auth';
import { SearchBar } from './search-bar';
import { SearchDialog } from './search-dialog';
import { ThemeToggle } from './theme-toggle';

type PageProps = {
    auth: {
        user: AuthUser | null;
    };
    tenant?: {
        code?: string;
        name?: string;
    } | null;
};

/**
 * Top bar desktop — frame FigCraft `id:2`, header `id:116`
 * ("Header - STICKY TOP HEADER (72px)").
 * - Baris 1 frame berisi judul halaman (Plus Jakarta Sans 22/600) + deskripsi;
 *   di aplikasi ini setiap halaman sudah merender `h1`-nya sendiri, jadi baris
 *   judul dipadatkan: judul 15/600 + nama tenant sebagai meta 12/400.
 * - Baris kontrol frame: pencarian 300×36 (radius 13, latar `fc-panel`), CTA
 *   indigo 34px (radius 8, padding 8/16, ikon 18), pemilih tema pill amber
 *   34px dengan dua pilihan lingkaran 24px, lalu blok pengguna (avatar 32
 *   inisial indigo + nama 13/600 + chevron). Pencarian memakai ikon dialog di
 *   bawah `lg`, CTA memakai label pendek di bawah `xl`.
 *
 * Hanya tampil pada `md` ke atas; di bawahnya `AppMobileHeader` yang tampil.
 */
export function AppSidebarHeader({
    breadcrumbs = [],
    className,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    className?: string;
}) {
    const { toggleSidebar } = useSidebar();
    const page = usePage();
    const { auth, tenant } = page.props as unknown as PageProps;
    const user = auth.user;
    const getInitials = useInitials();
    const can = useCan();
    const canScan = can.can('asset.view');
    const { currentUrl } = useCurrentUrl();
    const [scrolled, setScrolled] = useState(false);

    const pageTitle = resolvePageTitle(breadcrumbs, currentUrl);

    // Bayangan sticky saat halaman digulir (DESIGN.md — Top Bar).
    // Dependensi `page.url` untuk cek ulang setelah navigasi Inertia karena
    // posisi scroll direset tanpa memicu event scroll.
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 0);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, [page.url]);

    const profileLinks = [
        {
            label: 'Profil Saya',
            icon: User,
            href: editProfile().url,
        },
        {
            label: 'Keamanan',
            icon: ShieldCheck,
            href: editSecurity().url,
        },
        {
            label: 'Tampilan',
            icon: Palette,
            href: editAppearance().url,
        },
    ];

    return (
        <header
            data-scrolled={scrolled}
            className={cn(
                'sticky top-0 z-30 border-b border-fc-border bg-card data-[scrolled=true]:shadow-sticky',
                className,
            )}
        >
            <div className="flex h-[72px] items-center gap-3 px-4 md:px-6">
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 cursor-pointer rounded-lg text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink"
                    onClick={toggleSidebar}
                    aria-label="Buka menu navigasi"
                >
                    <PanelLeft className="size-[18px]" />
                </Button>

                {/* Judul halaman + meta tenant (baris judul frame FigCraft,
                    dipadatkan karena halaman merender h1 sendiri). */}
                <div className="flex min-w-0 flex-col justify-center">
                    <span className="truncate font-jakarta text-[15px] leading-[20px] font-semibold tracking-[-0.01em] text-fc-ink">
                        {pageTitle}
                    </span>
                    {tenant?.name ? (
                        <span className="truncate text-[12px] leading-[16px] text-fc-ink-muted">
                            {tenant.name}
                        </span>
                    ) : null}
                </div>

                <div className="flex-1" />

                {/* Entry search mobile/tablet: ikon dialog */}
                <div className="lg:hidden">
                    <SearchDialog />
                </div>

                <div className="hidden lg:block">
                    <SearchBar className="lg:w-[240px] lg:flex-none xl:w-[260px] 2xl:w-[300px]" />
                </div>

                {canScan && tenant?.code ? (
                    <Button
                        asChild
                        className="hidden h-[34px] min-h-[34px] gap-1 rounded-lg bg-fc-primary px-4 text-[13px] font-semibold text-white shadow-none hover:bg-fc-primary-hover xl:inline-flex dark:text-fc-canvas"
                    >
                        <Link href={scan.url({ tenant: tenant.code })}>
                            <ScanLine className="size-[18px]" />
                            Scan Aset
                        </Link>
                    </Button>
                ) : null}

                <ThemeToggle />
                <NotificationBell />

                {user ? (
                    <ProfileDropdown
                        trigger={
                            <button
                                aria-label="Menu pengguna"
                                className="flex h-10 max-w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-9"
                            >
                                <Avatar className="size-8 rounded-full">
                                    {user.avatar ? (
                                        <AvatarImage
                                            src={user.avatar}
                                            alt={user.name}
                                        />
                                    ) : null}
                                    <AvatarFallback className="bg-fc-primary text-[11px] font-semibold text-white dark:text-fc-canvas">
                                        {getInitials(user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="hidden max-w-40 truncate text-[13px] font-semibold text-fc-ink xl:block">
                                    {user.name}
                                </span>
                                <ChevronDown
                                    className="hidden size-4 shrink-0 text-fc-ink-muted xl:block"
                                    aria-hidden="true"
                                />
                            </button>
                        }
                        user={{
                            name: user.name,
                            email: user.email,
                            initials: getInitials(user.name),
                            avatarUrl: user.avatar ?? null,
                        }}
                        links={profileLinks}
                        onSignOut={() => router.post(logout.url())}
                    />
                ) : null}
            </div>
        </header>
    );
}
