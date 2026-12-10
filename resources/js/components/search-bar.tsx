import { router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { cn } from '@/lib/utils';
import { browse } from '@/routes/tenant/assets';

type PageProps = {
    tenant?: { code?: string } | null;
};

export function SearchBar({ className }: { className?: string }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const page = usePage().props as unknown as PageProps;
    const tenantCode = page.tenant?.code;

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                inputRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        const value = inputRef.current?.value.trim();

        if (!value || !tenantCode) {
            return;
        }

        router.visit(
            browse.url({ tenant: tenantCode }, { query: { search: value } }),
        );
    };

    return (
        <form
            onSubmit={handleSubmit}
            className={cn('max-w-[360px] min-w-48 flex-1', className)}
        >
            <div className="flex h-9 items-center gap-2 rounded-[13px] border border-fc-border bg-fc-panel transition-colors duration-150 focus-within:border-fc-primary focus-within:ring-2 focus-within:ring-fc-primary/30 dark:bg-fc-canvas">
                <Search
                    className="size-[18px] shrink-0 text-fc-ink-muted"
                    aria-hidden="true"
                />
                <input
                    ref={inputRef}
                    type="text"
                    name="search"
                    id="search-aset"
                    maxLength={100}
                    aria-label="Cari kode aset, nama, atau scan barcode"
                    placeholder="Cari kode aset atau nama"
                    className="w-full border-none bg-transparent text-[13px] text-fc-ink outline-none placeholder:text-fc-ink-muted focus:outline-none"
                />
                <kbd className="hidden shrink-0 items-center gap-0.5 rounded-sm border border-fc-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-fc-ink-muted md:flex">
                    <span className="text-[11px]">⌘</span>K
                </kbd>
            </div>
        </form>
    );
}
