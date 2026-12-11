# Scan Barcode Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `resources/js/pages/assets/Scan.tsx` to match the FigCraft screen "Opti-Asset — Scan Barcode Desktop (1440px)" (+ mobile 390px variant), keeping every current behavior working.

**Architecture:** Single-file page rewrite in place. All new visuals use existing `fc-*` Tailwind tokens from `resources/css/app.css` (values already match the FigCraft palette), so dark mode works unchanged. New page-local state only: `scanMode`, timing, quick chips, torch flag. No backend, controller, model, route, or dependency changes.

**Tech Stack:** Laravel 12, Inertia v3 + React 19 + TypeScript, Tailwind v4, `html5-qrcode`, lucide-react, `fc-*` design tokens.

**Spec:** `docs/superpowers/specs/2026-12-11-scan-barcode-redesign-design.md`

## Global Constraints

- Only file allowed to change: `resources/js/pages/assets/Scan.tsx` (+ plan/spec docs already written).
- No opname anywhere: mode selector has exactly two segments (`Identifikasi`, `Batch`); unit card shows **Nomor Seri** (not "Opname Terakhir").
- Colors/typography only via `fc-*` tokens (`bg-fc-panel`, `border-fc-border`, `text-fc-ink-muted`, `font-jakarta`, …). No hardcoded hex, no new CSS.
- Status chips for siklus aset tetap pakai `StatusBadge` dari `@/lib/asset-status` (Status Lock Rule).
- No fake data: quick chips come from the live session only.
- Indonesian copy, existing code style (Prettier config, 4-space indent, `cn()` helper).
- Every task ends with: `npm run types:check` + `npx prettier --check resources/js/pages/assets/Scan.tsx` + git commit.

## Review Focus

- **Camera blocked/denied** (permission off, insecure context): user must see `cameraError` message and still be able to type/scan USB. Pinned in Task 2.
- **USB wedge double-fires while typing in the manual input**: the `isTyping` guard in the keydown listener must survive the rewrite. Pinned in Task 2.
- **Batch mode auto-verify**: after lookup success the unit must be marked verified AND pushed to session history with `verified: true`, then input cleared and refocused. Pinned in Task 4.
- **Dark mode regression**: any hardcoded hex/gray breaks the dark theme; `types:check` won't catch it — verify visually via tokens. Pinned in Task 4.
- **Overflow**: very long item names / locations must truncate inside cards, not stretch the layout. Pinned in Task 3.

---

### Task 1: Page shell — title row, mode selector, summary cards

**Files:**
- Modify: `resources/js/pages/assets/Scan.tsx` (top state + return, replacing lines ~95–115 and ~366–460 region)

**Interfaces:**
- Consumes: existing `sessionScans`, `verifiedCount`, `followUpCount`, `lastLocation` computed values (keep as-is).
- Produces: `type ScanMode = 'identifikasi' | 'batch'`, state `scanMode`/`setScanMode`, and a `SCAN_MODES: { value: ScanMode; label: string }[]` const consumed by Task 2's stage subtitle and Task 3's action label.

- [ ] **Step 1: Add mode state**

Add near existing state (after `updatingCondition`):

```tsx
type ScanMode = 'identifikasi' | 'batch';

const SCAN_MODES: { value: ScanMode; label: string }[] = [
    { value: 'identifikasi', label: 'Identifikasi' },
    { value: 'batch', label: 'Batch' },
];
```

and `const [scanMode, setScanMode] = useState<ScanMode>('identifikasi');`.

- [ ] **Step 2: Replace the outer wrapper + title row + summary cards** (everything from the outer `<div>` through the end of the summary-cards `grid`)

