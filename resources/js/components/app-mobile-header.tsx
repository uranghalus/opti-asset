import { router, usePage } from '@inertiajs/react';
import { Palette, ShieldCheck, User } from 'lucide-react';
import { NotificationBell } from '@/components/notification-bell';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { TenantSelector } from '@/components/tenant-selector';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { logout } from '@/routes';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { User as AuthUser } from '@/types/auth';

type PageProps = {
    auth: {
        user: AuthUser | null;
    };
};

/**
 * Header mobile — frame FigCraft "Header - TOP STICKY MOBILE HEADER (60px)":
 * pill tenant ringkas di kiri (plus area info), lalu aksi bulat tema,
 * notifikasi, dan avatar pengguna di kanan. Target sentuh tiap tombol 44px;
 * judul halaman dirender oleh konten masing-masing halaman.
 */
export function AppMobileHeader() {
    const page = usePage();
    const { auth } = page.props as unknown as PageProps;
    const user = auth.user;
    const getInitials = useInitials();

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
            aria-label="Bilah atas mobile"
            className="sticky top-0 z-30 border-b border-fc-border bg-card pt-[env(safe-area-inset-top)] md:hidden print:hidden"
        >
            <div className="flex h-[60px] items-center justify-between gap-2 px-4">
                <div className="min-w-0">
                    <TenantSelector compact />
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                    <ThemeToggle iconOnly />
                    <NotificationBell variant="mobile" />

                    {user ? (
                        <ProfileDropdown
                            trigger={
                                <button
                                    type="button"
                                    aria-label={`Menu pengguna — ${user.name}`}
                                    className="flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-2 focus-visible:ring-fc-primary/45"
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
            </div>
        </header>
    );
}
