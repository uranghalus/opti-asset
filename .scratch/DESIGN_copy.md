---
name: Opti-Asset
description: "Enterprise asset management UI — FigCraft-led shell and dashboard (indigo/teal, Plus Jakarta Sans) on top of shadcn surfaces."
colors:
  # Brand & accent (Stitch / Cal palette)
  primary: "#292929"            # color-brand — near-black
  primary-hover: "#111827"      # gray-900
  primary-active: "#000000"
  accent-brand: "#ff7a45"       # color-accent — orange CTA & sorotan
  accent-brand-hover: "#f2662d"
  accent-brand-ink: "#292929"
  # Neutral (Stitch neutral palette)
  bg: "#f9fafb"                 # gray-50 paper
  surface: "#ffffff"            # color-bg — card/input/popover
  surface-sunken: "#f3f4f6"     # color-muted-bg
  border: "#e5e7eb"             # gray-200
  border-strong: "#d1d5db"      # gray-300
  ink: "#111827"                # gray-900 headings/body
  ink-body: "#374151"           # gray-700 body
  ink-muted: "#6b7280"          # color-muted — secondary text
  ink-subtle: "#9ca3af"         # gray-400 — placeholder/disabled
  focus: "#292929"
  # Semantic (Stitch)
  success: "#22c55e"
  warning: "#f59e0b"
  error: "#ef4444"
  destructive: "#ef4444"
  destructive-tint: "#fef2f2"
  # Status map (LOCKED — makna tetap; resep warna baru)
  status-act-text: "#15803d"
  status-act-bg: "#f0fdf4"
  status-act-border: "#bbf7d0"
  status-loan-text: "#1d4ed8"
  status-loan-bg: "#eff6ff"
  status-loan-border: "#bfdbfe"
  status-rpr-text: "#b45309"
  status-rpr-bg: "#fffbeb"
  status-rpr-border: "#fde68a"
  status-mut-text: "#6d28d9"
  status-mut-bg: "#f5f3ff"
  status-mut-border: "#ddd6fe"
  status-dsp-text: "#dc2626"
  status-dsp-bg: "#fef2f2"
  status-dsp-border: "#fecaca"
  # Tipe aset
  tipe-aktiva-text: "#292929"
  tipe-aktiva-bg: "#f3f4f6"
  tipe-peralatan-text: "#6b7280"
  tipe-peralatan-bg: "#ffffff"
  # FigCraft — v4.x (dashboard + shell). Lihat "Dashboard — FigCraft (v4.0)".
  # Hanya berlaku untuk pages/dashboard.tsx + components/dashboard/*; halaman lain tetap v3.
  fc-canvas: "#f9f7f6"          # page paper dashboard (light)
  fc-panel: "#ffffff"           # kartu panel dashboard
  fc-track: "#f2efed"           # track progress/segmented bar
  fc-border: "#d8d4d0"
  fc-border-soft: "#e8e5e2"
  fc-ink: "#25221e"
  fc-ink-muted: "#6b6762"
  fc-primary: "#4f46e5"         # indigo-600 — CTA, nav aktif, aksen utama dashboard
  fc-primary-hover: "#4338ca"
  fc-indigo-tint: "#eef2ff"
  fc-teal: "#0d9488"
  fc-teal-ink: "#0f766e"        # teal untuk teks di atas tint
  fc-teal-tint: "#e6f7f5"
  fc-sky: "#0284c7"
  fc-sky-ink: "#0369a1"
  fc-sky-tint: "#ebf5ff"
  fc-amber: "#8a5300"
  fc-amber-tint: "#fef6e6"
  fc-violet: "#7c3aed"
  fc-violet-tint: "#f3eeff"
  fc-red: "#de483a"
  fc-red-ink: "#b42318"
  fc-red-tint: "#fdf0ee"
  fc-green: "#2e6f40"           # status Aktif/Baik
  fc-neutral: "#a8a29e"         # kondisi "Tidak dicatat"
  # Dark theme
  dark-bg: "#111827"
  dark-surface: "#1f2937"
  dark-border: "#374151"
  dark-ink: "#f9fafb"
  dark-ink-muted: "#9ca3af"
  dark-primary: "#f3f4f6"
  dark-primary-ink: "#111827"
  dark-status-act-text: "#4ade80"
  dark-status-act-bg: "#052e16"
  dark-status-loan-text: "#60a5fa"
  dark-status-loan-bg: "#172554"
  dark-status-rpr-text: "#fbbf24"
  dark-status-rpr-bg: "#451a03"
  dark-status-mut-text: "#a78bfa"
  dark-status-mut-bg: "#2e1065"
  dark-status-dsp-text: "#f87171"
  dark-status-dsp-bg: "#450a0a"
typography:
  display:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"       # 30px
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"        # 20px
    fontWeight: 600
    lineHeight: 1.3
  title:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"       # 18px
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"           # 16px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"       # 14px
    fontWeight: 500
    lineHeight: 1.5
  caption:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"        # 12px
    fontWeight: 400
    lineHeight: 1.4
  mono:
    fontFamily: "Noto Sans Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  # FigCraft — skala dashboard & shell (lihat "Dashboard — FigCraft (v4.0)").
  # Skala lebih rapat dari v3, tidak menggantikan ramp global di atas.
  fc-display:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.33
  fc-kpi-value:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1
  fc-kpi-value-lg:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
  # Nilai KPI Data Aset (frame FigCraft `573`/`1556`) — 26px mobile, 32px sm+,
  # 36px lg+. Angka besar adalah elemen pembaca utama kartu ringkasan.
  fc-value-population:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1
  fc-section-title:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.35
  fc-card-title:
    fontFamily: "Plus Jakarta Sans, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.3
  fc-label:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.35
  fc-meta:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
  fc-micro:
    fontFamily: "Inter Variable, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "10px"
    fontWeight: 600
    lineHeight: 1
    # Inisial avatar 24–28px dan kbd ⌘K. Bukan teks baca — jangan dipakai
    # untuk label atau isi.
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  1: "4px"
  2: "8px"
  4: "16px"
  6: "24px"
  8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  button-brand:
    backgroundColor: "{colors.accent-brand}"
    textColor: "{colors.accent-brand-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  status-badge-act:
    backgroundColor: "{colors.status-act-bg}"
    textColor: "{colors.status-act-text}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
    height: "22px"
  sidebar-item-active:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: Stitch Enterprise Ops (v3.0)

