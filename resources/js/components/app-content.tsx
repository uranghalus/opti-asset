import * as React from 'react';
import { SidebarInset } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { AppVariant } from '@/types';

type Props = React.ComponentProps<'main'> & {
    variant?: AppVariant;
};

export function AppContent({
    variant = 'sidebar',
    children,
    className,
    ...props
}: Props) {
    if (variant === 'sidebar') {
        return (
            <SidebarInset
                id="main-content"
                tabIndex={-1}
                className={cn(
                    // Mobile: full-bleed di bawah header + ruang bottom nav
                    // (tinggi bar dari variabel AppShell, aman untuk safe area).
                    'relative m-0 min-h-svh max-w-full min-w-0 scroll-mt-20 overflow-x-clip rounded-none pb-[calc(var(--mobile-nav-height)+env(safe-area-inset-bottom))] outline-0 focus:outline-none',
                    // Desktop: menempel ke sidebar seperti frame FigCraft.
                    'md:m-0 md:pb-0 md:outline-0',
                    className,
                )}
                {...props}
            >
                {children}
            </SidebarInset>
        );
    }

    return (
        <main
            id="main-content"
            tabIndex={-1}
            aria-label="Konten utama"
            className={cn(
                'mx-auto flex h-full w-full max-w-7xl flex-1 scroll-mt-20 flex-col gap-4 rounded-xl outline-none',
                className,
            )}
            {...props}
        >
            {children}
        </main>
    );
}