Structure (exact classes per FigCraft):
- Outer: keep the old page wrapper for spacing — `<div className="min-h-[100dvh] bg-fc-canvas p-4 text-fc-ink md:p-6">` with inner `<div className="mx-auto w-full max-w-[1280px]">`; drop the old back-button row and `max-w-[1100px]`.
- Title row: `flex flex-wrap items-start justify-between gap-3` → left: `<h1 className="font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5] text-fc-ink">Stasiun Pemindaian Barcode & QR</h1>` + subtitle `<p className="mt-1 text-[13px] text-fc-ink-muted">Verifikasi fisik unit, pembaruan kondisi cepat, dan pencatatan sesi opname</p>`; right: mode selector + chip.
- Mode selector: `<div className="flex h-8 items-center gap-1 rounded-lg bg-fc-track p-1">` with one button per `SCAN_MODES` entry: active = `rounded-md bg-white px-3 text-[12px] font-medium text-fc-ink shadow-fc`, inactive = `rounded-md px-3 text-[12px] font-medium text-fc-ink-muted`; `aria-pressed={scanMode === mode.value}`, `onClick={() => setScanMode(mode.value)}`.
- Terpindai chip: keep `{sessionScans.length} Terpindai` styled as `inline-flex h-7 items-center rounded-full bg-fc-primary-tint px-3 text-xs font-semibold text-fc-indigo-ink tabular-nums` (unchanged).
- Summary cards: `mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4`, one card per existing metric (Dipindai Sesi Ini / Cocok & Terverifikasi / Butuh Tindak Lanjut / Lokasi Aktif Sesi) with: `flex items-center justify-between gap-3 rounded-[10px] border p-4 shadow-fc` where border = `border-fc-primary/10`, `border-fc-green/10`, `border-fc-red/10`, `border-fc-teal/10` per card tint; icon box `flex size-10 items-center justify-center rounded-lg bg-white text-fc-primary` (swap `text-fc-*` per card: primary, green-ink, red-deep, teal-ink) with `<card.icon className="size-5" />`; label `text-[12px] font-medium leading-4` (per tint: `text-fc-indigo-ink`, `text-fc-green-ink`, `text-fc-red-deep`, `text-fc-teal-ink`); value `mt-1 font-jakarta text-[22px] leading-7 font-semibold tracking-[-0.5] text-fc-ink`.
- Keep the `notFound` banner right after the cards, restyled: `mt-4 flex items-start gap-2 rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-4 text-[13px] text-fc-red-deep`.

- [ ] **Step 3: Wire the workspace grid skeleton**

Replace the old `mt-6 grid items-start gap-6 lg:grid-cols-2` with:

```tsx
<div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
    <div className="space-y-6">{/* Task 2 lands here */}</div>
    <div className="space-y-6">{/* Task 3 lands here */}</div>
</div>
```

(Placeholder comments are temporary; Tasks 2–3 replace them.)

- [ ] **Step 4: Verify + commit**

Run: `npm run types:check` and `npx prettier --check resources/js/pages/assets/Scan.tsx`
Expected: no errors (page will render with old scanner/unit sections inside the new shell — acceptable intermediate state).
Commit: `git add resources/js/pages/assets/Scan.tsx && git commit -m "redesign(scan): shell halaman, pemilih mode, dan kartu ringkasan sesuai FigCraft"`

---

### Task 2: Left column — scanner panel with optical stage, HUD, USB/manual input

**Files:**
- Modify: `resources/js/pages/assets/Scan.tsx` (replace left column placeholder from Task 1; consumes existing `cameraActive`, `startCamera`, `stopCamera`, `startingCamera`, `cameraError`, `lookup`, `handleManualSubmit`, `manualCode`, `searching`, `manualInputRef`)

**Interfaces:**
- Consumes: `scanMode` (Task 1), camera + lookup handlers (existing).
- Produces: stage subtitle string `Mode: ${scanMode === 'batch' ? 'Batch Cepat' : 'Identifikasi Unit'}`; `quickCodes: string[]` (defined in this task, consumed by Task 3 chip row — actually chips live in this task; see Step 6); torch toggle button handler `toggleTorch` with `torchOn` state.

- [ ] **Step 1: Scanner section shell**

