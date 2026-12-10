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
import { GlobalSearch } from '@/components/global-search';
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
 * Top bar desktop — satu baris 72px mengikuti kontrol frame FigCraft
 * `id:116`: pencarian 300×36 radius 13, CTA indigo 34px radius 8, pemilih
 * tema pill amber 34px, lalu blok pengguna (avatar 32 inisial indigo +
 * nama 13/600 + chevron). Judul halaman dipadatkan satu baris karena
 * halaman merender `h1`-nya sendiri di konten.
 *
 * Pencarian memakai palette global (`GlobalSearch`, `Ctrl/Cmd+K`) yang
 * mencari halaman, aset, lokasi, departemen, pegawai, dan item — bukan
 * hanya daftar aset. Tombol toggle sidebar hanya ada di header ini
 * (di luar sidebar) supaya tetap terlihat saat sidebar diciutkan; cara
 * lain membuka sidebar: klik rail tepi atau shortcut `Ctrl/Cmd+B`.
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
    const { toggleSidebar, open } = useSidebar();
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
                    className="size-9 shrink-0 cursor-pointer rounded-lg text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink"
                    onClick={toggleSidebar}
                    aria-expanded={open}
                    aria-label={open ? 'Ciutkan sidebar' : 'Buka sidebar'}
                    title={
                        open
                            ? 'Ciutkan sidebar (Ctrl+B)'
                            : 'Buka sidebar (Ctrl+B)'
                    }
                >
                    <PanelLeft className="size-[18px]" />
                </Button>

                <span className="min-w-0 flex-1 truncate font-jakarta text-[15px] leading-5 font-semibold tracking-[-0.01em] text-fc-ink md:flex-none">
                    {pageTitle}
                </span>

                <div className="flex-1" />

                <GlobalSearch barClassName="lg:w-[240px] lg:flex-none xl:w-[280px] 2xl:w-[300px]" />

                {canScan && tenant?.code ? (
                    <Button
                        asChild
                        className="hidden h-[34px] min-h-[34px] shrink-0 gap-1.5 rounded-lg bg-fc-primary px-3 text-[13px] font-semibold text-white shadow-none hover:bg-fc-primary-hover sm:inline-flex xl:px-4 dark:text-fc-canvas"
                    >
                        <Link href={scan.url({ tenant: tenant.code })}>
                            <ScanLine className="size-[18px] shrink-0" />
                            <span className="hidden xl:inline">Scan Aset</span>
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
                                className="flex h-9 max-w-full cursor-pointer items-center gap-2 rounded-lg px-1.5 transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <Avatar className="size-8 shrink-0 rounded-full">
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