> **Mode:** Operate — task completion over expression.
> **Product:** Opti-Asset — multi-tenant asset classification & management. Indonesian-language UI, corporate OIDC/SSO.
> **Source of truth:** the Stitch "Enterprise Asset Management UI" project (Dashboard Operasional Aset) and the Stitch `design.md` (Cal-style tokens), re-expressed on **shadcn/ui** semantic tokens.
> **This document is normative.** If code and this file disagree, code is wrong.
>
> **Pengecualian tercakup (v4.x):** `resources/js/pages/dashboard.tsx`, `resources/js/components/dashboard/*`, dan shell `resources/js/components/{app-sidebar,app-sidebar-header,app-mobile-header,app-mobile-nav,tenant-selector,nav-collapse,nav-user,search-bar,theme-toggle,app-content}.tsx` mengikuti bagian **"Dashboard — FigCraft (v4.0)"**; aturan v3 di bawah tetap berlaku untuk halaman konten lainnya.

## Overview

**Creative North Star: "Stitch Enterprise Ops"** — a clean, trustworthy operations console: near-black ink on white and gray surfaces, one warm orange accent that marks the action that matters, and a neutral gray system that lets data, not chrome, carry the color. Cal.com-style discipline: generous whitespace, crisp 1px borders, 12px cards, 8px controls, no decoration that does not inform.

This is an instrument, not a showcase. Users classify, find, and judge the state of thousands of assets; every surface either shortens that judgment or competes with it. Chrome is quiet: white sidebar, white top bar, gray-50 page paper, white cards with 1px borders. Brand color is near-black; the orange accent appears on the single primary CTA and a handful of highlights — never as a status hue.

**Key Characteristics:**

- Near-black brand `#292929` + orange accent `#FF7A45` on gray neutrals `#F9FAFB / #F3F4F6 / #E5E7EB`.
- Inter Variable for UI; Noto Sans Mono for codes, barcodes, and money (domain lock). `tabular-nums` on every figure.
- Status-first color lock: five asset statuses are semantic (Aktif/Dipinjamkan/Perbaikan/Mutasi/Dihapus), never decorative.
- Opaque surfaces, 1px borders; elevation only on real layers — card `sm`, popover/dropdown `md`→`lg`, toasts.
- Light-first with an equal dark peer (gray-900 ground, gray-800 cards) for desk night sessions; minimum WCAG AA.
- Data density 7/10 desktop lists, 5/10 mobile cards; touch targets ≥ 44×44px.
- Motion 150–200ms, colour/opacity/border transitions only; respect `prefers-reduced-motion`.

**Kept from v2.1 (domain rules that still bind):** Operate mode; Indonesian copy and `aria-label`s; the five-status meaning lock; mono codes + `tabular-nums`; honest empty states (no mock data, no dead links); one header system; tenant switcher always visible; light/dark parity; print/PDF light palette; 44px touch targets.

**Changed in v3.0:** primary palette indigo→near-black; secondary accent → Stitch orange; UI face Public Sans→Inter; card/paper relationship → white cards on gray-50; shadows re-based on Stitch sm/md/lg; nav items flattened to 36px/radius-md without gradients or hover-lift; dashboard composition → header + KPI cards + charts + queue (hero-metric masthead retired).

---

## Dashboard — FigCraft (v4.x, dashboard + shell)

**Scope.** Aturan di bagian ini berlaku untuk `resources/js/pages/dashboard.tsx`, `resources/js/components/dashboard/*`, dan shell FigCraft (`app-sidebar`, `app-sidebar-header`, `app-mobile-header`, `app-mobile-nav`, `tenant-selector`, `nav-collapse`, `nav-user`, `search-bar`, `theme-toggle`, `app-content`). Halaman konten lain tetap memakai sistem v3 di bawah.

**Sumber kebenaran.** File `opti-asset.figcraft`, frame `id:2` "Opti-Asset — Dashboard Desktop (1440px)" dan `id:1348` "Opti-Asset — Dashboard Mobile (390px)" (keduanya ready-for-dev) — ringkasannya di `planning/dashboard-figcraft-ready-for-dev.md`. Angka di frame adalah contoh isi; nilai riil selalu dari `DashboardController`.

### Palet & token

Semua warna dashboard lewat token `--fc-*` (`resources/css/app.css`) → utility `fc-*` (`bg-fc-panel`, `text-fc-ink`, `border-fc-border`, …). **Tidak ada hex literal di komponen dashboard.**

