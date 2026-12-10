# Dashboard — Implementasi dari Figcraft (Ready for Dev)

Sumber file: `opti-asset.figcraft` (di root proyek), tool: figcraft MCP.
Status halaman "Ready for Dev" dicek via `inspect.readyForDev` — hanya **2 frame** yang statusnya readyForDev:

| Frame ID | Nama | Ukuran | Catatan |
|---|---|---|---|
| `2` | Opti-Asset — Dashboard Desktop (1440px) | 1440×1287 | Frame `id:2` |
| `1348` | Opti-Asset — Dashboard Mobile (390px) | 390×1190 | Frame `id:1348` |

Frame lain di file yang **bukan** ready-for-dev (di luar scope): `573` Asset Data Grid & Advanced Filter Desktop, `1556` Data Aset Mobile, `1955` Detail Aset & Riwayat Siklus Desktop (1280px), `2457` Detail Aset Mobile.

Tanggal analisis: 2026-12-08.

---

## 1. Analisis Halaman — Desktop (id 2, 1440×1287)

### 1.1 Shell / layout
- **Sidebar kiri** 260px, fill `#F9F7F6`, border kanan 1px `#D8D4D0`:
  - **Brand header** (`5`): logo blok indigo `#4F46E5` 32×32 radius 8 + nama Opti-Asset + tombol collapse (icon).
  - **Tenant Switcher Card** (`19`): kartu `#EEF2FF` border indigo 9% — label "ORGANISASI AKTIF", logo tenant, nama tenant ("PT Tata Optima Pro…"), chevron dropdown, tombol info.
  - **Navigasi** (`35`) dalam 3 grup berlabel:
    - `UTAMA`: **Dashboard** (aktif, pill indigo `#4F46E5` teks putih), **Scan Barcode**, **Data Aset**
    - `SIKLUS HIDUP`: **Mutasi Aset**, **Peminjaman**, **Pemeliharaan & Servis**, **Stock Opname**, **Asset Disposal**
    - `MASTER & AUDIT`: **Klasifikasi & Item**, **Laporan & Ekspor**, **Audit Trail**, **Pengaturan**
  - **Bottom Sidebar Card** (`105`): kartu info `#EBF5FF` border sky 9% — "Dokumentasi & Panduan" + tombol info.
- **Header sticky** 72px (`116`), putih, border bawah `#D8D4D0`:
  - Kiri: H1 "Dashboard Operasional Aset" (Plus Jakarta Sans SemiBold 22px/28, `#25221E`, letter-spacing −0.5) + subtitle "Ringkasan populasi, status, dan siklus hidup aset organisasi" (Inter 13px, `#6B6762`).
  - Kanan (`122`): **Global search input** 300px ("Cari kode aset, nama, atau scan barcode", radius 13, fill `#F9F7F6`, border `#D8D4D0`, icon search, shortcut hint) → **CTA "+ Tambah Aset"** (button indigo `#4F46E5`, teks putih) → **pill "Dokumentasi"** (`#EBF5FF`, teks `#0284C7`, radius penuh) → **toggle tema gelap/terang** (pill `#FEF6E6`) → **User role badge "Admin Aset"** + avatar inisial (avatar indigo, border-left `#E8E5E2`).
- **Main canvas** (`173`): padding 24px, gap 24px, background putih.

### 1.2 Isi konten (urutan vertikal)
1. **Banner walkthrough** (`174`, 176px, `#F9F7F6`, border `#D8D4D0`, radius 10, shadow `0 1px 0 rgba(0,0,0,0.04)`):
   - Judul "Panduan Penggunaan Aplikasi (Walkthrough)" + badge "4 Langkah Utama" + tombol info; kanan: link "Buka Dokumentasi Lengkap →".
   - 4 kartu langkah sejajar, masing-masing tinted + border 9% opacity:
     1. `#EEF2FF` / indigo — 01. Pendataan & Klasifikasi: Input unit baru atau impor spreadsheet ke Group/Kategori.
     2. `#E6F7F5` / teal `#0D9488` — 02. Cetak Label & Scan: Buat barcode unik untuk identifikasi cepat via kamera/scanner.
     3. `#FEF6E6` / amber `#8A5300` — 03. Mutasi, Pinjam & Servis: Catat perpindahan lokasi, peminjaman unit, dan jadwal servis berkala.
     4. `#F3EEFF` / violet `#7C3AED` — 04. Stock Opname & Audit: Cocokkan fisik aset di lapangan dan pantau riwayat audit trail.
