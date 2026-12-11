# Desain Ulang Halaman Scan Barcode — Design Doc

- Tanggal: 2026-12-11
- Topik: Redesign halaman Scan Barcode agar menyerupai screen FigCraft `Opti-Asset — Scan Barcode Desktop (1440px)` (+ varian Mobile 390px)
- Status: menunggu persetujuan

## Intent & Why

Halaman scan barcode (`/assets/scan`) tampil dengan struktur lama yang tidak lagi sesuai
dengan arah visual terbaru project (shell & dashboard v4 FigCraft). User meminta halaman
ini dibangun ulang **semirip mungkin** dengan screen FigCraft "Opti-Asset — Scan Barcode
Desktop (1440px)" dan varian mobile-nya, dengan seluruh fungsi yang ada tetap bekerja.

## Goals

- Visual halaman scan mengikuti desain FigCraft: struktur, spacing, tipografi, warna,status chip, kartu tag fisik di stage pemindai, HUD kontrol kamera.
- Semua perilaku saat ini dipertahankan: kamera (html5-qrcode), scanner USB
  (keyboard-wedge), lookup kode (`scanLookup`), update kondisi (PATCH), verifikasi &
  lanjut, riwayat sesi.
- Mobile (390px) mengikuti varian mobile desain (tumpukan 1 kolom, urutan: stage,
  input, kartu unit, riwayat).
- Dark mode tetap jalan (token `fc-*` sudah mendukung).

## Non-goals

- Tidak mengubah app shell, sidebar, header global, breadcrumb.
- Tidak menambah dependensi baru.
- Tidak mengubah controller, model, migration, atau route (tidak ada perubahan backend).
- Tidak menyentuh halaman lain.

## Anti-goals (kegagalan walau secara teknis "jalan")

- Kode demo palsu (mis. chip "Uji Cepat" dengan kode aset hardcode yang tidak ada).
- Tombol yang terlihat fungsional tapi mati total (zoom, lampu tanpa fallback yang jelastolak).
- Halaman jadi tidak bisa dipakai di layar kecil.

## Constraints

- Stack: Laravel 12 + Inertia + React (TS), Tailwind v4, token `fc-*` di `resources/css/app.css`, font Plus Jakarta Sans (`font-jakarta`) + Inter.
- Pola kode project: komponen fungsional di file halaman, class util Tailwind, `cn()`, tidak membuat komponen shared baru tanpa kebutuhan.
- `StatusBadge` dari `@/lib/asset-status` memakai Status Lock Rule (§3.2 DESIGN.md) — makna status tidak boleh diubah.
- Scan mode hanya tampilan + perilaku ringan, tidak menyentuh sesi opname (`StockOpname`).

## Approaches (dipilih: A)

1. **A — Susun ulang `Scan.tsx` penuh dengan token `fc-*` yang ada (dipilih).**
   Rewrite satu file halaman: struktur kartu/kopi mengikuti desain, warna dari token
   project. Tidak ada dependensi, tidak ada perubahan backend. Tradeoff: file besar
   (~700–800 baris) tapi masih satu halaman mandiri seperti sekarang.
2. **B — Re-skin tipis (ubah warna/teks saja, struktur tetap).** Ditolak: tidak
   memenuhi "semirip mungkin" (layout 2 kolom, kartu tag, HUD berbeda total).
3. **C — Ekstrak komponen shared (ScannerCard, VerificationCard, SessionLog).**
   Ditolak: belum ada konsumen kedua; melanggar aturan perubahan minimal.

## Bagian "how" yang sudah diputuskan

**Milik user:**
- Semua yang berhubungan dengan **opname tidak dipakai**: segment "Opname" di pemilih
  mode dibuang (tinggal Identifikasi + Batch); field "Opname Terakhir" di kartu unit tidak
  ada — grid deskripsi kembali memakai **Nomor Seri**. Tidak ada perubahan controller.
- Sisa keputusan yang saya ajukan disetujui (quick chips, HUD, timing chip).

**Keputusan saya (bisa dikoreksi):**
- **Judul & pemilih mode tetap di dalam halaman** (konsisten dengan halaman lain seperti
  Data Aset / Detail Aset yang render h1 sendiri), bukan dipindah ke header global.
- **Pemilih mode fungsional ringan**: `Identifikasi` (default) = verifikasi manual
  seperti sekarang; `Batch` = setelah lookup sukses, unit langsung terverifikasi & form
  dikosongkan (scan massal cepat). Mode mengubah subtitle stage ("Mode: Identifikasi
  Unit" / "Mode: Batch Cepat") dan label aksi utama.
- **Chip "Uji Cepat"**: diisi 3 kode unik terakhir dari sesi berjalan (klik = buka lagi
  unit itu); baris disembunyikan bila sesi masih kosong. Tidak ada kode hardcode.
- **HUD stage**: pill utama indigo "Mulai Kamera"/"Berhenti", ghost pill "Ketik Kode"
  (fokus ke input), ghost pill "Lampu" (nyalakan torch lewat
  `track.applyConstraints` kalau didukung; kalau tidak, toast informatif). Chip zoom
  "1.0×" dibuang karena tidak ada zoom nyata.
- **Chip "Cocok · 0,x dtk"**: dihitung dari durasi lookup nyata (client-side); fallback
  teks "Teridentifikasi" bila result ada tapi timing tak terukur.
- **Empty state**: pertahankan, digaya dengan token baru.

## Spesifikasi visual (dari FigCraft, dipetakan ke token project)

Panel kartu: `bg-fc-panel` `border-fc-border` `rounded-[10px]` `shadow-fc` p-6.
Stage: `bg-fc-track` `border-fc-border` radius 10, kartu tag fisik `bg-white`
`border-fc-border-soft` radius 10, reticle sudut `border-fc-primary` 3px, laser
`bg-fc-red`. HUD: `bg-white` rounded-full `border-fc-border` `shadow-fc`.
Judul H1 22px `font-jakarta` semibold tracking-[-0.5]; subtitle 13px `text-fc-ink-muted`.
H2 kartu 16px `font-jakarta` semibold tracking-[-0.3]. Label seksi 11px semibold
uppercase tracking-[0.3] `text-fc-ink-muted`. Kartu ringkasan: bg tint, border warna
(opacity ~10%), ikon di kotak putih 40px radius 8, nilai 22px `font-jakarta` semibold.
Chip: radius 6, padding 4/8, 11px semibold (Baik=teal tint, Rusak Ringan=amber tint,
Rusak Berat=red tint, status siklus tetap `StatusBadge`). Tombol aksi: radius 8, tinggi
48, teks 13px semibold; primer `bg-fc-teal-ink`; sekunder sky tint; ketiga indigo tint.
Input kode: tinggi 36, radius 13, border `fc-border`, ikon barcode kiri; tombol "Cek Kode"
teal tinggi 34. Baris riwayat: putih radius 8 `border-fc-border-soft` p-3 (kode · nama
13px semibold; waktu · lokasi 11px semibold muted; chip status kanan).

## Yang diserahkan ke builder

Implementasi penuh di `resources/js/pages/assets/Scan.tsx` mengikuti spesifikasi di
atas; verifikasi lint/build; tidak menyentuh file lain kecuali ditemukan kebutuhan
kecil yang selalu diberitahukan.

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