| Peran | Token | Light | Dark | Dipakai untuk |
| --- | --- | --- | --- | --- |
| Paper | `fc-canvas` | `#FFFFFF` | `#171512` | latar halaman & header |
| Panel | `fc-panel` | `#F9F7F6` | `#201D1A` | kartu, sidebar, input pencarian |
| Track | `fc-track` | `#F2EFED` | `#2A2724` | bar tersegmentasi, tab list |
| Border | `fc-border` / `fc-border-soft` | `#D8D4D0` / `#E8E5E2` | `#3A3631` / `#2E2A26` | outline kartu / divider |
| Ink | `fc-ink` / `fc-ink-muted` | `#25221E` / `#6B6762` | `#F2EFEC` / `#A8A29E` | judul & nilai / meta |
| Primary | `fc-primary` (+`-hover`, `-tint`) | `#4F46E5` / `#4338CA` / `#EEF2FF` | `#818CF8` / `#6366F1` / tint gelap | CTA, tautan, aksen KPI |
| Teal | `fc-teal` (+`-ink`, `-tint`) | `#0D9488` / `#0F766E` / `#E6F7F5` | `#2DD4BF` / `#5EEAD4` | populasi & opname |
| Sky | `fc-sky` (+`-ink`, `-tint`) | `#0284C7` / `#0369A1` / `#EBF5FF` | `#38BDF8` / `#7DD3FC` | peralatan & peminjaman |
| Amber | `fc-amber` (+`-tint`) | `#8A5300` / `#FEF6E6` | `#FBBF24` | dipinjam, garansi, rusak ringan |
| Violet | `fc-violet` (+`-tint`) | `#7C3AED` / `#F3EEFF` | `#A78BFA` | langkah audit, status DSP |
| Red | `fc-red` (+`-ink`, `-tint`) | `#DE483A` / `#B42318` / `#FDF0EE` | `#F87171` / `#FCA5A5` | rusak berat, perlu tindak lanjut |
| Green | `fc-green` | `#2E6F40` | `#34D399` | Aktif (ACT), kondisi Baik |
| Neutral | `fc-neutral` | `#A8A29E` | `#78716C` | kondisi "Tidak dicatat" |

**Aturan tint.** Kartu KPI dan kartu status memakai tint + border aksen **9–20%**, bukan blok warna penuh. Teks di atas tint wajib memakai varian `-ink` (teal/sky/red) — bukan hue mentah — supaya kontras ≥ 4.5:1 di light maupun dark.

**Aturan kontras dark.** `fc-primary` di dark adalah indigo terang; teks di atasnya memakai `text-fc-canvas` (gelap), bukan putih (putih hanya 2.98:1). Sama untuk avatar/tile indigo dan tombol CTA.

### Tipografi

- **Judul halaman:** Plus Jakarta Sans 24px/700, tracking −0.6px.
- **Judul kartu:** Plus Jakarta Sans 13px/700 (14px di `sm`+).
- **Nilai KPI:** Plus Jakarta Sans 26px/700 (32px di `sm`+), `tabular-nums`.
- **Label KPI & badge:** Inter 11px/600, boleh 2 baris (`break-words`), jangan `truncate`.
- **Body/meta kartu:** Inter 12–13px; kode aset mono 11px.
- Lantai skala dashboard 11px, khusus micro-label; teks isi tidak pernah di bawah 12px.

### Komposisi

Urutan vertikal sama untuk desktop 1440 dan mobile 390 (grid berbeda):

1. **Page intro** — h1 + satu baris deskripsi; aksi kanan: `Tambah Aset` (indigo) + `Lihat Mutasi` (outline). Di mobile aksi turun ke baris sendiri.
2. **Banner panduan 4 langkah** — badge "4 Langkah Utama", 4 kartu tint (indigo/teal/amber/violet) bernomor. Mobile: hanya langkah 1 + "Lihat 3 langkah lainnya"; dismissal dipersist ke `localStorage` per tenant.
3. **Strip KPI 2×2 / 4 kolom** — Total Populasi (teal), Aktiva Tetap (indigo), Peralatan (sky), Perlu Tindak Lanjut (red). Setiap kartu: ikon+label, angka besar + unit, satu sub-baris nyata, tombol Info 28px. Kartu "Perlu Tindak Lanjut" menautkan ke daftar aset terfilter `condition=Rusak Berat`.
4. **Ringkasan populasi 1/2/3 kolom** — Status Siklus Hidup, Kondisi Fisik, Sebaran Klasifikasi. Bar tersegmentasi + legenda dot/label/jumlah/persen. Segmen bernilai 0 tidak dirender.
5. **Prioritas Hari Ini** (mobile, `< xl`) — aset rusak berat / garansi lewat tempo, tiap baris menuju detail aset.
6. **Operasional 8+4** — kiri: Tindak Lanjut (tab Persetujuan / Garansi / Dipinjamkan; tabel di `sm`+, kartu bertumpuk di bawah `sm`); kanan: Ringkasan Stock Opname (tint teal, empty state jujur selama modul belum ada).

**Aturan data.** Persentase legenda dihitung dengan metode *largest remainder* (`share()` di `register-types.ts`) supaya total selalu 100%, tidak pernah 101/102%. Modul yang belum ada (stock opname) dikirim `null` dan dirender sebagai empty state — tidak ada angka contoh, baris palsu, atau tautan mati.

### Shell (v4.1)

Shell memakai bahasa visual yang sama dengan dashboard; frame acuan tetap `id:2` (sidebar 260px + header 72px) dan `id:1348` (header 60px + bottom nav 68px).