2. **KPI strip** (`227`, 4 kartu fill+border, tinggi 168px):
   - **Total Populasi Aset** — `#E6F7F5`/teal, **1.284** Unit, delta "+24 unit bulan ini" (hijau).
   - **Aktiva Tetap (Unit)** — `#EEF2FF`/indigo, **842** Unit, "65,6% dari total aset" + tooltip contoh ("Tipe Aset otomatis dikapitalisasikan sebagai Aktiva Tetap jika melewati ambang batas kapitalisasi organisasi.").
   - **Peralatan / Perlengkapan** — `#EBF5FF`/sky, **442** Unit, "34,4% dari total aset", sub "Aset operasional non-kapitalisasi".
   - **Perlu Tindak Lanjut** — `#FDF0EE`/red `#DE483A` border 16%, **19** Unit, sub "7 Servis Terlambat · 12 Rusak Berat".
   - Setiap kartu: label kecil + icon info (tooltip), angka besar baseline-aligned, sub-line.
3. **Ringkasan Populasi Unit Aset** (`282` area) — 3 kolom:
   - **Card A — Status Siklus Hidup Aset** (`285`): progress bar tersegmentasi (`#292`) + itemized list 5 status dengan dot, nama, jumlah & %: Aktif (ACT) 1.148 (89,4%) · Dipinjamkan (LOAN) 64 (5,0%) · Dalam Perbaikan (RPR) 28 (2,2%) · Dimutasi (MUT) 16 (1,2%) · Dihapus/Disposed (DSP) 28 (2,2%).
   - **Card B — Kondisi Fisik Aset** (tooltip contoh: "Kondisi Fisik dicatat terpisah & diperbarui saat Stock Opname atau inspeksi."): progress bar + Baik 1.190 (92,7%) · Rusak Ringan 82 (6,4%) Butuh perawatan ringan · Rusak Berat 12 (0,9%) Rekomendasi perbaikan/disposal.
   - **Card C — Sebaran Klasifikasi & Lokasi Utama**: bar horizontal berlabel — Elektronik & IT 512 · Furnitur & Perlengkapan Kantor 418 · Mesin & Utilitas Gedung 214 · Kendaraan Operasional 140 (bar berwarna indigo/teal/amber/sky).
4. **Rincian Operasional Aset** (grid 8+4 kolom):
   - **Kiri (8 col) — Table card "Jadwal Servis Berkala & Peminjaman Aktif"**: tab pill ("Servis Mendatang/Terlambat" aktif / "Peminjaman Aktif"), tabel kolom Kode Aset · Nama Aset · Lokasi/PIC · Status/Jadwal · aksi **Detail**. Contoh baris: `AST-2026-0142 Genset Utama Lt. 1 — Gedung A · Budi S. — Terlambat 3 Hari` (merah), `AST-2026-0089 Chiller HVAC Tower B — Terlambat 1 Hari`, `AST-2026-0215 Lift Penumpang Unit 2 — Jatuh Tempo Besok`, `AST-2026-0411 Server Rack Utama DC-1 — Terjadwal 12 Des`.
   - **Kanan (4 col) — "Ringkasan Stock Opname / Audit Fisik"** (`#E6F7F5` tinted): badge "Sesi Opname Q4 2026 — Sedang Berjalan", angka besar **82%** "terpindai dari 1.284 Unit", progress bar teal, rincian: Matched (Sesuai) 1.052 · Belum Dipindai 218 · Selisih Lokasi/Missing 14, tombol gelap "Lanjutkan Scan Opname" (full-width, icon barcode).

### 1.3 Halaman mobile (id 1348, 390×1190+)
- Header 60px sticky: kiri tenant switcher ringkas (logo + "PT Tata Optima"), kanan ikon bantuan + toggle tema + avatar.
- **Page title** "Dashboard Operasional Aset" + subtitle ringkas populasi & siklus hidup.
- **Walkthrough card ringkas & collapsible**: tab pill "Panduan Cepat Aplikasi (1/4)" + tombol "Berikutnya →", isi step 01 + link "Lihat Dokumentasi →", tooltip yang sama.
- **Ringkasan KPI Unit**: grid 2×2 kartu pill — Total Aset 1.284 (+24 unit, teal) · Aktiva Tetap 842 (65,6% populasi, indigo) · Peralatan 442 (34,4% populasi, sky) · Perlu Tindakan 19 (7 Servis · 12 Rusak, red).
- **Stacked Card — Status & Kondisi Fisik Aset**: tab "Status Siklus" / "Kondisi Fisik", progress bar, daftar item (ACT 1.148 89,4% dst.) — konten sama dengan card desktop, ditumpuk vertikal.
- **Stacked Card — Prioritas Hari Ini**: daftar prioritas (Genset Utama Lt. 1 — AST-2026-0142 · Gedung A — pill "Terlambat 3 Hari"; Laser Distance Meter — tempo hari ini; Stock Opname Q4 2026 — 1.052/1.284, 82%).
- **Bottom navigation fixed** (5 item): Dashboard (aktif) · Aset · **Scan** (FAB tengah menonjol) · Opname · Menu. Margin bawah konten 88px (`bottom padding 88px` agar tidak tertutup).

