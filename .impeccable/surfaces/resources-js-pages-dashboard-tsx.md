---
version: 1
slug: "resources-js-pages-dashboard-tsx"
primary_target: "resources/js/pages/dashboard.tsx"
related_targets:
  - "resources/js/components/dashboard/dashboard-header.tsx"
  - "resources/js/components/dashboard/register-strip.tsx"
  - "resources/js/components/dashboard/register-section.tsx"
  - "resources/js/components/dashboard/status-ledger.tsx"
  - "resources/js/components/dashboard/ranked-list.tsx"
  - "resources/js/components/dashboard/activity-ledger.tsx"
  - "resources/js/components/dashboard/warranty-watch.tsx"
  - "resources/js/components/dashboard/approval-queue.tsx"
  - "resources/js/components/nav-main.tsx"
---

# Surface brief — Dashboard Operasional Aset (`resources/js/pages/dashboard.tsx`)

- Scope: halaman dashboard + komponen `components/dashboard/*` + nav sidebar yang tampil di shell.
- Mode pengunjung: Operate — operator membaca kondisi aset dan memproses antrean persetujuan.
- Sumber arah: Stitch "Enterprise Asset Management UI" (Dashboard Operasional Aset) via `cal.design.md`; DESIGN.md v3.0.

## Tugas & isi

- Audiens: admin aset enterprise, Bahasa Indonesia, SSO, operasional desktop-berat.
- Pekerjaan: menilai kesehatan data aset, melihat status & klasifikasi, memproses mutasi/penghapusan tertunda, dan memantau garansi.
- Bukti: angka KPI apa adanya dari `DashboardController` (total aset, integritas, mutasi/penghapusan pending, garansi ≤30 hari), donut status ACT/LOAN/RPR/MUT/DSP, peringkat klasifikasi, feed aktivitas, antrean persetujuan dengan Setujui/Tolak.
- Batasan: semua binding Inertia + route Wayfinder + `useCan` + tenant switcher + dark mode + print scope wajib hidup; tanpa data karangan; empty state jujur.

## Direction contract

**THESIS.** Satu layar operasional yang menjawab "apakah aset saya sehat, dan apa yang menunggu saya?" — menolak masthead hero-metric besar yang memamerkan satu angka dan mendorong kerja nyata ke bawah lipatan. Angka hidup di kartu KPI, keputusan hidup di antrean.

**OWN-WORLD.** Near-black `#292929` sebagai brand, satu aksen oranye `#FF7A45` hanya untuk CTA halaman, di atas kertas gray-50 `#F9FAFB` dengan kartu putih 1px `#E5E7EB` dan radius 12px. Inter Variable untuk UI, Noto Sans Mono + `tabular-nums` untuk kode dan uang. Tanpa kaca, glow, atau gradien dekoratif; bayangan hanya menandai elevasi nyata.

**STORY.** Pengunjung memahami kondisi aset dalam sekali pandai (KPI + donut), melihat di mana aset terkonsentrasi (peringkat klasifikasi), lalu bertindak pada antrean persetujuan yang menunggu — tanpa berpindah halaman untuk menyetujui.

**FIRST VIEWPORT.** Header 30px/700 "Dashboard" + deskripsi muted di kiri, CTA oranye "Kelola Aset" + outline "Mutasi" di kanan. Di bawahnya strip lima kartu KPI (Total Aset, Integritas + progress, Mutasi pending, Penghapusan pending, Garansi ≤30 hari). Desktop: chart donut 2/5 + peringkat 3/5 tepat di bawah KPI. Mobile: carousel KPI scroll-snap, lalu antrean persetujuan sebelum chart.

**FORM.** Dashboard operasional berlapis kartu (bukan kanvas), posisi kedua pada daftar bentuk terurut; seed key `stitch-enterprise-ops-dashboard`.

**FINISH.** Unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Arah terpilih

- Stitch Enterprise Ops (DESIGN.md v3.0): near-black + oranye pada neutral gray, status-first color lock, permukaan opak 1px border.
- Momen khas: lima kartu KPI dengan angka 30px `tabular-nums` dan tile ikon netral; donut status yang selalu membawa label + jumlah + persen; antrean persetujuan beraksi langsung (Wayfinder + `useCan`) dengan alasan saat dinonaktifkan.
- Material: token semantik shadcn (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `bg-accent-brand`); status memakai resep LOCKED; mono untuk kode/nilai.

## Belum diputuskan

- `asset_by_type` / `asset_by_location` tetap tidak dirender sebagai ValueLedger (keputusan v2.1); kontrak data dipertahankan meski dua variabel tidak dipakai.
