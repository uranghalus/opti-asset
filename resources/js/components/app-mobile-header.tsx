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
 * Header mobile — frame FigCraft "Dashboard Mobile (390px)": bar 60px,
 * pill tenant di kiri, lalu aksi tema, notifikasi, dan menu pengguna.
 * Judul halaman ada di konten masing-masing halaman, bukan di bar ini.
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
        <header className="sticky top-0 z-30 border-b border-fc-border bg-card pt-[env(safe-area-inset-top)] md:hidden">
            <div className="flex h-[60px] items-center justify-between gap-3 px-4">
                <TenantSelector compact />

                <div className="flex shrink-0 items-center gap-0.5">
                    <ThemeToggle iconOnly />
                    <NotificationBell variant="mobile" />

                    {user && (
                        <ProfileDropdown
                            trigger={
                                <button
                                    aria-label="Menu pengguna"
                                    className="flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none hover:bg-fc-track focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
                    )}
                </div>
            </div>
        </header>
    );
}
