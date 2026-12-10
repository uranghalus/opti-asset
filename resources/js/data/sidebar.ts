import {
    ArchiveX,
    Boxes,
    Building2,
    Coins,
    FileDown,
    History,
    KeyRound,
    LayoutDashboard,
    MapPin,
    Move,
    Package,
    ScanLine,
    Shield,
    ShieldCheck,
    Sliders,
    Tags,
    Upload,
    UserCircle,
    Users,
} from 'lucide-react';

import type { SidebarData } from '@/types/navigation';

/**
 * Struktur navigasi mengikuti pengelompokan frame Figcraft
 * "Opti-Asset — Dashboard Desktop" (UTAMA / SIKLUS HIDUP / MASTER & AUDIT).
 * Hanya rute yang benar-benar ada di aplikasi yang ditampilkan — item desain
 * tanpa modul (Peminjaman, Pemeliharaan & Servis, Stock Opname) sengaja tidak
 * ditambahkan agar tidak menjadi tautan mati.
 */
export const sidebarData: SidebarData = {
    teams: [
        {
            name: 'DutaAsset',
            logo: Package,
            plan: 'v1.0.0',
        },
    ],

    navGroups: [
        // ---------- UTAMA ----------
        {
            title: 'Utama',
            items: [
                {
                    title: 'Dashboard',
                    url: '/dashboard',
                    icon: LayoutDashboard,
                },
                {
                    title: 'Scan Barcode',
                    url: '/assets/scan',
                    icon: ScanLine,
                    permission: {
                        resource: 'asset',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Data Aset',
                    url: '/assets',
                    icon: Boxes,
                    countKey: 'assetCount',
                    permission: {
                        resource: 'asset',
                        actions: ['view'],
                    },
                },
            ],
        },

        // ---------- SIKLUS HIDUP ----------
        {
            title: 'Siklus Hidup',
            items: [
                {
                    title: 'Mutasi Aset',
                    url: '/asset-transfers',
                    icon: Move,
                    alertKey: 'pendingTransfers',
                    permission: {
                        resource: 'asset.transfer',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Penghapusan Aset',
                    url: '/asset-disposals',
                    icon: ArchiveX,
                    permission: {
                        resource: 'asset.disposal',
                        actions: ['view'],
                    },
                },
            ],
        },

        // ---------- MASTER DATA ----------
        {
            title: 'Master Data',
            items: [
                {
                    title: 'Klasifikasi Aset',
                    url: '/asset-classification',
                    icon: Tags,
                    permission: {
                        resource: 'asset.classification',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Master Item',
                    url: '/items',
                    icon: Package,
                    permission: {
                        resource: 'asset.item',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Kategori',
                    url: '/categories',
                    icon: Tags,
                    permission: {
                        resource: 'asset.category',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Lokasi',
                    url: '/locations',
                    icon: MapPin,
                    permission: {
                        resource: 'asset.location',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Pegawai',
                    url: '/employees',
                    icon: Users,
                    permission: {
                        resource: 'employee',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Departemen',
                    url: '/departments',
                    icon: Building2,
                    permission: {
                        resource: 'organization.department',
                        actions: ['view'],
                    },
                },
            ],
        },

        // ---------- LAPORAN & AUDIT ----------
        {
            title: 'Laporan & Audit',
            items: [
                {
                    title: 'Laporan Daftar Aset',
                    url: '/reports/assets',
                    icon: FileDown,
                    permission: {
                        resource: 'asset',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Audit Log',
                    url: '/audit-logs',
                    icon: History,
                    permission: {
                        resource: 'audit',
                        actions: ['view'],
                    },
                },
                {
                    title: 'Hak Akses SuperAdmin',
                    url: '/super-admin-grants',
                    icon: Shield,
                    permission: {
                        resource: 'super-admin',
                        actions: ['view'],
                    },
                },
            ],
        },

        // ---------- PENGATURAN ----------
        {
            title: 'Pengaturan',
            items: [
                {
                    title: 'Profil',
                    url: '/settings/profile',
                    icon: UserCircle,
                },
                {
                    title: 'Preferensi',
                    url: '/settings/preferences',
                    icon: Sliders,
                },
                {
                    title: 'Ambang Kapitalisasi',
                    url: '/settings/capitalization-threshold',
                    icon: Coins,
                    permission: {
                        resource: 'setting',
                        actions: ['edit'],
                    },
                },
                {
                    title: 'Impor & Ekspor',
                    url: '/settings/import-export',
                    icon: Upload,
                },
                {
                    title: 'Peran',
                    url: '/roles',
                    icon: ShieldCheck,
                    permission: {
                        resource: 'role',
                        actions: ['view', 'create', 'update', 'delete'],
                    },
                },
                {
                    title: 'Hak Akses',
                    url: '/permissions',
                    icon: KeyRound,
                    permission: {
                        resource: 'permission',
                        actions: ['view', 'create', 'update', 'delete'],
                    },
                },
            ],
        },
    ],
};
