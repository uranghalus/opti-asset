import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export type PageHeaderAction = {
    label: string;
    icon?: ReactNode;
    tone?: 'primary' | 'teal';
    onClick: () => void;
};

export type PageHeaderMeta = {
    title: string;
    tag?: string;
    subtitle?: string;
    action?: PageHeaderAction | null;
};

type PageHeaderContextValue = {
    meta: PageHeaderMeta | null;
    setMeta: (meta: PageHeaderMeta | null) => void;
};

const PageHeaderContext = createContext<PageHeaderContextValue>({
    meta: null,
    setMeta: () => undefined,
});

/**
 * Menyimpan metadata header sticky desktop milik halaman aktif (judul,
 * tag requirement, subjudul, dan CTA utama). Halaman mendaftar lewat
 * `usePageHeader`; halaman lain tetap memakai judul dari breadcrumb.
 */
export function PageHeaderProvider({ children }: { children: ReactNode }) {
    const [meta, setMeta] = useState<PageHeaderMeta | null>(null);

    return (
        <PageHeaderContext.Provider value={{ meta, setMeta }}>
            {children}
        </PageHeaderContext.Provider>
    );
}

export function usePageHeaderMeta(): PageHeaderMeta | null {
    return useContext(PageHeaderContext).meta;
}

/**
 * Daftarkan metadata header desktop untuk halaman saat ini. Panggil dengan
 * objek yang dimemoisasi agar header tidak terpicu ulang tiap render.
 */
export function usePageHeader(meta: PageHeaderMeta | null): void {
    const { setMeta } = useContext(PageHeaderContext);

    useEffect(() => {
        setMeta(meta);
    }, [meta, setMeta]);

    useEffect(() => {
        return () => setMeta(null);
    }, [setMeta]);
}
