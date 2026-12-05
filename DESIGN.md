---
name: Opti-Asset
description: "Enterprise asset management UI — Stitch/Cal-aligned: near-black brand, orange accent, Inter on white/gray neutrals, layered shadcn surfaces."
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

**Mobile navigation:** below `md`, the shell uses a compact sticky header (logo + page title + tenant pill, then theme toggle, notifications, user menu) and a fixed bottom navigation with five destinations: Beranda, Aset, Scan (center orange action), Aktivitas, and Lainnya. Lainnya opens the shadcn `Sheet` drawer containing the full sidebar menu; the sidebar trigger is not shown in the mobile header. Desktop keeps the sidebar + single sticky top bar. Dashboard content re-orders by priority (see Components — Dashboard) rather than shrinking the desktop grid.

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
