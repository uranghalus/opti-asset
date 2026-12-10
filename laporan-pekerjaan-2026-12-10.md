# Laporan Pekerjaan — 10 Desember 2026

**Project:** opti-asset
**Branch:** `development`
**Commit terkait:** `c84f781` — *Redesign Detail Aset, header pencarian global, dan Scan Barcode sesuai FigCraft* (sudah di-push ke `origin/development`)

## Ringkasan

Hari ini fokus pada tiga halaman sesuai frame FigCraft `opti-asset.figcraft`: Detail Aset (desktop `1955` + mobile `2457`), header aplikasi + pencarian global, dan Scan Barcode (desktop `2807` + mobile `3152`). Semua tampilan disamakan dengan frame, tetapi seluruh angka dan aksi tetap berasal dari data asli aplikasi — tidak ada data dummy.

## 1. Redesign Detail Aset

File: `resources/js/pages/assets/Show.tsx`, `app/Http/Controllers/AssetController.php`

- Header identitas sebagai panel FigCraft: tile foto/ikon, badge kode aset, status, kondisi, dan badge opname; judul Jakarta Sans dengan subjudul klasifikasi › nomor seri › tipe.
- Aksi lifecycle sesuai frame: **Catat Mutasi** (membuka form mutasi dengan aset terpreselect), **Cetak Label QR**, Edit, Hapus.
- Workspace dua kolom sesuai frame:
  - Kiri: **Pratinjau Label QR** dengan stiker putih dan selector ukuran 50×30 / 70×40 mm, serta **Spesifikasi & Lokasi Unit** (lokasi terkini, PIC, tipe pencatatan, tanggal perolehan, garansi pabrikan, opname terakhir).
  - Kanan: strip KPI siklus hidup (Total Mutasi, Peminjaman, Riwayat Servis, Servis Terakhir), **Log Mutasi & Peminjaman** (tabel desktop, kartu mobile, filter Semua/Peminjaman/Mutasi Lokasi), dan **Riwayat Servis & Pemeliharaan**.
- Seluruh seksi lama tetap dipertahankan dan dirapikan ke token FigCraft (`fc-*`): foto, informasi produk, pembelian & penempatan, tipe aset/akuntansi + nilai buku, garansi, status & kondisi, dokumen, PIC, catatan, dan riwayat siklus hidup.
- Backend `AssetController@show` kini mengirim `transfers` milik aset untuk Log Mutasi. Controller mutasi/penghapusan mendukung `?asset_id=` sebagai aset terpilih awal.
- Catatan: proyek belum memiliki generator QR, sehingga kode yang dapat dipindai pada pratinjau label tetap **barcode Code‑128** yang sudah ada; tata letak stiker mengikuti frame.

## 2. Header satu baris + pencarian global

File: `resources/js/components/app-sidebar-header.tsx`, `resources/js/components/global-search.tsx` (baru), `app/Http/Controllers/AssetController.php`, `routes/web.php`, `tests/Feature/GlobalSearchTest.php`

- Header dikembalikan menjadi satu baris `72px` yang rapi: toggle sidebar menempel ke judul satu baris, kontrol rata kanan (search, CTA Scan, tema, notifikasi, profil). Versi dua baris sebelumnya yang tampak berantakan sudah dibuang.
- Search diganti **palette pencarian global** (`Ctrl/Cmd+K`):
  - Trigger berbentuk input 36px radius 13 di `lg` ke atas, tombol ikon di bawahnya.
  - Mencari **halaman** dari navigasi sidebar yang diizinkan, **aksi cepat** Tambah Aset, **aset** dari server (klik langsung ke Detail Aset), serta **Lokasi, Departemen, Pegawai, Item** (klik membuka halaman index dengan `?search=` yang sudah diterapkan).
  - Navigasi keyboard ↑↓/Enter/Esc dan indikator loading.
- Endpoint baru `GET /{tenant}/assets/global-search?q=…` (`tenant.assets.global-search`): minimal 2 karakter; aset difilter department sama seperti scan lookup; master data hanya disertakan bila user memiliki izin view-nya.
- Komponen search lama (`search-bar.tsx`, `search-dialog.tsx`, `search-modal.tsx`) dihapus dan digantikan `global-search.tsx`.

## 3. Tombol collapse sidebar

File: `resources/js/components/app-sidebar.tsx`

