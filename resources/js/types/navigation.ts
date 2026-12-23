import type { InertiaLinkProps } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

export type BreadcrumbItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
};

export type NavItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
    permission?: {
        resource: string;
        actions: string[];
    };
};

export type SidebarTeam = {
    name: string;
    logo: LucideIcon;
    plan: string;
};

/** Angka nyata dari shared Inertia props untuk indikator sidebar. */
export type SidebarStats = {
    assetCount: number;
    pendingTransfers: number;
};

/**
 * Aksen semantik item navigasi (frame FigCraft: tiap ikon item memakai warna
 * perannya — indigo, teal, sky, amber, violet, hijau, merah, atau netral).
 */
export type NavAccent =
    | 'primary'
    | 'teal'
    | 'sky'
    | 'amber'
    | 'violet'
    | 'green'
    | 'red'
    | 'neutral';

export type SidebarNavItem = {
    title: string;
    url: string;
    icon: LucideIcon;
    permission?: {
        resource: string;
        actions: string[];
    };
    /** Warna ikon item saat tidak aktif (default: netral). */
    accent?: NavAccent;
    /** Tampilkan angka dari shared sidebar stats di ujung kanan item. */
    countKey?: keyof SidebarStats;
    /** Tampilkan titik status saat nilai statistik terkait lebih dari 0. */
    alertKey?: keyof SidebarStats;
    /** Optional nested sub-items for collapsible sub-menus. */
    items?: SidebarNavItem[];
};

export type SidebarNavGroup = {
    title: string;
    /** Sembunyikan caption grup (mis. Dashboard langsung di bawah header). */
    hideLabel?: boolean;
    items: SidebarNavItem[];
};

export type SidebarData = {
    teams: SidebarTeam[];
    navGroups: SidebarNavGroup[];
};