`<section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">`. Header row `flex flex-wrap items-center justify-between gap-3`: left cluster `flex items-center gap-3` → icon box `flex size-8 items-center justify-center rounded-lg bg-fc-primary-tint text-fc-primary` with `<ScanLine className="size-[18px]" />`; text block: `<h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">Jendela Pemindai Optik</h2>` + `<p className="text-[12px] font-medium text-fc-primary">Mode: {scanMode === 'batch' ? 'Batch Cepat' : 'Identifikasi Unit'}</p>`. Right: existing status chip restyled to `inline-flex items-center gap-1.5 rounded-full bg-fc-green-tint px-3 py-1 text-[11px] font-semibold text-fc-green-ink` (active) / `bg-fc-track text-fc-ink-muted` (siaga), dot `size-2 rounded-full bg-fc-green-ink` / `bg-fc-ink-muted`.

- [ ] **Step 2: Optical stage**

`<div className="relative mt-5 flex h-[263px] flex-col items-center justify-center overflow-hidden rounded-[10px] border border-fc-border bg-fc-track p-5">`:
- Subtle texture (no new CSS): `<span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(37,34,30,0.06),transparent_45%),radial-gradient(circle_at_82%_80%,rgba(37,34,30,0.05),transparent_40%)]" />`.
- Camera mount: `<div id={SCANNER_ID} className="absolute inset-0 [&_img]:hidden [&_select]:hidden [&_video]:h-full [&_video]:w-full [&_video]:object-cover" />` (unchanged behavior).
- Reticle: four `<span aria-hidden>` corners `absolute size-6 border-[3px] border-fc-primary` with per-corner rounded classes (`rounded-tl-lg border-t border-l`, etc.) positioned `top-5 left-5` / `top-5 right-5` / `bottom-5 left-5` / `bottom-5 right-5`; z-10, pointer-events-none.
- Laser line: `pointer-events-none absolute right-5 left-5 z-10 h-0.5 bg-fc-red` + `top-1/2` + (`animate-pulse` when `cameraActive`, else `opacity-60`).
- Simulated physical tag card (always visible; shows live `result` when present, same data mapping as today's placeholder card): wrapper `relative z-10 w-full max-w-[320px]` → card `rounded-[10px] border border-fc-border-soft bg-white p-3 shadow-fc`; top row `flex items-center justify-between gap-3 border-b border-fc-border-soft pb-2`: left `<p className="text-[11px] font-semibold tracking-[0.55px] text-fc-indigo-ink uppercase">Opti-Asset · Tag Fisik</p>`, right `<p className="font-mono text-[11px] font-semibold text-fc-ink-muted tabular-nums">{result?.kode_asset ?? '—'}</p>`; body row `mt-3 flex items-center gap-3`: QR box `flex size-16 shrink-0 items-center justify-center rounded-md border border-fc-border-soft bg-white` with `<QrCode className="size-12 text-fc-ink" />`; text: name `<p className="truncate text-[13px] font-semibold text-fc-ink">{result?.item?.name ?? 'Tag Fisik Aset'}</p>` + `<p className="mt-0.5 truncate text-[11px] font-semibold text-fc-ink-muted">{result?.location?.name ?? 'Arahkan kamera ke barcode'}</p>`.

- [ ] **Step 3: HUD pill**

Centered floating controls `absolute bottom-5 z-20 flex items-center gap-1 rounded-full border border-fc-border bg-white p-1.5 shadow-fc` (keep `left-1/2 -translate-x-1/2` positioning):
- Primary pill (existing start/stop logic): `h-8 gap-1.5 rounded-full bg-fc-primary px-3.5 text-xs font-semibold text-white hover:bg-fc-primary-hover` labeled `Mulai Kamera` / `Berhenti` with `<Camera />` (existing spinner when starting).
- Ghost pill "Ketik Kode": existing focus-manual-input button restyled `inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-fc-ink-muted transition-colors hover:bg-fc-track hover:text-fc-ink` with `<Keyboard className="size-4" />`.
- Ghost pill "Lampu": new button, same ghost classes, `<Lightbulb className="size-4" />` + `Lampu`; `disabled={!cameraActive}`; onClick `void toggleTorch()`.

- [ ] **Step 4: Torch implementation (best-effort)**

Add `const [torchOn, setTorchOn] = useState(false);`. In existing `stopCamera`, add `setTorchOn(false);` after `setCameraActive(false);` (so the lamp state resets when the camera stops). Then add `toggleTorch` (exact code — `html5-qrcode` does not expose the MediaStreamTrack, so read it from the rendered `<video>`; `torch` is not in TS's `MediaTrackConstraintSet`, hence the cast):

```tsx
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
```

(Style hint in HUD: when `torchOn`, render the Lampu pill with `bg-fc-amber-tint text-fc-amber-deep` instead of ghost muted. Names `toggleTorch`/`torchOn` are fixed.)

- [ ] **Step 5: USB / manual input block (inside the same section, below stage)**

Label `<p className="mt-5 text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">Input Scanner USB / Kode Manual</p>`; row `mt-2 flex gap-2`: input wrapper `relative min-w-0 flex-1` with `<Barcode className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-fc-ink-muted" />` and input classes `h-9 w-full rounded-[13px] border border-fc-border bg-white pr-4 pl-11 font-mono text-[13px] text-fc-ink outline-none placeholder:font-sans placeholder:text-fc-ink-muted focus:border-fc-primary focus:ring-2 focus:ring-fc-primary/30` (keep existing `id`, `ref`, `value`, `onChange`, `autoComplete="off"`, placeholder `Arahkan scanner USB atau ketik kode (mis. AST-IT-041)`); submit button `h-9 shrink-0 gap-2 rounded-lg bg-fc-teal-ink px-5 text-[13px] font-semibold text-white hover:bg-fc-teal` (existing spinner when `searching`, label `Cek Kode`).
- Helper line `mt-2 text-xs text-fc-ink-muted`: keep existing USB-wedge explanation sentence.
- **Quick chips row** (replaces design's hardcoded "Uji Cepat" chips): `mt-3 flex flex-wrap items-center gap-2`, first item `<span className="text-[11px] font-semibold text-fc-ink-muted">Uji Cepat:</span>`, then one chip per code in `quickCodes` (see Step 6): `inline-flex h-[22px] items-center rounded-md bg-fc-primary-tint px-2 text-[11px] font-semibold text-fc-indigo-ink tabular-nums`, onClick → `void lookup(code)`. Render the whole row only when `quickCodes.length > 0`.
- Keep the existing `cameraError` banner inside this section, restyled `mt-4 ... rounded-[10px] border border-fc-red/20 bg-fc-red-tint p-3 text-xs text-fc-red-deep`.

- [ ] **Step 6: `quickCodes` derived value**

```tsx
const quickCodes = [
    ...new Set(sessionScans.map((scan) => scan.asset.kode_asset).filter(Boolean)),
].slice(0, 3) as string[];
```

Place next to `verifiedCount`/`followUpCount`. (Consumed by Step 5; no other consumer.)

- [ ] **Step 7: Verify + commit**

Run: `npm run types:check`, `npx prettier --check resources/js/pages/assets/Scan.tsx`
Expected: pass. (Runtime camera/torch verified in Task 4.)
Commit: `git add resources/js/pages/assets/Scan.tsx && git commit -m "redesign(scan): panel pemindai optik, HUD kamera, dan input manual sesuai FigCraft"`

---

### Task 3: Right column — verification card + session history

**Files:**
- Modify: `resources/js/pages/assets/Scan.tsx` (replace right column placeholder; consumes existing `result`, `chain`, `updateCondition`, `verifyAndContinue`, `canEdit`, `canTransfer`, `updatingCondition`, `resultVerified`)

**Interfaces:**
- Consumes: everything listed above (all existing, unchanged names).
- Produces: `formatScanTime` stays; action button label derives from `scanMode`/`resultVerified` (Task 4 wires Batch behavior).

- [ ] **Step 1: Verification section shell**

`<section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">`. Header `flex flex-wrap items-center justify-between gap-3`: left `flex items-center gap-2` → `<BadgeCheck className="size-[18px] text-fc-primary" />` + `<h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">Unit Teridentifikasi</h2>`. Right chip when `result`: match-status chip — green `inline-flex rounded-md bg-fc-green-tint px-2 py-1 text-[11px] font-semibold text-fc-green-ink` showing `Cocok · {resultVerified ? 'sesi ini' : `${lookupSeconds} dtk`}` (see Task 4 for `lookupSeconds`; render `Cocok` alone when `lookupSeconds === null`).

- [ ] **Step 2: Result card (replace existing inner card markup)**

Inner card `rounded-[10px] border border-fc-border-soft bg-white p-4`. Header row `flex items-start justify-between gap-3`:
- Left cluster `flex items-center gap-3`: 44px icon/photo box (`size-11 rounded-lg`): photo `<img className="size-11 rounded-lg border border-fc-sky/20 object-cover" />` or fallback `flex size-11 items-center justify-center rounded-lg bg-fc-sky-tint text-fc-sky` with `<Boxes className="size-5" />`; text block: `<p className="text-[12px] font-medium text-fc-indigo-ink">{result.kode_asset ?? '—'} · {assetTypeLabel(result.asset_type)}</p>` + `<p className="mt-1 font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">{result.item?.name ?? 'Aset'}</p>` (add `truncate` via a `min-w-0` wrapper).
- Right chips `flex shrink-0 flex-wrap gap-1.5`: `<StatusBadge value={result.status} withIcon={false} />` + condition chip `inline-flex rounded-md px-2 py-1 text-[11px] font-semibold` with colors from existing `CONDITION_CHIP` map (Baik → `bg-fc-teal-tint text-fc-teal-ink`, Rusak Ringan → `bg-fc-amber-tint text-fc-amber-deep`, Rusak Berat → `bg-fc-red-tint text-fc-red-deep`, fallback `bg-fc-track text-fc-ink-muted`).
- Descriptions grid `mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-fc-border-soft pt-4`: four label/value pairs — **KLASIFIKASI** (`chain || result.asset_group?.name || '—'`), **LOKASI TERCATAT** (`result.location?.name ?? '—'`), **PEMEGANG (PIC)** (existing `pic` join, value `text-fc-indigo-ink`), **NOMOR SERI** (`result.serial_number ?? '—'`, `font-mono tabular-nums`). Label: `text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase`; value: `mt-1 truncate text-[13px] font-semibold text-fc-ink`.
- Condition selector block `mt-4 border-t border-fc-border-soft pt-4`: label row `flex flex-wrap items-center justify-between gap-2` → `<p className="text-[11px] font-semibold tracking-[0.3px] text-fc-ink-muted uppercase">Perbarui Kondisi{!canEdit ? ' (memerlukan izin edit aset)' : ''}</p>` + status line `<p className="text-xs text-fc-ink-muted">Status siklus: {assetStatusLabel(result.status)}</p>`; chips row `mt-2 flex flex-wrap gap-2` reusing existing `CONDITION_OPTIONS` + `updateCondition` + `updatingCondition` spinner, chip classes `inline-flex h-[22px] items-center rounded-md px-2 text-[11px] font-semibold transition-opacity disabled:cursor-not-allowed` + same `CONDITION_CHIP` colors, selected state `ring-2 ring-fc-ink/20`, unselected `opacity-80 hover:opacity-100 disabled:opacity-50`.

- [ ] **Step 3: Quick actions row**

`mt-4 flex flex-col gap-2 sm:flex-row` (three equal buttons `flex-1`, `h-12`, `gap-2`, `rounded-lg`, `text-[13px] font-semibold`):
1. Primary (existing `verifyAndContinue`): `bg-fc-teal-ink text-white hover:bg-fc-teal disabled:opacity-60`, `<ClipboardCheck className="size-4" />`, label `{resultVerified ? 'Sudah Terverifikasi' : scanMode === 'batch' ? 'Verifikasi Batch' : 'Verifikasi & Lanjut'}`.
2. `Catat Mutasi` (existing `canTransfer` + Link): `border border-fc-sky/10 bg-fc-sky-tint text-fc-sky-deep hover:bg-fc-sky-tint` with `<ArrowLeftRight className="size-4" />` (keep existing href).
3. `Detail Unit` (existing Link): `border border-fc-primary/10 bg-fc-primary-tint text-fc-indigo-ink hover:bg-fc-primary-tint` with `<ExternalLink className="size-4" />`.

- [ ] **Step 4: Empty state**

When no `result`: `mt-5 flex flex-col items-center gap-3 rounded-[10px] border border-dashed border-fc-border bg-white px-6 py-12 text-center` with existing icon box (`size-12 rounded-xl bg-fc-track text-fc-ink-muted`, `<QrCode className="size-6" />`), headline `text-sm font-semibold text-fc-ink` ("Belum ada unit teridentifikasi"), body `max-w-xs text-xs leading-5 text-fc-ink-muted` (existing copy).

- [ ] **Step 5: Session history section**

`<section className="rounded-[10px] border border-fc-border bg-fc-panel p-6 shadow-fc">`. Header `flex items-center justify-between gap-3`: `<h2 className="font-jakarta text-[16px] leading-[22px] font-semibold tracking-[-0.3] text-fc-ink">Riwayat Scan Sesi Ini</h2>` + chip `<span className="inline-flex rounded-md bg-fc-primary-tint px-2 py-1 text-[11px] font-semibold text-fc-indigo-ink tabular-nums">{sessionScans.length} Unit</span>`.
- Empty: `mt-4 rounded-[10px] border border-dashed border-fc-border bg-white px-4 py-8 text-center text-[13px] text-fc-ink-muted` ("Belum ada pemindaian pada sesi ini.").
- Rows: `<button>` per scan with `mt-4 space-y-2` wrapper, row `flex w-full items-center gap-3 rounded-lg border border-fc-border-soft bg-white p-3 text-left transition-colors hover:border-fc-primary/40`; left text `min-w-0 flex-1`: line 1 `<p className="truncate text-[13px] font-semibold text-fc-ink"><span className="font-mono tabular-nums">{scan.asset.kode_asset ?? '-'}</span> · {scan.asset.item?.name ?? 'Aset'}</p>`; line 2 `<p className="mt-0.5 truncate text-[11px] font-semibold text-fc-ink-muted tabular-nums">{formatScanTime(scan.scannedAt)} · {scan.asset.location?.name ?? '-'}</p>`; right chip `inline-flex shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold` green when `scan.verified`, else existing condition/status mapping.

- [ ] **Step 6: Verify + commit**

Run: `npm run types:check`, `npx prettier --check resources/js/pages/assets/Scan.tsx`
Expected: pass.
Commit: `git add resources/js/pages/assets/Scan.tsx && git commit -m "redesign(scan): kartu unit teridentifikasi dan riwayat sesi sesuai FigCraft"`

---

### Task 4: Behavior wiring + full verification

**Files:**
- Modify: `resources/js/pages/assets/Scan.tsx` (Batch auto-verify, lookup timing, import `Lightbulb`)

**Interfaces:**
- Consumes: `scanMode` (Task 1), `lookup` (existing), `verifyAndContinue` (existing).
- Produces: `lookupSeconds: number | null` state consumed by Task 3's chip.

- [ ] **Step 1: Timing state**

Add `const [lookupMs, setLookupMs] = useState<number | null>(null);` and `const lookupSeconds = lookupMs === null ? null : Math.max(1, Math.round(lookupMs / 100) / 10);` — in `lookup`, set `setLookupMs(performance.now() - startedAt)` on success (capture `startedAt` before fetch), and `setLookupMs(null)` on failure.

- [ ] **Step 2: Batch auto-verify**

In `lookup`'s success branch, after `setSessionScans(...)`: if `scanMode === 'batch'`, mark the just-added entry verified by calling the same reducer body as `verifyAndContinue` minus the toast — extract `markVerified(assetId: string): void` from `verifyAndContinue` (keeps session update, `setResult(null)`, `setManualCode('')`, focus) and call `markVerified(asset.id)` + `toast.success(`Unit ${asset.kode_asset} terverifikasi (Batch).`)` right after the session update. Identifikasi path unchanged. (USB-wedge Enter path also flows through `lookup`, so Batch works there too — verify.)

- [ ] **Step 3: Import `Lightbulb`**

Add `Lightbulb` to the lucide-react import list (Task 2 uses it).

- [ ] **Step 4: Lint + typecheck + build**

Run: `npm run types:check && npx prettier --check resources/js/pages/assets/Scan.tsx && npm run lint:check && npm run build`
Expected: all pass, `dist/` produced.

- [ ] **Step 5: Runtime smoke test (browser)**

Run `php artisan serve` (background) + open `http://127.0.0.1:8000/assets/scan` (tenant path per `get-absolute-url` via Boost if needed):
1. Page renders: title, 2-segment mode selector, 4 cards, left scanner panel, right panels — no console errors (check via browser logs).
2. Type a known kode_asset in the manual input → submit → unit card populates, "Cocok · 0,x dtk" chip, Nomor Seri shows.
3. USB wedge: click empty page area, type code + Enter (fast keystrokes) → lookup fires (isTyping guard intact: typing inside the input does NOT double-fire).
4. Batch mode: switch to Batch, submit another code → auto-verified, input cleared & refocused, history row shows "Terverifikasi".
5. Camera: click "Mulai Kamera" → allow → video shows, chip "Fokus Otomatis", "Lampu" enabled (if torch unsupported: toast info, no crash); "Berhenti" stops.
6. Empty states: fresh page (no scans) → quick-chips row hidden, empty unit card + empty history render.
7. Long data: verify long item name/location truncates inside cards.
8. Toggle dark mode (theme switch in app header) → page stays readable, no hardcoded light colors.

- [ ] **Step 6: Update knowledge graph + commit**

Run: `graphify update .` (AST-only) — per AGENTS.md the graph must be refreshed in the same session as code changes.
Commit: `git add resources/js/pages/assets/Scan.tsx && git commit -m "feat(scan): mode batch auto-verifikasi, chip waktu lookup, dan tombol lampu kamera"`
> Corrections below supersede the original task text where they conflict.

## Post-review corrections (2026-12-11, final review fix pass)

The final whole-branch review found defects traceable to this document. All were fixed in code; the text above is historical and these entries supersede it:

- **bg-white surfaces** (cards, inputs, HUD, empty states, mode selector) break dark mode: `--fc-ink` flips light while `bg-white` does not. Fixed: all surfaces now use `bg-fc-canvas` (white in light, #171512 in dark).
- **"Always visible" simulated tag**: obscures the live camera target. Fixed: tag renders only when `!cameraActive`, as the pre-redesign behavior.
- **Timing clamp `Math.max(1, ...)`**: hid the designed `0,x dtk` range for sub-second lookups. Fixed: clamp 0.1, one decimal.
- **Subtitle "pencatatan sesi opname"**: violates the "no opname anywhere" constraint. Fixed: "pencatatan riwayat pemindaian".
- **Camera decode closure**: the html5-qrcode callback captured a stale `lookup` (mode switch while camera running used the old mode). Fixed: `lookupRef` updated in an effect; callback calls `lookupRef.current`.
- **Batch input race**: `markVerified` unconditionally cleared the manual input, erasing a newer code typed during a pending lookup. Fixed: clear only when the input still equals the submitted code.
- **History row timing**: opening a session row kept the previous lookup duration on the chip. Fixed: `setLookupMs(null)` on row click; chip falls back to plain "Cocok".
- **Desktop two-column grid lost**: left column never closed during Task 2, so the workspace rendered one column. Fixed and verified via SSR DOM check (grid has 2 children: scanner | unit+history).
