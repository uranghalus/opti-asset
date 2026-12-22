import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { AppVariant } from '@/types';

type Props = {
    children: ReactNode;
    variant?: AppVariant;
};

/**
 * Ukuran chrome aplikasi (frame FigCraft): sidebar 260px, rail ciut 64px
 * (area sentuh ikon tetap nyaman), dan bar navigasi bawah mobile 68px.
 * Dipakai juga oleh `AppContent` untuk padding bawah di mobile.
 */
export function AppShell({ children, variant = 'sidebar' }: Props) {
    const page = usePage();
    const isOpen = page.props.sidebarOpen ?? true;

    if (variant === 'header') {
        return <div className="flex min-h-svh w-full flex-col">{children}</div>;
    }

    return (
        <SidebarProvider
            defaultOpen={isOpen}
            style={
                {
                    '--sidebar-width': '260px',
                    '--sidebar-width-icon': '64px',
                    '--mobile-nav-height': '68px',
                } as React.CSSProperties
            }
        >
            {children}
        </SidebarProvider>
    );
}