- **Sidebar** — lebar 260px, latar `fc-canvas`/`bg-sidebar` (`#F9F7F6` light, `#171512` dark), border kanan 1px `fc-border`, padding 16px, tanpa inset/margin ke konten. Brand: tile 32px radius 8 `fc-primary` + wordmark Plus Jakarta Sans 16/600 + tombol ciutkan 28px (desktop saja).
- **Kartu tenant** — tint indigo `fc-primary-tint`, border `fc-primary/10`, radius 10px, padding 12px; label "Organisasi Aktif" 11/600 uppercase `fc-primary`, baris kedua tile 28px + nama 13/600 + chevron. Collapsed: hanya tile 28px.
- **Grup nav** — label 11/600 uppercase berwarna per grup (Utama indigo, Siklus Hidup teal, Master Data violet, Laporan & Audit sky, Pengaturan netral). Item 38px, radius 8px, padding 8/12, gap 12, ikon 19px mengikuti warna grup; item aktif diisi `fc-primary` dengan teks/ikon putih (`text-fc-canvas` di dark). Jarak antar-grup 16px, antar-item 4px.
- **Kartu bawah sidebar** — 42px, radius 10px, border `fc-border-soft`, avatar 24px + nama 12/600. Frame FigCraft memakai kartu "Dokumentasi & Panduan"; karena belum ada rute dokumentasi, slot itu dipakai untuk identitas pengguna (tidak membuat tautan mati).
- **Header desktop** — tinggi 72px, `bg-card`, border bawah `fc-border`, padding 24px; trigger ciutkan 32px; judul halaman Plus Jakarta Sans 15/600 + meta nama tenant 12/400 (fungsi logo terpusat di sidebar, tidak diulang di header); pencarian 36px radius 13px `fc-border`/`fc-panel` (`dark:bg-fc-canvas`); CTA "Scan Aset" indigo 34px radius 8 padding 8/16 ikon 18; theme toggle pill amber 34px dengan dua pilihan lingkaran 24px (frame memakai pil "Dokumentasi" — di aplikasi belum ada rute dokumentasi, slot itu tidak dirender); blok pengguna avatar 32px inisial indigo + nama 13/600 + chevron; tambahan aplikasi yang tidak ada di frame: notifikasi (`NotificationBell`) — fungsionalitas yang wajib dipertahankan. Lebar pencarian 240/260/300px pada `lg`/`xl`/`2xl`; entry ikon pencarian di bawah `lg` dan CTA hanya di `xl`+.
- **Header mobile** — 60px, pill tenant (28px, tint indigo) di kiri; aksi 40px (tema, notifikasi, pengguna) di kanan. Judul halaman ada di konten halaman, bukan di bar.
- **Bottom nav mobile** — 68px, 5 tujuan, ikon 20px + label 11/600 berwarna per tujuan (Beranda indigo, Aset teal, Aktivitas sky, Menu violet); aksi Scan berupa lingkaran indigo 48px di tengah. Tidak ada elevasi/shadow.
- **Responsif** — breadcrumb tenant di header hanya ≥ `2xl`; nama pengguna ≥ `xl`; lebar pencarian 240/260/300px pada `lg`/`xl`/`2xl`; strip KPI dashboard 2 kolom di bawah `1366px` lalu 4 kolom (label "Peralatan / Perlengkapan" harus tetap satu baris).

### Kartu & kontrol

- Radius kartu `xl` (12px), border 1px `fc-border`, shadow `0 1px 0 rgba(0,0,0,.04)` — satu-satunya elevasi.
- Header kartu: judul 13px bold + tombol Info (ikon 16px, hit area 28×28) dengan tooltip shadcn.
- Tab: pill `fc-track`, trigger aktif `fc-panel` + shadow, tinggi minimum 36px; daftar tab boleh di-scroll horizontal di mobile tanpa memotong kartu.
- Tombol aksi dashboard minimum 36px; ikon-only minimum 24×24 hit area (44px bila ruang memungkinkan).
- Tabel: header 11px uppercase `fc-ink-muted`, baris 13px, hover `fc-track/60`; di bawah `sm` tabel diganti kartu bertumpuk berisi field keputusan yang sama (kode, nama, lokasi/PIC, status, Detail).

### Yang tidak boleh

- Menambah hero metric besar, donut chart, atau kartu dekoratif yang tidak ada di frame FigCraft.
- Memakai oranye `accent-brand` v3, near-black `#292929`, atau Inter-only di area dashboard maupun shell FigCraft.
- Merender angka contoh/persentase statis, atau badge/tab yang menautkan ke route yang tidak ada.
- Menyembunyikan angka nol dengan memalsukan data — sembunyikan **segmen** nol, bukan datanya.
- Membuat kartu "Dokumentasi & Panduan" palsu tanpa halaman tujuan.

---

## Colors

All colours are consumed through **semantic Tailwind/shadcn tokens** (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `bg-accent-brand`, …). Hex literals belong in `resources/css/app.css` only.

### Stitch → shadcn token map (light)

| Stitch token | Hex | CSS variable | Tailwind utility |
| --- | --- | --- | --- |
| `color-brand` | `#292929` | `--primary` | `bg-primary` / `text-primary` |
| `color-bg` | `#FFFFFF` | `--card`, `--popover` | `bg-card` |
| `color-muted-bg` | `#F3F4F6` | `--muted`, `--accent`, `--secondary` | `bg-muted` / `bg-accent` |
| gray-50 (background tint) | `#F9FAFB` | `--background` | `bg-background` |
| `color-muted` | `#6B7280` | `--muted-foreground` | `text-muted-foreground` |
| gray-900 | `#111827` | `--foreground` | `text-foreground` |
| gray-400 | `#9CA3AF` | placeholder/disabled | `text-muted-foreground/70` |
| gray-200 | `#E5E7EB` | `--border`, `--input` | `border-border` |
| `color-accent` | `#FF7A45` | `--accent-brand` | `bg-accent-brand` / `text-accent-brand` |
| `color-success` | `#22C55E` | `--success` | `text-success` / `bg-success` |
| `color-warning` | `#F59E0B` | `--warning` | `text-warning` / `bg-warning` |
| `color-error` | `#EF4444` | `--error`, `--destructive` | `text-destructive` |

### Primary & accent
- **Primary near-black** (`#292929`): default buttons, active nav, focus ring, brand mark, links, selection tints. 14.7:1 on white.
- **Accent orange** (`#FF7A45`): the single page CTA (`brand` button variant), chart-1, and restrained highlights. Text on orange is `#292929` (5.4:1) — never white (2.6:1, fails AA). ≤ 10% of any screen.
- **Primary muted** (`#F3F4F6`, border `#E5E7EB`): selected rows, active nav item, active filter chips. Selection is a gray tint, never a filled orange/black block.

