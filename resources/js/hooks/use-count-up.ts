import { useEffect, useRef, useState } from 'react';

/**
 * Ease-out eksponensial (DESIGN.md — Motion): melesat cepat di awal,
 * melambat halus menuju nilai akhir. Tanpa bounce/elastic.
 */
const easeOutExpo = (t: number): number =>
    t === 1 ? 1 : 1 - Math.pow(2, -10 * t);

const prefersReducedMotion = (): boolean =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Count-up halus menuju `target` (naik/turun saat props berubah).
 * Saat `prefers-reduced-motion` aktif nilai langsung final — animasi
 * adalah pelengkap, bukan pembawa informasi. Hanya nilai yang berubah;
 * render pemanggil yang menentukan format tampil.
 */
export function useCountUp(target: number, duration = 700): number {
    const [value, setValue] = useState(0);
    const latestRef = useRef(0);
    const startedRef = useRef(false);
    const frameRef = useRef<number | null>(null);

    useEffect(() => {
        const from = startedRef.current ? latestRef.current : 0;

        startedRef.current = true;

        if (prefersReducedMotion() || from === target) {
            latestRef.current = target;
            setValue(target);

            return;
        }

        const start = performance.now();

        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const next = from + (target - from) * easeOutExpo(t);

            latestRef.current = next;
            setValue(next);

            frameRef.current = t < 1 ? requestAnimationFrame(tick) : null;
        };

        frameRef.current = requestAnimationFrame(tick);

        return () => {
            if (frameRef.current !== null) {
                cancelAnimationFrame(frameRef.current);
                frameRef.current = null;
            }
        };
    }, [target, duration]);

    return value;
}