## 2. Design tokens (dari file, bukan dari DESIGN.md)

| Token | Nilai |
|---|---|
| Font heading | Plus Jakarta Sans SemiBold (h1 22/28, -0.5 tracking) |
| Font body | Inter (13px body, 22px/28 h1) |
| Primary | `#4F46E5` (indigo-600), tint `#EEF2FF` |
| Teal | `#0D9488`, tint `#E6F7F5` |
| Sky | `#0284C7`, tint `#EBF5FF` |
| Amber | `#8A5300`, tint `#FEF6E6` |
| Violet | `#7C3AED`, tint `#F3EEFF` |
| Red | `#DE483A`, tint `#FDF0EE` |
| Surface | `#FFFFFF` / page `#F9F7F6`; track netral `#F2EFED` |
| Border | `#D8D4D0` (default), `#E8E5E2` (sub) |
| Ink | `#25221E` (heading), `#6B6762` (muted) |
| Radius | 8px (kontrol), 10px (kartu), 9999 (pill) |
| Shadow | `0 1px 0 rgba(0,0,0,.04)` (kartu) |
| Stroke kartu tinted | warna aksen @ 9% opacity |

**Catatan penting (keputusan desain terbuka):** palet figcraft ini **berbeda** dari `DESIGN.md` (near-black `#292929` + accent oranye `#ff7a45`, Inter only). Perlu diputuskan: re-theme dashboard ke palet figcraft, atau sesuaikan figcraft ke DESIGN.md. Juga belum ada styles/variables/components di file figcraft (0 styles, 0 variables, component.list kosong) — token hanya terbaca dari layer.

## 3. Pemetaan ke kode yang ada

### Backend (sudah ada)
- Route: `GET /{tenant}/dashboard` → `DashboardController` (`app/Http/Controllers/DashboardController.php`) — sudah mengirim: `stats` (total, per-status ACT/LOAN/RPR/MUT/DSP, pending_transfers, pending_disposals), `asset_by_type` (fixed_asset/equipment + nilai), `asset_by_classification` (top 8 group), `asset_by_location` (top 6), `condition_breakdown` (Baik/Rusak Ringan/Rusak Berat/Tidak dicatat), `integrity_score`, `warranty_alerts`, `pending_transfer_rows`, `recent_activity`, `recent_transfers`, `recent_disposals`.
- Inertia props → `resources/js/pages/dashboard.tsx` (komponen: `walkthrough-banner`, `inventory-hero`, `status-condition-card`, `activity-feed`, `workspace-table`, dst. di `resources/js/components/dashboard/`).

### Gap terhadap desain
| # | Elemen desain | Status di codebase | Aksi |
|---|---|---|---|
| 1 | Header sticky: search global + CTA "+ Tambah Aset" + pill Dokumentasi + toggle tema + user badge | Belum ada di dashboard (cek `app-sidebar-layout.tsx` / header layout) | Implementasi di layout/header |
| 2 | Sidebar grup nav (UTAMA / SIKLUS HIDUP / MASTER & AUDIT) + bottom card Dokumentasi | Sidebar custom ada (`app-sidebar-layout.tsx`); struktur grup perlu disesuaikan | Reorganisasi item nav + active state |
| 3 | KPI cards (4, tint + tooltip info) | `inventory-hero.tsx` ada tapi desain lama (gelap); perlu dirombak | Refactor komponen |
| 4 | KPI "Perlu Tindak Lanjut" = servis terlambat + rusak berat | **Belum ada sumber data**: tidak ada model/jadwal servis; rusak berat ada di `condition_breakdown` | Keputusan: hitung dari `condition='Rusak Berat'` + table servis (baru) atau placeholder |
| 5 | Progress bar siklus hidup (5 segmen + itemized list) | `StatusConditionCard` ada, format beda | Refactor ke desain baru |
| 6 | Sebaran Klasifikasi & Lokasi (bar horizontal) | `asset_by_classification` + `asset_by_location` tersedia | Komponen baru, data ada |
| 7 | Tabel "Jadwal Servis Berkala & Peminjaman Aktif" (tabs) | Peminjaman = `AssetTransfer`? (transfers ≠ peminjaman — perlu dicek); jadwal servis **tidak ada modelnya** | Keputusan bisnis diperlukan (lihat §5) |
| 8 | Ringkasan Stock Opname (sesi, 82%, matched/belum/selisih) | **Tidak ada model StockOpname** | Keputusan bisnis diperlukan |
| 9 | "Prioritas Hari Ini" (mobile) | Derivable sebagian (servis terlambat, rusak berat, opname aktif) | Tunggu #7/#8 |
| 10 | Mobile: bottom nav 5 item + FAB Scan, walkthrough collapsible, layout stacked | Belum ada bottom nav mobile | Komponen baru |
| 11 | Tooltip info di KPI & card headers | — | Komponen tooltip reusable (shadcn Tooltip ada? cek components/ui) |
| 12 | Integrity score / walkthrough 4 langkah | Sudah ada (`WalkthroughBanner`) — perlu restyle ke palet baru | Restyle |