### Neutral
- **Paper** (`#F9FAFB`): app background. **Surface** (`#FFFFFF`): cards, sheets, inputs, tables, popovers, sidebar.
- **Sunken** (`#F3F4F6`): table header rows, inset panels, KPI icon tiles.
- **Ink** (`#111827`), **body** (`#374151`), **muted** (`#6B7280`), **subtle** (`#9CA3AF`).
- **Border** (`#E5E7EB`) / **Border strong** (`#D1D5DB`): resting dividers and input strokes.

### Semantic actions
- **Destructive/error** (`#EF4444`, tint `#FEF2F2`): Hapus, Tolak, irreversible confirmations only.
- **Success** (`#22C55E`), **Warning** (`#F59E0B`): toasts and callouts — and status badges via the locked recipes below.

### Status (LOCKED — P1)
Badge recipe: `text` on `bg` with 1px `border`; label text always present — color is never the sole channel. Meaning never changes; hex values follow the Stitch neutral/semantic family.

| Status | Code | Light text / bg / border | Dark text / bg |
| --- | --- | --- | --- |
| Aktif | ACT | `#15803D` / `#F0FDF4` / `#BBF7D0` | `#4ADE80` / `#052E16` |
| Dipinjamkan | LOAN | `#1D4ED8` / `#EFF6FF` / `#BFDBFE` | `#60A5FA` / `#172554` |
| Dalam Perbaikan | RPR | `#B45309` / `#FFFBEB` / `#FDE68A` | `#FBBF24` / `#451A03` |
| Dimutasi | MUT | `#6D28D9` / `#F5F3FF` / `#DDD6FE` | `#A78BFA` / `#2E1065` |
| Dihapus | DSP | `#DC2626` / `#FEF2F2` / `#FECACA` | `#F87171` / `#450A0A` |

**The Status Lock Rule.** These hues are semantic, not free accents. Badge `habis` / `segera habis` memakai resep DSP, bukan destructive merah; setiap badge status disertai teks atau ikon.

**The Two Reds Rule.** `destructive` belongs to actions (buttons that delete/reject). Status DSP owns its own red family.

### Tipe Aset
- **Aktiva Tetap**: `#292929` on `#F3F4F6`, 1px `#E5E7EB` border.
- **Peralatan**: `#6B7280` on `#FFFFFF`, 1px `#E5E7EB` border.
Tipe badges are outline-tinted and quieter than status badges.

### Dark theme
- **Background** `#111827`, **surface** `#1F2937`, **border** `#374151`, **ink** `#F9FAFB`, **muted** `#9CA3AF`.
- **Primary** flips to `#F3F4F6` with `#111827` ink so filled buttons stay legible on dark; orange accent stays `#FF7A45` with `#111827` ink.
- Status recipes shift to dark variants; hue meaning never changes. Kontras minimal WCAG AA.

**The No-Glass Rule.** No glassmorphism, frosted panels, `backdrop-filter` on chrome, glow, or decorative gradients. Opaque + 1px border is the cheapest way to look trustworthy.

## Typography

**Display/Body Font:** Inter Variable (fallback `ui-sans-serif, system-ui, sans-serif`), weights 400/500/600/700 — loaded from `@fontsource-variable/inter` (self-hosted, no CDN).
**Code/Figure Font:** Noto Sans Mono (fallback `ui-monospace, SFMono-Regular, monospace`).

**Character:** high x-height, open apertures, unfussy numerals; legible at 12px in dense Indonesian table headers. All figures use `tabular-nums`.

### Type ramp / hierarchy
Minimum 12px, nothing below it.
- **Display** — 30px / 700 / 1.2: page titles (Dashboard header).
- **Headline** — 20px / 600 / 1.3: section headers, dialog titles.
- **Title** — 18px / 600 / 1.4: card titles (dashboard cards use 14px semibold inside compact headers).
- **Body** — 16px / 400 / 1.6; supporting copy 14px.
- **Label** — 14px / 500: field labels, table headers, buttons.
- **Caption** — 12px / 400–500: meta, timestamps, table footnotes, KPI labels.
- **Mono** — 14px / 500: asset codes, barcode, book values — always `tabular-nums`.

**The Code Face Rule.** Asset codes, barcode values, and monetary values are always mono with `font-variant-numeric: tabular-nums` — never the UI sans. Money renders Indonesian-formatted (`Rp1.250.000`).

## Shapes

Gently rectangular, ledger-like. Radii: `sm` 4px (badges, chips) · `md` 8px (buttons, inputs, menus, nav items, icon tiles) · `lg` 12px (cards, sheets, dialogs) · `full` avatars only. Borders are 1px at rest; focus is a 3px `ring`/`ring-primary` halo (shadcn pattern). Badges are soft rectangles, never capsules. **Pill-shaped CTAs are banned** — pills are for avatars and status dots.

## Elevation & Depth

Depth comes from the paper→surface shift (gray-50 → white) + 1px border + a single structural shadow where a layer truly floats.

### Shadow vocabulary (Stitch scale)
- **shadow-card** (`0 1px 2px rgba(0,0,0,0.05)`): resting cards when separation needs a nudge; inputs.
- **shadow-card-hover** (`0 4px 12px rgba(0,0,0,0.08)`): interactive cards/dropdown trigger on hover.
- **shadow-overlay** (`0 8px 24px rgba(0,0,0,0.12)`): dialogs, popovers, dropdown menus.
- **shadow-toast** (`0 4px 16px rgba(0,0,0,0.12)`): toasts.
- **shadow-sticky** (`0 1px 0 rgba(0,0,0,0.06)`): sticky top bar on scroll.

