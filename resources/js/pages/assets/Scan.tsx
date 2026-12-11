import { Link, router, usePage } from '@inertiajs/react';
import { Html5Qrcode } from 'html5-qrcode';
import {
    ArrowLeftRight,
    BadgeCheck,
    Barcode,
    Boxes,
    Camera,
    CircleAlert,
    ClipboardCheck,
    ExternalLink,
    Keyboard,
    Lightbulb,
    Loader2,
    MapPin,
    QrCode,
    ScanLine,
    TriangleAlert,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { assetStatusLabel, StatusBadge } from '@/lib/asset-status';
import { cn } from '@/lib/utils';
import { create as transferCreateRoute } from '@/routes/tenant/asset-transfers';
import {
    scanLookup,
    show as showRoute,
    update as updateRoute,
} from '@/routes/tenant/assets';

type Classification = {
    id: string;
    code: string | null;
    name: string;
};

type ScannedAsset = {
    id: string;
    kode_asset: string | null;
    status: string;
    condition: string | null;
    serial_number: string | null;
    pic: string[] | null;
    photo_url: string[];
    asset_type: string | null;
    item: { id: string; name: string; code: string } | null;
    location: { id: string; name: string } | null;
    department: { id_department: string; nama_department: string } | null;
    asset_group: Classification | null;
    asset_category: Classification | null;
    asset_cluster: Classification | null;
    asset_sub_cluster: Classification | null;
};

type SessionScan = {
    asset: ScannedAsset;
    scannedAt: Date;
    verified: boolean;
};

const SCANNER_ID = 'asset-scanner-region';

const CONDITION_OPTIONS = ['Baik', 'Rusak Ringan', 'Rusak Berat'] as const;

const CONDITION_CHIP: Record<string, string> = {
    Baik: 'bg-fc-green-tint text-fc-green-ink',
    'Rusak Ringan': 'bg-fc-amber-tint text-fc-amber-deep',
    'Rusak Berat': 'bg-fc-red-tint text-fc-red-deep',
};

const CONDITION_CHIP_FALLBACK = 'bg-fc-track text-fc-ink-muted';

type ScanMode = 'identifikasi' | 'batch';

const SCAN_MODES: { value: ScanMode; label: string }[] = [
    { value: 'identifikasi', label: 'Identifikasi' },
    { value: 'batch', label: 'Batch' },
];

function assetTypeLabel(value: string | null): string {
    if (value === 'fixed_asset') {
        return 'Aktiva Tetap';
    }

    if (value === 'equipment') {
        return 'Peralatan';
    }

    return value ?? '-';
}

function formatScanTime(date: Date): string {
    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function AssetScan() {
    const { tenant } = usePage().props as unknown as {
        tenant?: { code: string | number } | null;
    };
    const tenantCode = tenant?.code as string | number;
    const can = useCan();
    const canEdit = can.can('asset.edit');
    const canTransfer = can.can('asset.transfer.create');

    const [cameraActive, setCameraActive] = useState(false);
    const [startingCamera, setStartingCamera] = useState(false);
    const [manualCode, setManualCode] = useState('');
    const [searching, setSearching] = useState(false);
    const [result, setResult] = useState<ScannedAsset | null>(null);
    const [sessionScans, setSessionScans] = useState<SessionScan[]>([]);
    const [notFound, setNotFound] = useState<string | null>(null);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [updatingCondition, setUpdatingCondition] = useState(false);
    const [scanMode, setScanMode] = useState<ScanMode>('identifikasi');
    const [torchOn, setTorchOn] = useState(false);
    const [lookupMs, setLookupMs] = useState<number | null>(null);

    const scannerRef = useRef<Html5Qrcode | null>(null);
    const manualInputRef = useRef<HTMLInputElement>(null);
    const wedgeBufferRef = useRef('');
    const wedgeLastKeyRef = useRef(0);

    const stopCamera = useCallback(async () => {
        if (scannerRef.current) {
            try {
                await scannerRef.current.stop();
            } catch {
                // scanner sudah berhenti
            }

            scannerRef.current.clear();
            scannerRef.current = null;
        }

        setCameraActive(false);
        setTorchOn(false);
    }, []);

    const toggleTorch = async () => {
        const video = document.querySelector<HTMLVideoElement>(
            `#${SCANNER_ID} video`,
        );
        const stream =
            video?.srcObject instanceof MediaStream ? video.srcObject : null;
        const track = stream?.getVideoTracks()[0];

        if (!track) {
            toast.error('Kamera tidak aktif.');

            return;
        }

        const next = !torchOn;

        try {
            await track.applyConstraints({
                advanced: [{ torch: next }],
            } as unknown as MediaTrackConstraints);
            setTorchOn(next);
        } catch {
            toast.error('Lampu kamera tidak didukung di perangkat ini.');
        }
    };

    useEffect(() => {
        return () => {
            if (scannerRef.current) {
                scannerRef.current.stop().catch(() => undefined);
                scannerRef.current.clear();
            }
        };
    }, []);

    const markVerified = useCallback((assetId: string, code?: string) => {
        setSessionScans((previous) =>
            previous.map((scan) =>
                scan.asset.id === assetId ? { ...scan, verified: true } : scan,
            ),
        );
        setResult(null);

        // Jangan hapus kode yang sedang diketik user untuk unit berikutnya
        // (mis. saat batch auto-verifikasi berlaga dengan input baru).
        if (!code || manualInputRef.current?.value === code) {
            setManualCode('');
        }

        manualInputRef.current?.focus();
    }, []);

    const lookup = useCallback(
        async (code: string) => {
            setSearching(true);
            setNotFound(null);
            const startedAt = performance.now();

            try {
                const response = await fetch(
                    scanLookup.url({ tenant: tenantCode }, { query: { code } }),
                    {
                        headers: { Accept: 'application/json' },
                    },
                );

                if (!response.ok) {
                    const error = (await response.json().catch(() => ({}))) as {
                        message?: string;
                    };
                    setNotFound(error.message ?? 'Aset tidak ditemukan.');
                    setResult(null);
                    setLookupMs(null);

                    return;
                }

                const payload = (await response.json()) as {
                    asset: ScannedAsset;
                };
                const asset = payload.asset;
                setResult(asset);
                setLookupMs(performance.now() - startedAt);
                setSessionScans((previous) => {
                    const existing = previous.find(
                        (scan) => scan.asset.id === asset.id,
                    );

                    return [
                        {
                            asset,
                            scannedAt: new Date(),
                            verified: existing?.verified ?? false,
                        },
                        ...previous.filter(
                            (scan) => scan.asset.id !== asset.id,
                        ),
                    ].slice(0, 20);
                });

                if (scanMode === 'batch') {
                    markVerified(asset.id, asset.kode_asset ?? undefined);
                    toast.success(
                        `Unit ${asset.kode_asset} terverifikasi (Batch).`,
                    );
                }
            } catch {
                setNotFound('Terjadi kesalahan saat mencari aset.');
                setResult(null);
                setLookupMs(null);
            } finally {
                setSearching(false);
            }
        },
        [tenantCode, markVerified, scanMode],
    );

    // Decode callback kamera selalu memakai lookup terbaru (supaya ganti mode
    // saat kamera aktif tidak memakai closure lama).
    const lookupRef = useRef(lookup);

    useEffect(() => {
        lookupRef.current = lookup;
    }, [lookup]);

    const startCamera = async () => {
        setStartingCamera(true);
        setCameraError(null);

        try {
            const scanner = new Html5Qrcode(SCANNER_ID, { verbose: false });
            scannerRef.current = scanner;

            await scanner.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 260, height: 160 } },
                async (decodedText) => {
                    await stopCamera();
                    await lookupRef.current(decodedText.trim());
                },
                () => undefined,
            );

            setCameraActive(true);
        } catch {
            setCameraError(
                'Tidak dapat mengakses kamera. Periksa izin kamera atau gunakan mode manual.',
            );
            scannerRef.current?.clear();
            scannerRef.current = null;
        } finally {
            setStartingCamera(false);
        }
    };

    // Scanner USB bertindak sebagai keyboard cepat: rangkaian ketukan
    // beruntun diakhiri Enter diperlakukan sebagai satu kode pindai.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            const isTyping =
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement ||
                target?.isContentEditable === true;

            if (isTyping || event.metaKey || event.ctrlKey || event.altKey) {
                return;
            }

            const now = Date.now();

            if (event.key === 'Enter') {
                const code = wedgeBufferRef.current.trim();
                wedgeBufferRef.current = '';

                if (code.length >= 3) {
                    event.preventDefault();
                    void lookup(code);
                }

                return;
            }

            if (event.key.length !== 1) {
                return;
            }

            if (now - wedgeLastKeyRef.current > 80) {
                wedgeBufferRef.current = event.key;
            } else {
                wedgeBufferRef.current += event.key;
            }

            wedgeLastKeyRef.current = now;
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lookup]);

    const handleManualSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!manualCode.trim()) {
            return;
        }

        void lookup(manualCode.trim());
    };

    const updateCondition = (condition: string) => {
        if (!result || updatingCondition || result.condition === condition) {
            return;
        }

        const assetId = result.id;
        setUpdatingCondition(true);

        router.patch(
            updateRoute({ tenant: tenantCode, asset: assetId }).url,
            { condition },
            {
                preserveState: true,
                onSuccess: () => {
                    setResult((previous) =>
                        previous && previous.id === assetId
                            ? { ...previous, condition }
                            : previous,
                    );
                    setSessionScans((previous) =>
                        previous.map((scan) =>
                            scan.asset.id === assetId
                                ? {
                                      ...scan,
                                      asset: { ...scan.asset, condition },
                                  }
                                : scan,
                        ),
                    );
                    toast.success(`Kondisi aset diperbarui: ${condition}.`);
                },
                onError: () => {
                    toast.error('Gagal memperbarui kondisi aset.');
                },
                onFinish: () => {
                    setUpdatingCondition(false);
                },
            },
        );
    };

    const verifyAndContinue = () => {
        if (!result) {
            return;
        }

        markVerified(result.id);
        toast.success('Unit terverifikasi untuk sesi ini.');
    };

    const chain = result
        ? [
              result.asset_group,
              result.asset_category,
              result.asset_cluster,
              result.asset_sub_cluster,
          ]
              .filter(Boolean)
              .map((level) => level?.name)
              .join(' › ')
        : '';

    const verifiedCount = sessionScans.filter((scan) => scan.verified).length;
    const followUpCount = sessionScans.filter(
        (scan) =>
            (scan.asset.condition !== null &&
                scan.asset.condition !== 'Baik') ||
            scan.asset.status === 'RPR',
    ).length;
    const lastLocation = sessionScans[0]?.asset.location?.name ?? '—';
    const quickCodes = [
        ...new Set(
            sessionScans.map((scan) => scan.asset.kode_asset).filter(Boolean),
        ),
    ].slice(0, 3) as string[];
    const lookupSeconds =
        lookupMs === null
            ? null
            : Math.max(0.1, Math.round(lookupMs / 100) / 10);
    const resultVerified = result
        ? (sessionScans.find((scan) => scan.asset.id === result.id)?.verified ??
          false)
        : false;

    return (
        <div className="min-h-[100dvh] bg-fc-canvas p-4 text-fc-ink md:p-6">
            <div className="mx-auto w-full max-w-[1280px]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5] text-fc-ink">
                            Stasiun Pemindaian Barcode &amp; QR
                        </h1>
                        <p className="mt-1 text-[13px] text-fc-ink-muted">
                            Verifikasi fisik unit, pembaruan kondisi cepat, dan
                            pencatatan riwayat pemindaian
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex h-8 items-center gap-1 rounded-lg bg-fc-track p-1">
                            {SCAN_MODES.map((mode) => (
                                <button
                                    key={mode.value}
                                    type="button"
                                    aria-pressed={scanMode === mode.value}
                                    onClick={() => setScanMode(mode.value)}
                                    className={cn(
                                        'rounded-md px-3 text-[12px] font-medium',
                                        scanMode === mode.value
                                            ? 'bg-fc-canvas text-fc-ink shadow-fc'
                                            : 'text-fc-ink-muted',
                                    )}
                                >
                                    {mode.label}
                                </button>
                            ))}
                        </div>
                        <span className="inline-flex h-7 items-center rounded-full bg-fc-primary-tint px-3 text-xs font-semibold text-fc-indigo-ink tabular-nums">
                            {sessionScans.length} Terpindai
                        </span>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
                    {[
                        {
                            label: 'Dipindai Sesi Ini',
                            value: `${sessionScans.length} Unit`,
                            icon: QrCode,
                            cardClass: 'bg-fc-primary-tint',
                            borderClass: 'border-fc-primary/10',
                            labelClass: 'text-fc-indigo-ink',
                            iconClass: 'text-fc-primary',
                        },
                        {
                            label: 'Cocok & Terverifikasi',
                            value: `${verifiedCount} Unit`,
                            icon: BadgeCheck,
                            cardClass: 'bg-fc-green-tint',
                            borderClass: 'border-fc-green/10',
                            labelClass: 'text-fc-green-ink',
                            iconClass: 'text-fc-green-ink',
                        },
                        {
                            label: 'Butuh Tindak Lanjut',
                            value: `${followUpCount} Unit`,
                            icon: TriangleAlert,
                            cardClass: 'bg-fc-red-tint',
                            borderClass: 'border-fc-red/10',
                            labelClass: 'text-fc-red-deep',
                            iconClass: 'text-fc-red-deep',
                        },
                        {
                            label: 'Lokasi Aktif Sesi',
                            value: lastLocation,
                            icon: MapPin,
                            cardClass: 'bg-fc-teal-tint',
                            borderClass: 'border-fc-teal/10',
                            labelClass: 'text-fc-teal-ink',
                            iconClass: 'text-fc-teal-ink',
                        },
                    ].map((card) => (
                        <div
                            key={card.label}
                            className={cn(
                                'flex items-center justify-between gap-3 rounded-[10px] border p-4 shadow-fc',
                                card.borderClass,
                                card.cardClass,
                            )}
                        >
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        'truncate text-[12px] leading-4 font-medium',
                                        card.labelClass,
                                    )}
                                >
                                    {card.label}
                                </p>
                                <p className="mt-1 truncate font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5] text-fc-ink">
                                    {card.value}
                                </p>
                            </div>
                            <span
                                className={cn(
                                    'flex size-10 shrink-0 items-center justify-center rounded-lg bg-fc-canvas',
                                    card.iconClass,
                                )}
                            >
                                <card.icon className="size-5" />
                            </span>
                        </div>
                    ))}
                </div>

                {notFound ? (
                    <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-4 text-[13px] text-fc-red-deep">
                        <CircleAlert className="mt-0.5 size-4 shrink-0" />
                        {notFound}
                    </div>
                ) : null}

                <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
                    <div className="space-y-6">
                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary">
                                        <ScanLine className="size-[18px]" />
                                    </span>
                                    <div>
                                        <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">
                                            Jendela Pemindai Optik
                                        </h2>
                                        <p className="text-[12px] font-medium text-fc-primary">
                                            Mode:{' '}
                                            {scanMode === 'batch'
                                                ? 'Batch Cepat'
                                                : 'Identifikasi Unit'}
                                        </p>
                                    </div>
                                </div>
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold',
                                        cameraActive
                                            ? 'bg-fc-green-tint text-fc-green-ink'
                                            : 'bg-fc-track text-fc-ink-muted',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'size-2 rounded-full',
                                            cameraActive
                                                ? 'bg-fc-green-ink'
                                                : 'bg-fc-ink-muted',
                                        )}
                                    />
                                    {cameraActive ? 'Fokus Otomatis' : 'Siaga'}
                                </span>
                            </div>

                            <div className="relative mt-5 flex h-[263px] flex-col items-center justify-center overflow-hidden rounded-[10px] border border-fc-border bg-fc-track p-5">
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(37,34,30,0.06),transparent_45%),radial-gradient(circle_at_82%_80%,rgba(37,34,30,0.05),transparent_40%)]"
                                />
                                <div
                                    id={SCANNER_ID}
                                    className="absolute inset-0 [&_img]:hidden [&_select]:hidden [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
                                />

                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-5 left-5 z-10 size-6 rounded-tl-lg border-t-[3px] border-l-[3px] border-fc-primary"
                                />
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-5 right-5 z-10 size-6 rounded-tr-lg border-t-[3px] border-r-[3px] border-fc-primary"
                                />
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute bottom-5 left-5 z-10 size-6 rounded-bl-lg border-b-[3px] border-l-[3px] border-fc-primary"
                                />
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute right-5 bottom-5 z-10 size-6 rounded-br-lg border-r-[3px] border-b-[3px] border-fc-primary"
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'pointer-events-none absolute top-1/2 right-5 left-5 z-10 h-0.5 bg-fc-red',
                                        cameraActive
                                            ? 'animate-pulse'
                                            : 'opacity-60',
                                    )}
                                />

                                {/* Tag simulasi hanya tampil saat kamera mati — saat kamera
                                    aktif, area tengah stage harus bebas agar
                                    barcode fisik terlihat jelas. */}
                                {!cameraActive ? (
                                    <div className="relative z-10 w-full max-w-[320px] rounded-[10px] border border-fc-border-soft bg-fc-canvas p-3 shadow-fc">
                                        <div className="flex items-center justify-between gap-3 border-b border-fc-border-soft pb-2">
                                            <p className="text-[11px] font-semibold tracking-[0.55px] text-fc-indigo-ink uppercase">
                                                Opti-Asset · Tag Fisik
                                            </p>
                                            <p className="font-mono text-[11px] font-semibold text-fc-ink-muted tabular-nums">
                                                {result?.kode_asset ?? '—'}
                                            </p>
                                        </div>
                                        <div className="mt-3 flex items-center gap-3">
                                            <span className="flex size-16 shrink-0 items-center justify-center rounded-md border border-fc-border-soft bg-fc-canvas">
                                                <QrCode className="size-12 text-fc-ink" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold text-fc-ink">
                                                    {result?.item?.name ??
                                                        'Tag Fisik Aset'}
                                                </p>
                                                <p className="mt-0.5 truncate text-[11px] font-semibold text-fc-ink-muted">
                                                    {result?.location?.name ??
                                                        'Arahkan kamera ke barcode'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : null}

                                <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-fc-border bg-fc-canvas p-1.5 shadow-fc">
                                    {cameraActive ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => void stopCamera()}
                                            className="h-8 gap-1.5 rounded-full border-fc-border px-3.5 text-xs font-semibold"
                                        >
                                            <Camera className="size-4" />
                                            Berhenti
                                        </Button>
                                    ) : (
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => void startCamera()}
                                            disabled={startingCamera}
                                            className="h-8 gap-1.5 rounded-full bg-fc-primary px-3.5 text-xs font-semibold text-white hover:bg-fc-primary-hover dark:text-fc-canvas"
                                        >
                                            {startingCamera ? (
                                                <Loader2 className="size-4 animate-spin" />
                                            ) : (
                                                <Camera className="size-4" />
                                            )}
                                            Mulai Kamera
                                        </Button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            manualInputRef.current?.focus()
                                        }
                                        className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-fc-ink-muted transition-colors hover:bg-fc-track hover:text-fc-ink"
                                    >
                                        <Keyboard className="size-4" />
                                        Ketik Kode
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!cameraActive}
                                        onClick={() => void toggleTorch()}
                                        className={cn(
                                            'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                                            torchOn
                                                ? 'bg-fc-amber-tint text-fc-amber-deep'
                                                : 'text-fc-ink-muted hover:bg-fc-track hover:text-fc-ink',
                                        )}
                                    >
                                        <Lightbulb className="size-4" />
                                        Lampu
                                    </button>
                                </div>
                            </div>

                            {cameraError ? (
                                <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-3 text-xs text-fc-red-deep">
                                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                                    {cameraError}
                                </div>
                            ) : null}

                            <form
                                onSubmit={handleManualSubmit}
                                className="mt-5"
                            >
                                <p className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                    Input Scanner USB / Kode Manual
                                </p>
                                <div className="mt-2 flex gap-2">
                                    <div className="relative min-w-0 flex-1">
                                        <Barcode className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-fc-ink-muted" />
                                        <input
                                            id="manual-scan-code"
                                            ref={manualInputRef}
                                            value={manualCode}
                                            onChange={(event) =>
                                                setManualCode(
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Arahkan scanner USB atau ketik kode (mis. AST-IT-041)"
                                            autoComplete="off"
                                            className="h-9 w-full rounded-[13px] border border-fc-border bg-fc-canvas pr-4 pl-11 font-mono text-[13px] text-fc-ink outline-none placeholder:font-sans placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={
                                            searching || !manualCode.trim()
                                        }
                                        className="h-9 shrink-0 gap-2 rounded-lg bg-fc-teal-ink px-5 text-[13px] font-semibold text-white hover:bg-fc-teal dark:text-fc-canvas"
                                    >
                                        {searching ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : (
                                            <Barcode className="size-4" />
                                        )}
                                        Cek Kode
                                    </Button>
                                </div>
                                <p className="mt-2 text-xs text-fc-ink-muted">
                                    Scanner USB: arahkan scanner di mana saja di
                                    halaman ini lalu tekan Enter — kode otomatis
                                    diperiksa.
                                </p>

                                {quickCodes.length > 0 ? (
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        <span className="text-[11px] font-semibold text-fc-ink-muted">
                                            Uji Cepat:
                                        </span>
                                        {quickCodes.map((code) => (
                                            <button
                                                key={code}
                                                type="button"
                                                onClick={() =>
                                                    void lookup(code)
                                                }
                                                className="inline-flex h-[22px] items-center rounded-md bg-fc-primary-tint px-2 text-[11px] font-semibold text-fc-indigo-ink tabular-nums"
                                            >
                                                {code}
                                            </button>
                                        ))}
                                    </div>
                                ) : null}
                            </form>
                        </section>
                    </div>

                    <div className="space-y-6">
                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="flex items-center gap-2 font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">
                                    <BadgeCheck className="size-[18px] text-fc-primary" />
                                    Unit Teridentifikasi
                                </h2>
                                {result ? (
                                    <span className="inline-flex rounded-md bg-fc-green-tint px-2 py-1 text-[11px] font-semibold text-fc-green-ink">
                                        Cocok
                                        {resultVerified
                                            ? ' · sesi ini'
                                            : lookupSeconds !== null
                                              ? ' · ' + lookupSeconds + ' dtk'
                                              : ''}
                                    </span>
                                ) : null}
                            </div>

                            {result ? (
                                <div className="mt-5">
                                    <div className="rounded-[10px] border border-fc-border-soft bg-fc-canvas p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                {result.photo_url?.[0] ? (
                                                    <img
                                                        src={
                                                            result.photo_url[0]
                                                        }
                                                        alt="Foto aset"
                                                        className="size-11 shrink-0 rounded-lg border border-fc-sky/20 object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-fc-sky-tint text-fc-sky">
                                                        <Boxes className="size-5" />
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate text-[12px] font-medium text-fc-indigo-ink">
                                                        {result.kode_asset ??
                                                            '—'}
                                                        {' · '}
                                                        {assetTypeLabel(
                                                            result.asset_type,
                                                        )}
                                                    </p>
                                                    <p className="mt-1 truncate font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">
                                                        {result.item?.name ??
                                                            'Aset'}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 flex-wrap gap-1.5">
                                                <StatusBadge
                                                    value={result.status}
                                                    withIcon={false}
                                                />
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-md px-2 py-1 text-[11px] font-semibold',
                                                        CONDITION_CHIP[
                                                            result.condition ??
                                                                ''
                                                        ] ??
                                                            CONDITION_CHIP_FALLBACK,
                                                    )}
                                                >
                                                    {result.condition ?? '-'}
                                                </span>
                                            </div>
                                        </div>

                                        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-fc-border-soft pt-4">
                                            <div>
                                                <dt className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                    Klasifikasi
                                                </dt>
                                                <dd className="mt-1 truncate text-[13px] font-semibold text-fc-ink">
                                                    {chain ||
                                                        result.asset_group
                                                            ?.name ||
                                                        '—'}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                    Lokasi Tercatat
                                                </dt>
                                                <dd className="mt-1 truncate text-[13px] font-semibold text-fc-ink">
                                                    {result.location?.name ??
                                                        '—'}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                    Pemegang (PIC)
                                                </dt>
                                                <dd className="mt-1 truncate text-[13px] font-semibold text-fc-indigo-ink">
                                                    {(result.pic?.length ?? 0) >
                                                    0
                                                        ? (
                                                              result.pic ?? []
                                                          ).join(', ')
                                                        : '—'}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                    Nomor Seri
                                                </dt>
                                                <dd className="mt-1 truncate font-mono text-[13px] font-semibold text-fc-ink tabular-nums">
                                                    {result.serial_number ??
                                                        '—'}
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="mt-4 border-t border-fc-border-soft pt-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">
                                                    Perbarui Kondisi
                                                    {!canEdit
                                                        ? ' (memerlukan izin edit aset)'
                                                        : ''}
                                                </p>
                                                <p className="text-xs text-fc-ink-muted">
                                                    Status siklus:{' '}
                                                    {assetStatusLabel(
                                                        result.status,
                                                    )}
                                                </p>
                                            </div>
                                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                                {CONDITION_OPTIONS.map(
                                                    (condition) => (
                                                        <button
                                                            key={condition}
                                                            type="button"
                                                            disabled={
                                                                !canEdit ||
                                                                updatingCondition ||
                                                                result.condition ===
                                                                    condition
                                                            }
                                                            onClick={() =>
                                                                updateCondition(
                                                                    condition,
                                                                )
                                                            }
                                                            aria-pressed={
                                                                result.condition ===
                                                                condition
                                                            }
                                                            className={cn(
                                                                'inline-flex h-[22px] items-center rounded-md px-2 text-[11px] font-semibold transition-opacity disabled:cursor-not-allowed',
                                                                CONDITION_CHIP[
                                                                    condition
                                                                ],
                                                                result.condition ===
                                                                    condition
                                                                    ? 'ring-2 ring-fc-ink/20'
                                                                    : 'opacity-80 hover:opacity-100 disabled:opacity-50',
                                                            )}
                                                        >
                                                            {condition}
                                                        </button>
                                                    ),
                                                )}
                                                {updatingCondition ? (
                                                    <Loader2 className="size-4 animate-spin text-fc-ink-muted" />
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                        <Button
                                            type="button"
                                            onClick={verifyAndContinue}
                                            disabled={resultVerified}
                                            className="h-12 flex-1 gap-2 rounded-lg bg-fc-teal-ink text-[13px] font-semibold text-white hover:bg-fc-teal disabled:opacity-60 dark:text-fc-canvas"
                                        >
                                            <ClipboardCheck className="size-4" />
                                            {resultVerified
                                                ? 'Sudah Terverifikasi'
                                                : scanMode === 'batch'
                                                  ? 'Verifikasi Batch'
                                                  : 'Verifikasi & Lanjut'}
                                        </Button>
                                        {canTransfer ? (
                                            <Link
                                                href={
                                                    transferCreateRoute({
                                                        tenant: tenantCode,
                                                    }).url +
                                                    '?asset_id=' +
                                                    encodeURIComponent(
                                                        result.id,
                                                    )
                                                }
                                                className="inline-flex flex-1"
                                            >
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="h-12 w-full gap-2 rounded-lg border-fc-sky/10 bg-fc-sky-tint text-[13px] font-semibold text-fc-sky-deep hover:bg-fc-sky-tint"
                                                >
                                                    <ArrowLeftRight className="size-4" />
                                                    Catat Mutasi
                                                </Button>
                                            </Link>
                                        ) : null}
                                        <Link
                                            href={
                                                showRoute({
                                                    tenant: tenantCode,
                                                    asset: result.id,
                                                }).url
                                            }
                                            className="inline-flex flex-1"
                                        >
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="h-12 w-full gap-2 rounded-lg border-fc-primary/10 bg-fc-primary-tint text-[13px] font-semibold text-fc-indigo-ink hover:bg-fc-primary-tint"
                                            >
                                                <ExternalLink className="size-4" />
                                                Detail Unit
                                            </Button>
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-5 flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-fc-border bg-fc-canvas px-6 py-12 text-center">
                                    <span className="flex size-12 items-center justify-center rounded-xl bg-fc-track text-fc-ink-muted">
                                        <QrCode className="size-6" />
                                    </span>
                                    <p className="text-sm font-semibold text-fc-ink">
                                        Belum ada unit teridentifikasi
                                    </p>
                                    <p className="max-w-xs text-xs leading-5 text-fc-ink-muted">
                                        Pindai barcode dengan kamera, arahkan
                                        scanner USB, atau ketik kode aset untuk
                                        menampilkan unit.
                                    </p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">
                                    Riwayat Scan Sesi Ini
                                </h2>
                                <span className="inline-flex rounded-md bg-fc-primary-tint px-2 py-1 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">
                                    {sessionScans.length} Unit
                                </span>
                            </div>

                            {sessionScans.length === 0 ? (
                                <p className="mt-4 rounded-[10px] border border-dashed border-fc-border bg-fc-canvas px-4 py-8 text-center text-[13px] text-fc-ink-muted">
                                    Belum ada pemindaian pada sesi ini.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-2">
                                    {sessionScans.map((scan) => (
                                        <button
                                            key={scan.asset.id}
                                            type="button"
                                            onClick={() => {
                                                setResult(scan.asset);
                                                setLookupMs(null);
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg border border-fc-border-soft bg-fc-canvas p-3 text-left transition-colors hover:border-fc-primary/40"
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[13px] font-semibold text-fc-ink">
                                                    <span className="font-mono tabular-nums">
                                                        {scan.asset
                                                            .kode_asset ?? '-'}
                                                    </span>
                                                    {' · '}
                                                    {scan.asset.item?.name ??
                                                        'Aset'}
                                                </span>
                                                <span className="mt-0.5 block truncate text-[11px] font-semibold text-fc-ink-muted tabular-nums">
                                                    {formatScanTime(
                                                        scan.scannedAt,
                                                    )}
                                                    {' · '}
                                                    {scan.asset.location
                                                        ?.name ?? '-'}
                                                </span>
                                            </span>
                                            <span
                                                className={cn(
                                                    'inline-flex shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold',
                                                    scan.verified
                                                        ? 'bg-fc-green-tint text-fc-green-ink'
                                                        : (CONDITION_CHIP[
                                                              scan.asset
                                                                  .condition ??
                                                                  ''
                                                          ] ??
                                                              CONDITION_CHIP_FALLBACK),
                                                )}
                                            >
                                                {scan.verified
                                                    ? 'Terverifikasi'
                                                    : (scan.asset.condition ??
                                                      assetStatusLabel(
                                                          scan.asset.status,
                                                      ))}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
}
