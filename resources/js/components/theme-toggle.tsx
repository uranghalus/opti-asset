import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

/**
 * Pemilih tema — frame FigCraft memakai pill tint amber (34px) berisi dua
 * tombol bulat matahari/bulan; di bawah `sm` dan di header mobile dipadatkan
 * menjadi satu tombol ikon 44px agar target sentuh tetap nyaman.
 */
export function ThemeToggle({ iconOnly = false }: { iconOnly?: boolean }) {
    const { appearance, resolvedAppearance, updateAppearance } =
        useAppearance();
    const isDark = appearance === 'dark' || resolvedAppearance === 'dark';
    const toggleLabel = isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';

    if (iconOnly) {
        return (
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={toggleLabel}
                title={toggleLabel}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/45"
            >
                {isDark ? (
                    <Sun
                        className="size-5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                ) : (
                    <Moon
                        className="size-5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                )}
            </button>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={toggleLabel}
                title={toggleLabel}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fc-ink-muted transition-colors duration-150 outline-none hover:bg-fc-track hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/45 sm:hidden"
            >
                {isDark ? (
                    <Sun
                        className="size-5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                ) : (
                    <Moon
                        className="size-5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                )}
            </button>

            <div
                role="group"
                aria-label="Pilih tema tampilan"
                className="hidden h-[34px] shrink-0 items-center gap-1 rounded-full border border-fc-amber/10 bg-fc-amber-tint p-1 sm:flex"
            >
                <button
                    type="button"
                    onClick={() => updateAppearance('light')}
                    aria-label="Tema terang"
                    aria-pressed={!isDark}
                    title="Tema terang"
                    className={cn(
                        'flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-amber/60',
                        !isDark
                            ? 'bg-fc-panel text-fc-amber shadow-fc'
                            : 'text-fc-amber/75 hover:text-fc-amber',
                    )}
                >
                    <Sun
                        className="size-[15px]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    onClick={() => updateAppearance('dark')}
                    aria-label="Tema gelap"
                    aria-pressed={isDark}
                    title="Tema gelap"
                    className={cn(
                        'flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-fc-amber/60',
                        isDark
                            ? 'bg-fc-panel text-fc-amber shadow-fc'
                            : 'text-fc-amber/75 hover:text-fc-amber',
                    )}
                >
                    <Moon
                        className="size-[15px]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                    />
                </button>
            </div>
        </>
    );
}