**The Structural Shadow Rule.** Shadows mark real elevation. No zero-offset colored halos, no multi-layer decoration, no hover-lift beyond 150–200ms colour/border changes.

## Layout & Navigation

Shell desktop: collapsible left sidebar (white surface, 52px icon rail when collapsed, 1px right border) + **one** sticky top bar (h-14, `bg-background`, bottom border, shadow on scroll) + content as white cards on gray-50 paper.

- Screen padding: 16px mobile, 24–32px desktop. Form stack gap 16px; section gap 24–32px.
- Breakpoints: `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.
- Density: 7/10 desktop lists (36–44px rows), 5/10 mobile cards.
- Touch targets ≥ 44×44px everywhere; icon-only buttons keep a 44px hit area even when the glyph is 20px.
- Below `md`, dense tables collapse to card stacks carrying the same decision-relevant fields — responsive is a layout change, never a data downgrade.
- Tenant name is always visible in the top bar; long names truncate with `ellipsis`, never wrap the bar.

**Desktop navigation:** sidebar groups with uppercase 12px caption labels; items are 36px rows, radius `md`, icon + 14px label. Active = `primary-muted` row with `primary` text and 1px `primary-muted-border`; hover = `accent` fill, no lift.

**Mobile navigation:** below `md`, the shell uses a compact sticky header and a fixed bottom navigation with five destinations: Beranda, Aset, Scan (center indigo action), Aktivitas, and Menu. Menu opens the shadcn `Sheet` drawer containing the full sidebar menu; the sidebar trigger is not shown in the mobile header. Desktop keeps the sidebar + single sticky top bar. Dashboard content re-orders by priority (see Components — Dashboard) rather than shrinking the desktop grid.

> **Digantikan (v4.1):** detail header mobile, bottom nav, dan sidebar kini mengikuti bagian **"Shell (v4.1)"** di atas.

**Print/PDF:** light palette forced; sidebar/top bar hidden; cards avoid page breaks; interactive-only elements hidden.

## Components

### Shell — Sidebar (`AppSidebar`)
White surface, 1px right border. Header: near-black rounded-md brand mark + app name + exactly one version badge. Nav groups with uppercase 12px caption headings; items are 36px rows, radius `md`, icon + label.

- **Active item:** `primary-muted` background, `primary` text/icon, 1px `primary-muted-border` — a selected row, not a filled block.
- **Hover:** `accent` background, no lift, no shadow.
- **Collapsed (icon rail):** tooltip (or sr-only text) carries the item name; group headings use `sr-only` full text, never bare `"..."`.
- **Footer:** secondary nav + real user menu (avatar → dropdown: Profil, Keamanan, Tampilan, Keluar). Dead links are removed, not restyled.

### Shell — Top Bar (`AppSidebarHeader`)
Sticky, h-14, opaque `background`, 1px bottom border, sticky shadow on scroll. Left: sidebar trigger (ghost icon button, 44px hit) + search. Right: tenant switcher, notifications, theme toggle, user menu. Nothing else ships a second header.

### Shell — Mobile Header (`AppMobileHeader`)
Only below `md`. Sticky 56px header: 32px near-black brand mark, page title (16px semibold, truncating), and a compact tenant pill (initial avatar + name + chevron) on the left; theme toggle, notification, and avatar (44px hit areas) on the right. No sidebar trigger and no search field — full-bleed page content owns its search affordance. Safe-area top inset respected.

### Shell — Mobile Bottom Nav (`AppMobileNav`)
Only below `md`. Fixed 72px bar on `card` with 1px top border, safe-area bottom inset. Five 44px+ destinations: Beranda, Aset, Scan, Aktivitas, Lainnya. Scan is the center action: 48px orange `accent-brand` tile with near-black ink and restrained shadow. Active tab uses `primary` text + heavier icon stroke; inactive uses `muted-foreground`. Lainnya opens the sidebar `Sheet`; when no primary tab matches the current URL it is the active tab. Content reserves bottom space equal to the bar height + safe area.

### Search bar
Opaque `card` field on 1px `border`, radius `md`, height 40px. Focus: `ring` halo, background stays opaque. Placeholder in `muted-foreground`. A `⌘K` badge ships only if the shortcut is wired.

### Tenant switcher
Outline button, `md` radius, min-height 44px, tenant name truncating at `max-w` with ellipsis. Dropdown: opaque surface, `overlay` shadow; active tenant marked with a solid `primary` dot + "Aktif" label and a `primary-muted` row tint.

### Buttons
- **Primary (near-black):** default variant — the main action in forms and dialogs. `#FFFFFF` on `primary`, radius `md`, height 40px.
- **Brand (orange):** single page-level CTA only (dashboard "Kelola Aset"). `#292929` on `#FF7A45`, radius `md`; hover darkens to `#F2662D`.
- **Secondary (outline):** 1px `border`, `card` fill; cancel and alternatives.
- **Ghost:** toolbars and icon buttons; 44px hit target, Indonesian `aria-label`.
- **Destructive:** irreversible actions only; bulk requires a confirm dialog.
- Loading: spinner replaces icon, label persists, `aria-busy="true"`, width locked.

### Inputs / Fields
Opaque `card`, 1px `border`, radius `md`, height 40px. Label above, error below in `destructive` with icon, hint in `muted-foreground`. Focus: `ring` halo — never a colored glow. `aria-invalid` + `aria-describedby` wired.

### Badges (Status / Tipe / Version)
Soft rectangle (`sm` 4px), locked recipes, real text content — colour-only or `aria-label`-only badges are banned. One version badge in the sidebar header; version strings do not repeat across chrome.

