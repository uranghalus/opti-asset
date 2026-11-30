# Plan: Dashboard Audit + Freshen + Walkthrough Tour

**Tanggal:** 2026-11-26
**Status:** Draft — menunggu eksekusi
**Scope:** `resources/js/pages/dashboard.tsx` + `resources/js/components/dashboard/*` (10 komponen, ~2.400 LOC)

## Goal

1. **Audit** dashboard secara teknis (a11y, responsive, kontrak data, print) — perbaiki temuan material.
2. **Freshen** tampilan dashboard — perubahan visual kecil yang menjaga identitas "Opname Field Desk" (DESIGN.md v2.1, Stripe-style, Operate mode).
3. **Walkthrough**: spotlight tour 5 langkah (disetujui user) — pandu user baru memahami area dashboard; skip + replay dari menu; tanpa dependency baru.

## Konteks

- Dashboard = Operate mode, data kontrak LOCKED dari `DashboardController` — **tidak boleh berubah** (lihat header `register-types.ts`).
- Warna status (ACT/LOAN/RPR/MUT/DSP) LOCKED — P1, jangan disentuh.
- No-Glass Rule, border 1px, tanpa resting shadow, kode aset monospace.
- App berjalan di `http://localhost:8000`, `SSO_ENABLED=false` → login demo: `admin.IT.tenant-a@opti-asset.local` / `password` (tenant-a).
- Screenshot tool: `"/root/.claude/plugins/cache/impeccable/impeccable/4.11.1/skills/impeccable/scripts/impeccable" shot <url>`.
- Verifikasi build: `npm run types:check`, `npm run lint:check`, `npm run format:check`.

## Fase 1 — Audit visual & teknis di browser (~30 menit)

Login demo (curl + cookie jar / browser manual), screenshot dashboard di 3 viewport: **375, 768, 1440**, light + dark, plus print preview.

Checklist audit:
- [ ] Kontras teks sekunder di kartu (target ≥ 4.5:1 body, ≥ 3:1 large)
- [ ] Touch target ≥ 44px di mobile — kandidat: `ActionButton` "Kelola" di `register-strip.tsx` (h-9 = 36px, px-2.5 text-xs)
- [ ] Focus-visible terlihat di semua interaktif (tombol antrean, tab aktivitas, sheet trigger)
- [ ] Hierarki heading (h1 masthead → h2 section)
- [ ] aria-label chart (`value-ledger` sudah punya; cek `status-ledger` & tooltip)
- [ ] Overflow horizontal di 375px; legenda donut wrap rapi
- [ ] Empty state semua blok (tanpa data: klasifikasi, lokasi, garansi, aktivitas, antrean)
- [ ] Skeleton loading (props null) tidak flash/error
- [ ] Print: kartu tidak terpotong, elemen interaktif tersembunyi

Output: daftar temuan berperingkat (P1 harus, P2 sebaiknya) di file catatan.

## Fase 2 — Perbaikan temuan audit (~30–45 menit)

Perbaiki P1 dulu, lalu P2 yang murah. Kandidat dari pembacaan kode (konfirmasi di Fase 1):

1. **Touch target mobile** — `register-strip.tsx` ActionButton & tab `activity-ledger.tsx`: pastikan hit area ≥ 44px di mobile (mis. `min-h-11 md:min-h-9`), tanpa mengubah visual desktop.
2. **Konsistensi warna hero** — komentar `register-masthead.tsx` menyebut "angka hero teal" tapi primary DESIGN.md = indigo `#635BFF`. Cek class aktual; kalau masih teal → samakan dengan primary (indigo), perbaiki komentar.
3. Temuan lain dari Fase 1.

**Larangan:** jangan sentuh warna status, jangan tambah glass/shadow, jangan ubah kontrak props.

## Fase 3 — Walkthrough tour (~1,5 jam)

Komponen baru: `resources/js/components/dashboard/welcome-tour.tsx` + hook kecil `useTour` di file yang sama (satu file, YAGNI).

Desain:
- 5 langkah spotlight (dim overlay + highlight elemen + kartu penjelasan):
  1. **Masthead** — total aset & skor integritas klasifikasi
  2. **Strip KPI** — angka pekerjaan yang menunggu tindakan
  3. **Donut status** — sebaran status aset (Aktif/Dipinjam/Perbaikan/Mutasi/Disposal)
  4. **Antrean persetujuan** — setujui/tolak mutasi & disposal dari sini
  5. **Feed aktivitas** — riwayat mutasi & disposal terbaru
- Primitif: portal + fixed overlay dengan `box-shadow: 0 0 0 9999px` pada elemen disorot (pola spotlight murah), posisi kartu mengikuti target (auto-flip sederhana). Tanpa library tour.
- Target via `data-tour="id"` attr di tiap blok (tambah 1 attr per section di `dashboard.tsx`).
- Kontrol: tombol **Lewati** (skip), **Mundur/Lanjut**, indikator "2 dari 5", Esc menutup. Keyboard accessible (focus trap di kartu, Enter = Lanjut).
- First-run: tampil otomatis sekali per browser — key `localStorage: opti-asset.dashboard.tour.v1`.
- Replay: entry "Panduan Dashboard" di menu user (sidebar footer / dropdown) — cek `AppSidebar` untuk titik natutuh paling murah.
- Mobile: kartu full-width bottom sheet style, target scroll ke elemen sebelum sorot.
- Copy Bahasa Indonesia, tidak menggurui; tulis waktu "~1 menit" di langkah pertama.
- `prefers-reduced-motion`: tanpa animasi scroll-smooth/transisi.

Verifikasi tour: buka di 375/768/1440, next/prev/skip/Esc, replay dari menu, tidak menghalangi interaksi asli (overlay klik-tidak-tembus hanya saat aktif).

## Fase 4 — Freshen visual kecil (~30 menit, setelah audit)

Perubahan kecil bernilai tinggi, opsional per temuan Fase 1:
- Ritme spacing antar-section (`gap-4 md:gap-5` sudah ada — cek konsistensi vertikal masthead→strip→grid).
- Judul section: pastikan skala/weight kontras cukup (text-xs uppercase vs text-sm) — satu pola untuk semua.
- Hover state KPI: border menebal sudah ada di `RegisterSection` — pastikan strip KPI konsisten.
- Tidak ada redesign dunia visual — ini *refinement*, bukan replacement.

## Fase 5 — Verifikasi akhir (~30 menit)

- [ ] `npm run types:check` bersih
- [ ] `npm run lint:check` + `npm run format:check` bersih
- [ ] Screenshot before/after 1440 + 375 (light), lampirkan
- [ ] Tour: semua langkah di 3 viewport, skip + replay, localStorage first-run
- [ ] Print preview masih rapi
- [ ] Kontrak props dashboard tidak berubah (diff `register-types.ts` kosong)
- [ ] Update surface brief: `.impeccable/surfaces/resources-js-pages-dashboard-tsx.md` (buat baru, mengikuti pola `resources-js-pages-assets-index-tsx.md`)

## Out of scope

- Perubahan backend/`DashboardController`, rute, atau bentuk data.
- Redesign dunia visual (DESIGN.md v2.1 tetap).
- Tour halaman lain (assets, transfers, disposals) — dashboard dulu.

## Urutan eksekusi

Fase 1 → 2 → 4 (kalau ada temuan murah) → 3 → 5. Tiap fase diakhiri commit kecil.
