import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

/**
 * Pemilih tema gaya Stitch: segmented control pill (terang/gelap) pada layar
 * >= sm, dan tombol ikon tunggal di layar sempit agar top bar tidak meluap.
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
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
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
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground sm:hidden"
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
                className="hidden h-9 shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-0.5 sm:flex"
            >
                <button
                    type="button"
                    onClick={() => updateAppearance('light')}
                    aria-label="Tema terang"
                    aria-pressed={!isDark}
                    className={cn(
                        'flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                        !isDark
                            ? 'bg-muted text-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <Sun className="size-[18px]" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={() => updateAppearance('dark')}
                    aria-label="Tema gelap"
                    aria-pressed={isDark}
                    className={cn(
                        'flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors duration-150',
                        isDark
                            ? 'bg-muted text-foreground'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <Moon className="size-[18px]" aria-hidden="true" />
                </button>
            </div>
        </>
    );
}