### Cards / Containers
`card` white, radius `lg` (12px), 1px `border`, no resting shadow by default (border carries the edge; `shadow-card` only where a float must read). Internal padding 16px (density allows 24px on feature panels). Dashboard section headers: 14px semibold title + 12px muted description + a neutral 36px icon tile (`bg-muted`, `text-muted-foreground`).

### Dashboard (`resources/js/pages/dashboard.tsx`)
> **Digantikan (v4.0):** komposisi dashboard kini mengikuti FigCraft — lihat bagian **"Dashboard — FigCraft (v4.0, dashboard-scoped)"** di atas. Poin di bawah hanya berlaku untuk halaman non-dashboard yang memakai pola kartu/aksi v3.

- **Header:** 30px/700 "Dashboard" + 14px muted description; actions right — orange `brand` CTA "Kelola Aset" + outline "Mutasi". No hero-metric card.
- **KPI strip:** five cards — Total Aset, Integritas Klasifikasi (with 1.5px progress bar), Mutasi pending, Penghapusan pending, Garansi ≤30 hari. 12px label, 30px bold `tabular-nums` value, 12px sub, 40px neutral icon tile. Mobile: horizontal scroll-snap carousel; sm 2-col; lg 3-col; xl 5-col.
- **Charts row:** status donut (2/5) + "Aset per Klasifikasi" ranked list (3/5); status slices always carry label + count + percent.
- **Activity + warranty:** recent activity feed with Mutasi/Disposal tabs (2/3) + warranty watch (1/3).
- **Approval queue:** pending transfers/disposals with Setujui/Tolak wired to Wayfinder routes and `useCan` permission checks; disabled-with-reason when tenant null or unauthorised.
- **Mobile order:** header → KPI → approval queue → charts → activity/warranty. Desktop order: header → KPI → charts → activity/warranty → approval queue.

### Empty states
Lucide icon + one honest Bahasa Indonesia sentence + a real CTA only when one exists. No mock data to decorate an empty state.

### Toast
Solid surface (no glass), semantic icon tint, `md` radius, `toast` shadow, stacked above the mobile nav, `aria-live="polite"`, max 3 visible.

## Do's and Don'ts

### Do:
- **Do** use `primary` near-black `#292929` for default buttons, active nav, focus rings and the brand mark; **Do** reserve `accent-brand` orange `#FF7A45` for the single page CTA and restrained highlights (≤ 10% of a screen).
- **Do** keep every surface opaque with a 1px `border` (`#E5E7EB` light / `#374151` dark); depth comes from the paper→surface shift + the structural shadow scale.
- **Do** set active sidebar/nav state as `primary-muted` + 1px border with `primary` text; hover is a flat `accent` fill.
- **Do** keep codes, barcodes, and money in Noto Sans Mono with `tabular-nums`; label copy in Bahasa Indonesia.
- **Do** use dark text (`#292929`) on the orange CTA — white fails contrast.
- **Do** keep exactly one header, one version badge, and honest empty states everywhere.
- **Do** verify both themes and a 44px touch target before shipping any chrome element.

### Don't:
- **Don't** use glass, `backdrop-blur`, glow, or decorative gradients on chrome.
- **Don't** hardcode legacy accents (`#2D82B7`, `sky-*`, `slate-*` gradients) or any hex inside components — use semantic tokens; add the token if missing.
- **Don't** use Soft-UI inset shadows, hover-lift/translate, or gradients on nav items and static controls; motion is feedback only, 150–200ms.
- **Don't** fill nav or widgets with mock data or dead links; an honest empty state beats a decorated lie.
- **Don't** reuse status hues for decoration or the primary/accent brand for status.
- **Don't** pill-shape CTAs, use emoji in chrome, or style asset codes in the UI sans.
- **Don't** pair white text with the orange accent (2.6:1) — the accent's ink is near-black.

## Perubahan arah desain (v2.1 → v3.0)

Arah visual diselaraskan dengan Stitch "Enterprise Asset Management UI" / `design.md` (Cal-style): dari indigo-violet Strope-tinged/Opname Field Desk ke near-black + orange pada neutral gray, di atas arsitektur shadcn/ui.

**Yang berubah:**
- Brand `#635BFF` (indigo) → `#292929` (near-black); aksen baru `#FF7A45` (orange) untuk CTA utama; latar `#F6F9FC` → `#F9FAFB`; surface tetap `#FFFFFF`.
- UI face Public Sans → Inter Variable (self-hosted via `@fontsource-variable/inter`); Noto Sans Mono tetap untuk kode/nilai.
- Status recipes dipetakan ulang ke keluarga warna Stitch (green/blue/amber/violet/red) dengan makna LOCKED yang sama.
- Shadow card/hover/overlay/toast memakai skala Stitch (sm 0 1px 2px, md 0 4px 12px, lg 0 8px 24px).
- Nav sidebar: 36px baris, radius-md, tanpa gradient/glow/hover-lift; item aktif = tint abu + border, bukan blok filled.
- Dashboard: masthead hero-metric diganti header halaman + lima kartu KPI; chart donut 2/5 + peringkat 3/5; urutan mobile/desktop dipertahankan berbasis prioritas.
- Radius token: `sm` 4 / `md` 8 / `lg` 12 / `full` 9999; `--radius` dasar 8px.

**Yang dipertahankan:**
- Mode Operate, copy Bahasa Indonesia, resep status LOCKED (makna tidak berubah), mono + `tabular-nums`, empty state jujur, print-safe dashboard.
- Struktur shell (sidebar kiri + satu top bar), token semantik shadcn, konvensi aksesibilitas, tenant switcher, dark mode, permission checks.
- Tidak ada data palsu; `asset_by_type`/`asset_by_location` tidak dirender ulang sebagai ValueLedger (sesuai keputusan v2.1).