- Tombol collapse `PanelLeft` di brand sidebar dihapus karena hilang saat mode ikon.
- Sidebar tetap dapat dibuka/ditutup dari **tombol toggle di header** (di luar sidebar sehingga tidak pernah tersembunyi), klik rail tepi sidebar, atau shortcut `Ctrl/Cmd+B`.

## 4. Redesign halaman Scan Barcode

File: `resources/js/pages/assets/Scan.tsx`

- Mengikuti frame `2807`/`3152`: judul **Stasiun Pemindaian Barcode & QR**, chip jumlah terpindai, dan strip KPI sesi (Dipindai Sesi Ini, Cocok & Terverifikasi, Butuh Tindak Lanjut, Lokasi Aktif Sesi) yang dihitung dari sesi pemindaian nyata.
- **Jendela Pemindai Optik**: viewport kamera dengan braket sudut indigo, garis scan merah, kartu tag fisik saat siaga, chip status *Fokus Otomatis/Siaga*, serta kontrol nyata **Mulai Kamera/Berhenti** dan **Ketik Kode**.
- **Input Scanner USB / Kode Manual** berbentuk pill dengan tombol **Cek Kode**, ditambah dukungan scanner USB wedge (ketukan cepat diakhiri Enter otomatis diperiksa).
- **Unit Teridentifikasi** tampil inline (menggantikan dialog lama): kode · tipe, badge status/kondisi, klasifikasi, lokasi tercatat, PIC, nomor seri, chips **Perbarui Kondisi** yang berfungsi nyata via `PATCH assets.update` (hanya bila berizin `asset.edit`), serta tombol **Verifikasi & Lanjut**, **Catat Mutasi** (aset terpreselect), dan **Detail Unit**.
- **Riwayat Scan Sesi Ini**: daftar pemindaian sesi dengan waktu, lokasi, dan pill kondisi/terverifikasi; klik item memuatnya kembali ke panel identifikasi.
- Tab *Opname/Batch* dan tombol *Simulasi Scan* dari frame tidak dibuat karena belum ada mode backend-nya — tidak ada kontrol mati.

## 5. Verifikasi

- `php -l` controller yang diubah: bersih; Pint dijalankan dan lolos.
- ESLint file yang diubah: bersih; Prettier diterapkan.
- `npm.cmd run build`: sukses.
- Test baru `tests/Feature/GlobalSearchTest.php`: **3 passed** (hasil aset + master data, forbidden tanpa `asset.view`, query pendek menghasilkan kosong).
- Test terkait detail aset sebelumnya: 41 passed, 2 error lama di `AssetControllerGateTest` upload karena ekstensi GD/`imagejpeg` tidak tersedia di environment — tidak terkait perubahan hari ini.
- Typecheck menunjukkan tidak ada error baru pada file yang diubah; repo masih memiliki error lama di file lain (route helper Wayfinder pada beberapa modul).
- `graphify update .` belum bisa dijalankan karena CLI `graphify` tidak terpasang di PATH mesin ini.

## 6. Catatan tindak lanjut

- Judul header kini mengikuti frame; halaman yang masih merender H1 sendiri di konten (mis. Dashboard) akan menampilkan judul ganda — perlu sesi lanjutan untuk menghapus H1 tingkat halaman secara bertahap.
- Generator QR asli belum ada; pratinjau label masih memakai barcode Code‑128.
- Perubahan di working tree yang **tidak** termasuk commit hari ini (dan dibiarkan apa adanya): penghapusan folder `skills/` dan `.agents/skills/`, modifikasi `opencode.json`, serta file `opti-asset.figcraft` yang belum ter-track.

## Daftar file dalam commit `c84f781`

- Backend: `app/Http/Controllers/AssetController.php`, `AssetTransferController.php`, `AssetDisposalController.php`, `routes/web.php`
- Detail & Scan: `resources/js/pages/assets/Show.tsx`, `Scan.tsx`, `asset-transfers/Create.tsx`, `asset-disposals/Create.tsx`
- Header & search: `resources/js/components/app-sidebar-header.tsx`, `app-sidebar.tsx`, `global-search.tsx` (baru); dihapus: `search-bar.tsx`, `search-dialog.tsx`, `search-modal.tsx`
- Test: `tests/Feature/GlobalSearchTest.php` (baru)
