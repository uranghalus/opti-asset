import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type Props = {
    value: string;
    /** Label aksi & tooltip saat belum disalin. */
    label?: string;
    /** Tampilkan teks di samping ikon (dipakai di luar tabel padat). */
    showText?: boolean;
    className?: string;
};

/**
 * Tombol salin ke clipboard dengan umpan balik jujur: ikon berubah
 * menjadi centang + label "Tersalin" hanya setelah clipboard benar-benar
 * ditulis. Area sentuh diperluas agar tetap nyaman disentuh walau
 * glyph-nya kecil.
 */
export function CopyButton({
    value,
    label = 'Salin kode aset',
    showText = false,
    className,
}: Props) {
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timer.current) {
                clearTimeout(timer.current);
            }
        },
        [],
    );

    const copy = () => {
        navigator.clipboard
            ?.writeText(value)
            .then(() => {
                setCopied(true);

                if (timer.current) {
                    clearTimeout(timer.current);
                }

                timer.current = setTimeout(() => setCopied(false), 1800);
            })
            .catch(() => undefined);
    };

    const Icon = copied ? Check : Copy;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        copy();
                    }}
                    aria-label={copied ? 'Kode tersalin' : label}
                    className={cn(
                        'relative inline-flex items-center justify-center gap-1.5 rounded-sm text-fc-ink-muted transition-colors hover:text-fc-ink focus-visible:ring-2 focus-visible:ring-fc-primary/50 focus-visible:outline-none',
                        showText ? 'h-7 px-2 text-xs font-medium' : 'size-7',
                        'after:absolute after:-inset-1.5 after:content-[""]',
                        className,
                    )}
                >
                    <Icon
                        className={cn('size-3.5', copied && 'text-fc-green')}
                        aria-hidden
                    />
                    {showText && <span>{copied ? 'Tersalin' : 'Salin'}</span>}
                </button>
            </TooltipTrigger>
            <TooltipContent side="top">
                {copied ? 'Tersalin ke clipboard' : label}
            </TooltipContent>
        </Tooltip>
    );
}