Alasan: menyelaraskan shell & dashboard dengan sistem desain Stitch yang bersih, terpercaya, dan berlapis — tanpa mengorbankan kejelasan data maupun fungsi yang sudah berjalan.

## Data Aset & Detail Aset — FigCraft (v4.2)

**Scope.** `resources/js/pages/assets/Browse.tsx` + `resources/js/pages/assets/components/*` (komponen `figma-tokens.ts`, `asset-population-summary.tsx`, `asset-advanced-filter-panel.tsx`, `asset-classification-explorer.tsx`, `asset-inventory-bar.tsx`, `asset-bento-card.tsx`, `asset-group-heading.tsx`, `asset-pagination-footer.tsx`, `asset-filter-sheet.tsx`, `asset-mobile-inventaris.tsx`, `asset-selection-dialogs.tsx`), ditambah modul Stock Opname (`app/Models/StockOpname*`, `app/Enums/StockOpname*`, `StockOpnameController`, migrasi `create_stock_opnames_table`).

Frame acuan: `573` Asset Data Grid & Advanced Filter Desktop (1440), `1556` Data Aset Mobile (390), `1955` Detail Aset Desktop (1280), `2457` Detail Aset Mobile (390) — ringkasannya di `planning/asset-figcraft-ready-for-dev.md`.

- **Ringkasan populasi:** 4 kartu (Total Unit Terdaftar teal, Aktiva Tetap indigo, Peralatan Operasional sky, Unit Tersaring violet) — radius 10, nilai 26/32/36px Plus Jakarta Sans, satuan 13px, tombol info 15px dengan tooltip.
- **Panel filter lanjutan:** judul 15/600 + badge "Semua Kriteria"; aksi Reset / Cetak Label Massal / Impor Spreadsheet / Ekspor XLSX & PDF (tombol 36px radius 8 bertinta sesuai warna aksi); grid 8 kontrol 4 kolom (label 13/600 + info 14px + field 44px radius 13).
- **Preset cepat:** chip pill radius penuh 24px — Semua Unit, Rusak Berat / Perbaikan, Sedang Dipinjam, Aktiva Tetap. Angka chip dihitung dengan predikat yang sama dengan hasil filter (`presetCounts` di `AssetController@browse`), jadi tidak ada angka yang menyesatkan.
- **Inventaris bertab:** tab "Tampilan Bento Grid" / "Tampilan Tabel"; kiri penjelajah klasifikasi (label "HIERARKI KLASIFIKASI" 11/600, baris root + grup berikon folder, anak indent, jumlah per node); kanan inventaris dikelompokkan per klasifikasi (judul 16/600 + badge "N Unit (x %)" + meta klaster).
- **Kartu aset:** radius 10, `bg-fc-panel`, border `fc-border`, padding 16; checkbox, kode 13/600 `fc-indigo-ink`, badge tipe, nama, spesifikasi, lokasi + PIC, badge status/kondisi, tombol Detail.
- **Bulk actions:** Cetak Label Terpilih (route label dengan `ids`), Ajukan Mutasi (`POST assets/bulk-transfer` — satu permohonan per aset), Tandai Opname (membuat sesi Stock Opname).
- **Mobile:** judul 18/600 + CTA Tambah 34px, kartu ringkasan 2 kolom, search + tombol Filter (sheet), chip klasifikasi horizontal, tab mode tampilan di track `fc-track`, daftar kartu penuh, footer paginasi.
- **Detail Aset** (frame `1955`/`2457`) belum diimplementasikan pada iterasi ini.

---

## Perubahan arah desain (v3.0 → v4.0/v4.1)

Dashboard dan shell dipindahkan ke dunia visual FigCraft (file `opti-asset.figcraft`, frame `id:2` desktop & `id:1348` mobile) karena hasil implementasi v3 tidak lagi cocok dengan desain yang sudah disetujui.

**Yang berubah (dashboard):**
- Palet: near-black `#292929` + oranye `#FF7A45` → indigo `#4F46E5` + tint teal/sky/amber/violet/red/green (`--fc-*`).
- Tipografi: Inter 30px display → Plus Jakarta Sans 24px judul, 26/32px nilai KPI, skala meta 11–13px.
- Komposisi: 5 KPI + donut + activity feed → banner 4 langkah, 4 KPI, 3 kartu ringkasan (siklus hidup/kondisi/klasifikasi), tindak lanjut bertab 8+4, prioritas mobile.
- Komponen baru: `kpi-card`, `summary-cards`, `follow-up-card`, `opname-summary`, `priority-list`; 13 komponen dashboard v3 dihapus.
- Persentase legenda memakai *largest remainder*; segmen nol tidak dirender; dark mode memakai varian `-ink` + `text-fc-canvas` di atas indigo terang.

**Yang berubah (shell, v4.1):**
- Sidebar 260px: brand tile indigo + wordmark, kartu tenant tint indigo berlabel "Organisasi Aktif", label grup berwarna, item 38px dengan ikon berwarna, kartu bawah 42px.
- Header desktop 72px: logo indigo (bukan near-black), pencarian gaya FigCraft, CTA "Scan Aset" indigo (bukan oranye), theme toggle pill amber.
- Header mobile 60px dengan pill tenant; bottom nav 68px dengan label berwarna dan Scan sebagai lingkaran indigo 48px.
- Konten menempel ke sidebar (inset/margin shadcn dihapus).

**Yang dipertahankan:** struktur sidebar + satu top bar, tenant switcher, permission checks, konvensi copy Bahasa Indonesia, status LOCKED, empty state jujur, print-safe, dan dark mode.

**Catatan lingkup:** halaman konten non-dashboard (tabel, form, settings) masih memakai komponen v3 (near-black + oranye) sampai halaman tersebut dimigrasikan. Shell dan dashboard sudah konsisten dengan FigCraft.
