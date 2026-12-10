import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

/**
 * Pemilih tema — frame FigCraft memakai pill tint amber (34px) berisi ikon
 * matahari/bulan; di layar sempit dipadatkan menjadi satu tombol ikon.
 */
export function ThemeToggle({ iconOnly = false }: { iconOnly?: boolean }) {
    const { appearance, resolvedAppearance, updateAppearance } =
        useAppearance();
    const isDark = appearance === 'dark' || resolvedAppearance === 'dark';

    if (iconOnly) {
        return (
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={isDark ? 'Ganti Tema Terang' : 'Ganti Tema Gelap'}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink"
            >
                {isDark ? (
                    <Sun className="size-5" aria-hidden="true" />
                ) : (
                    <Moon className="size-5" aria-hidden="true" />
                )}
            </button>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={() => updateAppearance(isDark ? 'light' : 'dark')}
                aria-label={isDark ? 'Ganti Tema Terang' : 'Ganti Tema Gelap'}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fc-ink-muted transition-colors duration-150 hover:bg-fc-track hover:text-fc-ink sm:hidden"
            >
                {isDark ? (
                    <Sun className="size-5" aria-hidden="true" />
                ) : (
                    <Moon className="size-5" aria-hidden="true" />
                )}
            </button>

            <div
                role="group"
                aria-label="Pilih tema"
                className="hidden h-[34px] shrink-0 items-center gap-1 rounded-full border border-fc-amber/10 bg-fc-amber-tint p-1 sm:flex"
            >
                <button
                    type="button"
                    onClick={() => updateAppearance('light')}
                    aria-label="Tema terang"
                    aria-pressed={!isDark}
                    className={cn(
                        'flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                        !isDark
                            ? 'bg-fc-panel text-fc-amber shadow-fc'
                            : 'text-fc-amber/70 hover:text-fc-amber',
                    )}
                >
                    <Sun className="size-[15px]" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={() => updateAppearance('dark')}
                    aria-label="Tema gelap"
                    aria-pressed={isDark}
                    className={cn(
                        'flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                        isDark
                            ? 'bg-fc-panel text-fc-amber shadow-fc'
                            : 'text-fc-amber/70 hover:text-fc-amber',
                    )}
                >
                    <Moon className="size-[15px]" aria-hidden="true" />
                </button>
            </div>
        </>
    );
}
