---
version: 1
slug: "resources-js-pages-asset-classification-tsx"
primary_target: "resources/js/pages/asset-classification.tsx"
related_targets: ["resources/js/components/classification/classification-form.tsx","resources/js/components/classification/mobile-context-picker.tsx"]
---

---
version: 1
slug: "resources-js-pages-asset-classification-tsx"
primary_target: "resources/js/pages/asset-classification.tsx"
related_targets:
  - "resources/js/components/classification/classification-form.tsx"
  - "resources/js/components/classification/mobile-context-picker.tsx"
  - "resources/js/components/classification/classification-import-dialog.tsx"
  - "resources/js/components/classification/classification-delete-dialogs.tsx"
---

# Surface brief — Klasifikasi Aset (`resources/js/pages/asset-classification.tsx`)

- Scope: halaman Klasifikasi Aset 4 tingkat (Group → Category → Cluster → Sub-cluster), form tambah/edit, dialog impor spreadsheet, dialog hapus tunggal/massal, dan context picker mobile.
- Mode pengunjung: Operate — pengelola aset menyusun, mencari, mengurutkan, mengimpor, dan memelihara taksonomi klasifikasi aset dengan cepat dan akurat.

## Tugas & isi

- Audiens: Admin Aset / Staff Asset, Super User, End User, dan Manajemen dalam antarmuka Bahasa Indonesia (SSO, multi-tenant).
- Pekerjaan (PRD FR-02, FR-11.3, FR-12, FR-13.1, NFR-05):
  - CRUD penuh untuk 4 tingkat (Group, Category, Cluster, Sub-cluster) lengkap dengan kode, prefix kode aset, deskripsi, status aktif/nonaktif, dan tipe klasifikasi yang sudah ditetapkan backend.
  - Pencarian cepat berdasarkan kode/nama, filter fokus tingkat, dan filter status (Semua/Aktif/Nonaktif).
  - Fitur controller yang diaktifkan ke UI: Impor Klasifikasi (CSV/XLSX dengan pratinjau parser `rowsFromSheet` / unggah berkas), Mode Pilih Massal & Hapus Massal (`bulk-destroy`), Pengurutan posisi atas/bawah dalam induk yang sama (`reorder`), serta tautan langsung terfilter ke halaman Data Aset (`assets.index` dengan `level` & `node`).
  - Catatan domain jujur: penjelasan FR-02.5 (setiap aset terhubung ke satu klasifikasi aktif), Audit Trail (FR-12), dan pemisahan Tipe Aset kapitalisasi (`Aktiva Tetap` / `Peralatan` per FR-13.1) dari klasifikasi fisik.

## Direction contract

- THESIS: Konsol taksonomi FigCraft 4-kolom bertahap (Miller Columns) yang mengganti warna oranye/near-black Stitch v3 dengan hierarki kanvas-panel hangat `fc-*`, KPI bertinta semantik, dan aksi operasional (impor, urutan, pilih massal, lompat ke Data Aset) dalam 1–2 klik tanpa mengaburkan jalur Group → Category → Cluster → Sub-cluster.
- OWN-WORLD: FigCraft v4.x (`--fc-canvas`, `--fc-panel`, `--fc-track`, `--fc-border`, `--fc-primary` indigo `#4F46E5`, tint `fc-teal`/`fc-sky`/`fc-violet`/`fc-green`/`fc-amber`/`fc-red`), tipografi `Plus Jakarta Sans` untuk judul halaman & angka KPI (`tabular-nums`), `Inter Variable` untuk label & isi, `Noto Sans Mono` untuk kode klasifikasi & prefix kode aset.
- STORY: Pengelola melihat cakupan klasifikasi (total klasifikasi, aset terklasifikasi %, aset belum terklasifikasi, group aktif) di baris pertama, menyaring atau mengimpor struktur dari spreadsheet, lalu menelusuri & mengedit 4 tingkat secara horizontal di desktop atau drill-down di mobile.
- FIRST VIEWPORT: Header halaman `Plus Jakarta Sans` 22px + CTA kanan (`Impor Klasifikasi`, `Kelola Data Aset`, `Tambah Klasifikasi` indigo `bg-fc-primary`), diikuti strip 4 kartu KPI bertinta (`fc-teal`, `fc-green`, `fc-amber`, `fc-indigo`), bilah kontrol cari/fokus-tingkat/status/mode-pilih, lalu eksplorer 4 kolom `fc-panel` / `fc-canvas`.
- FORM: Miller Columns 4 tingkat bertahap (konfirmasi pengguna) dalam sistem visual FigCraft v4.x; tanpa seed roll eksternal karena berada di dunia mapan `DESIGN.md`.
- FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