### Catatan konsistensi
- Angka di desain (1.284 / 842 / 442 / 19) adalah contoh isi, bukan data riil — render dari backend, jangan hardcode.
- Konvensi proyek: tidak ada angka contoh; data kosong → empty state netral.
- Route & wayfinder: gunakan `@/routes/...` seperti `dashboard.tsx` sekarang.
- Styling Tailwind v4 + komponen shadcn; cek `resources/js/components/ui` dan pola class di komponen dashboard yang ada.

## 4. Rencana implementasi (setelah keputusan di §5)

**Fase 0 — Keputusan**: palet warna (figcraft vs DESIGN.md), strategi data servis & opname, scope (desktop+mobile), target atau tidak termasuk 4 frame non-ready.
**Fase 1 — Backend**: perluas `DashboardController` (KPI needs-action, persentase siklus hidup, opname summary bila disetujui — migration `stock_opname_sessions`/`stock_opname_items` atau placeholder empty-state); tambah field prioritas hari ini; feature test `DashboardTest` (props keys, hitungan KPI, otorisasi tenant).
**Fase 2 — Design tokens**: tambahkan CSS variables/tokens figcraft (bila di-approve) di tema (cek `resources/css`), font Plus Jakarta Sans via `@fontsource` atau link.
**Fase 3 — Komponen (resources/js/components/dashboard/)**: `kpi-card.tsx` (tint+tooltip+delta), `lifecycle-progress.tsx` (progress bar tersegmentasi + legenda), `classification-bars.tsx`, `opname-summary.tsx`, `service-schedule-table.tsx` (tabs + status pill), `mobile-bottom-nav.tsx`, refactor `walkthrough-banner.tsx` (mode collapsible), restyle `inventory-hero.tsx`/`status-condition-card.tsx` atau ganti dengan yang baru.
**Fase 4 — Halaman**: rewrite `pages/dashboard.tsx` (desktop grid 1440 + responsive mobile 390: KPI 2×2, stacked cards, bottom nav `md:hidden`); header sticky + search (wire ke `assets.index?q=` atau `assets.scan-lookup`), CTA `assets.create`, pill Dokumentasi.
**Fase 5 — Sidebar**: regrouping nav (UTAMA / SIKLUS HIDUP / MASTER & AUDIT) + bottom documentation card; mobile tetap Sheet/drawer bila dipakai.
**Fase 6 — Verifikasi**: `vendor/bin/pint`, `php artisan test` (dashboard test), `npm run build`, uji visual via dev server + bandingkan screenshot dengan ekspor figcraft (`screenshot` tool per frame id 2 & 1348).
**Fase 7 — Housekeeping**: update graph (`graphify update .`), catatan sesi bila perlu.

## 5. Pertanyaan terbuka (wajib dijawab sebelum coding)

1. **Palet**: ikuti palet figcraft (indigo + Plus Jakarta Sans) atau DESIGN.md (near-black + oranye)? Atau figcraft hanya untuk layout, token tetap dari DESIGN.md?
2. **Jadwal servis**: belum ada model — buat modul servis baru (scope besar), pakai `warranty_expire` sebagai proxy "jatuh tempo", atau placeholder empty-state dulu?
3. **Stock Opname**: belum ada model sesi opname — buat tabel baru, atau tampilkan kartu empty-state ("Belum ada sesi opname") dulu?
4. **"Perlu Tindak Lanjut" (19 = 7 servis terlambat + 12 rusak berat)**: komposisinya ikut tanpa data servis? Usul: rusak berat dari `condition` + servis terlambat = 0/placeholder sampai #2 diputuskan.
5. **Mobile bottom nav + FAB Scan**: route tujuan sudah ada (`assets.index`, `assets.scan`, dst.) — setuju diimplementasikan bersamaan dengan desktop?
6. **Tooltips & walkthrough**: pakai copy persis dari desain (Bahasa Indonesia) — OK?
7. Apakah 4 frame non-ready (Data Aset grid, Data Aset Mobile, Detail Aset ×2) masuk scope berikutnya, atau ditahan?
