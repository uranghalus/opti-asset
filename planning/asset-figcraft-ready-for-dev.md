# Data Aset & Detail Aset — Implementasi dari FigCraft (Ready for Dev)

Sumber file: `opti-asset.figcraft`, tool: figcraft MCP. Semua angka di bawah diverifikasi lewat `figcraft.get_node` (bukan asumsi). Frame yang disamakan di iterasi ini:

| Frame ID | Nama | Ukuran | Halaman |
|---|---|---|---|
| `573` | Opti-Asset — Asset Data Grid & Advanced Filter Desktop | 1440×1786 | Data Aset (desktop) |
| `1556` | Opti-Asset — Data Aset Mobile (390px) | 390×1754 | Data Aset (mobile) |
| `1955` | Opti-Asset — Detail Aset & Riwayat Siklus Desktop (1280px) | 1280×1462 | Detail Aset (desktop) |
| `2457` | Opti-Asset — Detail Aset Mobile (390px) | 390×1958 | Detail Aset (mobile) |

Catatan status ready-for-dev di file belum diperbarui untuk 4 frame ini; keputusan user (sesi ini): samakan tampilannya **persis** dengan frame.

---

## 0. Aturan data (wajib)

- Semua angka di frame adalah contoh isi (1.284 unit, 512/418/214/140, 65,6%). **Tidak boleh dirender sebagai angka statis.**
- Setiap kartu KPI, chip preset, hitungan grup, label "N Unit (x %)", teks "Menampilkan A–B dari N Unit", dan pilihan select dihitung dari database.
- Perbandingan persentase memakai pembulatan 1 desimal (locale `id-ID`, koma desimal) dan total 0 → 0% (tanpa divide-by-zero).
- Data yang tidak ada di DB (mis. klaster/kategori kosong) dirender sebagai empty state jujur, bukan dummy.
- Tidak menambah tautan/aksi yang menautkan route yang tidak ada.

---

## 1. Data Aset Desktop — frame `573` (1440px)

### 1.1 Shell (sudah dikerjakan iterasi sebelumnya, acuan saja)
- Sidebar 260px (`574`), header sticky 72px (`687`) dengan judul H1 22px + subtitle, lalu baris kontrol: search 300px, CTA, pill Dokumentasi, tema, user badge.

### 1.2 Main canvas (`743`)
- Padding 24px, gap 20px antar-section, background putih.
- Section 1 `744` "Ringkasan Populasi Data Aset" — h 114, 4 kartu KPI.
- Section 2 `789` "Filter Lanjutan Data Aset" — h 329.
- Section 3 `939` "Inventaris Data Aset Terkelompok" — h 1168.

### 1.3 Ringkasan populasi (`744`) — 4 kartu, grid 4 kolom (271px), h 114, radius 10, padding 20, gap 8
Tiap kartu: baris 1 = label 13/600 Inter + tombol info 15px; baris 2 = nilai 36/700 Plus Jakarta Sans + unit 13/400.

| # | Label | Fill | Border | Warna teks | Isi nilai |
|---|---|---|---|---|---|
| 1 | Total Unit Terdaftar | `#E6F7F5` | `#0D9488` | `#0F6B62` | `<total>` + "Unit" |
| 2 | Aktiva Tetap (Tipe Aset) | `#EEF2FF` | `#4F46E5` | `#3730A3` | `<fixed>` + "Unit (xx,x%)" |
| 3 | Peralatan Operasional | `#EBF5FF` | `#0284C7` | `#035388` | `<equipment>` + "Unit (xx,x%)" |
| 4 | Unit Tersaring | `#F3EEFF` | `#7C3AED` | `#5B21B6` | `<hasil filter>` + "ditampilkan" |

- Kartu 1 & 2 & 3 & 4 identik secara struktur (ikon info bulat, tooltip shadcn).
- Label kartu 2memakai teks "Aktiva Tetap (Tipe Aset)" dan tooltip menjelaskan tipe aset.
- Kartu 4 = jumlah aset yang lolos filter aktif (sama dengan `assets.total` saat filter diterapkan).

### 1.4 Filter lanjutan (`789`)
**Baris judul panel (`790`, h 80):** ikon 18px indigo + judul "Filter Lanjutan & Pencarian Terstruktur" (15/600) + badge "Semua Kriteria" (`#EEF2FF`, radius 6, teks `#3730A3` 12/500) + tombol info 17px.
**Baris aksi (`806`, h 36, 4 tombol gap 8):**
1. Reset Filter — putih, radius 8, border `#D8D4D0`, teks `#25221E` 13/600, ikon 16.
2. Cetak Label Massal — `#EBF5FF`, border `#0284C7`, teks `#035388` (route `assets/labels-batch` — sudah ada).
3. Impor Spreadsheet — `#E6F7F5`, border `#0D9488`, teks `#0F6B62` (dialog impor — sudah ada).
4. Ekspor XLSX / PDF — `#F3EEFF`, border `#7C3AED`, teks `#7C3AED` (**fitur baru: ekspor inventaris berfilter**).

**Grid 8 kontrol (`827`, 4 kolom × 2 baris, w 263.5, h 64, gap 12):** setiap kontrol = label 13/600 `#25221E` + tombol info 14px (`#6B6762`) + field.
1. Kata Kunci / Nomor Seri — input 44px, radius 13, putih, border `#D8D4D0`, placeholder "Contoh: AST-2026, Genset, SN-…".
2. Tipe Aset — select (Semua Tipe Aset / Aktiva Tetap / Peralatan Operasional) → `asset_type`.
3. Klasifikasi (Group) — select → node level group dari tree klasifikasi.
4. Klaster / Sub-Klaster — select → kategori/item (tree level category/item).
5. Status Siklus Hidup — select → `status`.
6. Kondisi Fisik — select → `condition`.
7. Lokasi / Gedung — select → `location`.
8. Penganggung Jawab (PIC) — select → `department`/PIC.
- Semua select bergaya sama: radius 13, putih, border `#D8D4D0`, tinggi 44px, chevron `#6B7280`.

**Preset cepat (`925`, h 35):** label "Preset Cepat:" 12/500 `#6B6762` + chip pill radius penuh h 26 padding 4/12, teks 12/500:
| Chip | Fill | Border | Teks | Aksi |
|---|---|---|---|---|
| Semua Unit (N) | `#4F46E5` | — | putih | reset semua filter |
| Rusak Berat / Perbaikan (N) | `#FDF0EE` | `#DE483A` | `#B93226` | condition `rusak_berat` |
| Sedang Dipinjam (N) | `#FEF6E6` | `#8A5300` | `#8A5300` | status `dipinjam` |
| Aktiva Tetap (N) | `#E6F7F5` | `#0D9488` | `#0F6B62` | asset_type `fixed_asset` |
- Chip aktif = kondisi filter sekarang; angka = hitungan DB.
- Kanan preset: teks "Menampilkan 8 dari 1.284 Unit" 12/500 `#6B6762` → "Menampilkan A–B dari N Unit".

### 1.5 Inventaris terkelompok (`939`)
**Baris tab & aksi (`940`, h 61, padding 12/20):**
- Tablist mode tampilan (`942`) — container putih radius 8 border `#D8D4D0`; tab aktif `#4F46E5` radius 6 teks putih 13/600 ("Tampilan Bento Grid"), tab non-aktif teks `#6B6762` ("Tampilan Tabel"). Ikon 16 + tombol info.
- Bulk actions (`958`, 3 tombol putih radius 8 border `#D8D4D0` h 26, teks 12/600):
  1. Cetak Label Terpilih — teks `#3730A3`, ikon indigo (**baru: cetak label untuk id terpilih**).
  2. Ajukan Mutasi — teks `#035388`, ikon sky (**baru: alur mutasi dari seleksi**).
  3. Tandai Opname — teks `#2E6F40`, ikon green (**baru: modul stock opname**).

**Baris explorer (`974`, h 77, padding 8/20):** kiri ikon 17 indigo + "Semua Klasifikasi" (label grup terpilih) ; kanan tombol "Buka Semua Folder" (putih radius 6, ikon 15 `#6B6762`, teks 12/500 `#6B6762`) + tombol info penjelajah.

**Split workspace (`989`, h 971):**
- Kiri `990` "Penjelajah Klasifikasi Aset", w 282.5:
  - Header panel: label "HIERARKI KLASIFIKASI" 11/600 `#3730A3` + teks "4 Group" 12/500 `#6B6762` (jumlah grup = nilai DB).
  - Tombol root "Semua Klasifikasi" (`#EEF2FF` radius 8 h 32, ikon 17 indigo, teks 12/600 `#3730A3`) + badge putih radius 6 berisi total "1.284".
  - Grup (`Group 1: Elektronik & IT`, h 80): baris chevron toggle 15px `#6B6762` + baris grup (ikon folder 16 indigo, nama 12/500 `#25221E`, jumlah 12/500 `#3730A3`/`#0F6B62`), anak subtree indent dengan baris per kategori (teks 12/500, jumlah berwarna aksen grup).
  - Grup lain: Mesin & Utilitas Gedung (`214`, teal `#0F6B62`), Kendaraan Operasional, Furnitur & Perlengkapan Kantor — pola sama; warna aksen mengikuti grup dashboard (indigo/teal/sky/violet).
- Kanan `1085` "BENTO GRID VIEW GROUPED BY CLASSIFICATION", w 847.5:
  - **Per grup**: header grup (`1087`, h 61): tile ikon 28×28 (`#EEF2FF`, ikon 17 indigo) + judul grup 16/600 Plus Jakarta Sans `#25221E` + badge count `#EEF2FF` radius 6 "512 Unit (39,9%)" 12/500 `#3730A3`; kanan meta "Klaster: Infrastruktur Jaringan & Komputasi" 12/500 `#6B6762`; garis bawah 1px `#E8E5E2`.
  - **Kartu aset (bento)**: grid 2 kolom, w 395.75, radius 10, fill `#F9F7F6`, border 1px `#D8D4D0`, padding 16, gap 12:
    - Baris 1: checkbox 18px (checked: fill `#4F46E5`, ikon centong putih) + ikon tipe 16 indigo + kode aset 13/600 `#3730A3` (spacer) + badge tipe aset (radius 6, 12/500: Aktiva Tetap `#EEF2FF`/`#3730A3`, Peralatan `#EBF5FF`/`#035388`).
    - Baris 2: nama aset 13/600 `#25221E`.
    - Baris 3: spesifikasi "Merk/Model · SN: xxxx" 12/500 `#6B6762`.
    - Garis 1px `#E8E5E2`, lalu blok lokasi/PIC: lokasi 13/400 `#25221E` + PIC 12/500 `#6B6762` (spacer).
    - Baris badge status: 2 badge radius 6 h 24 padding 4/8, teks 12/500 — status siklus (Aktif (ACT) `#EDF6EE`/`#2E6F40`, Dipinjam (LOAN) `#EBF5FF`/`#035388`, Dimutasi (MUT) `#EBF5FF`/`#035388`, Dalam Perbaikan (RPR) `#FDF0EE`/`#B93226`, Rusak Berat `#FDF0EE`/`#B93226`, Dihapus (DSP) `#F2EFED`/`#6B6762`) + badge kondisi (Baik `#EDF6EE`/`#2E6F40`, Rusak Ringan `#FEF6E6`/`#8A5300`, Rusak Berat `#FDF0EE`/`#B93226`) + tombol "Detail" `#EEF2FF` radius 6 teks `#3730A3`.
  - Grup dengan 1 kartu memakai kartu **lebar penuh** (w 807.5, h 84, padding 16): checkbox + kode (12/600) + nama (13/600) + meta merek/lokasi/PIC 12/500 `#6B6762` + badge status + Detail.
  - Mode tabel ("Tampilan Tabel") memakai struktur tabel: header 11/600 `#6B6762` di baris `#F9F7F6`, sel padding 16, baris putih, border `#E8E5E2`.
**Footer paginasi (`1324`, h 57, padding 12/20):** kiri "Menampilkan 1–8 dari 1.284 Unit" 13/400 `#6B6762` + select jumlah baris per halaman (radius 6, putih, border `#D8D4D0`); kanan navigasi halaman: "Sebelumnya" (putih radius 6 border `#D8D4D0` teks 12/500 `#6B6762`) + angka halaman (aktif `#4F46E5` teks putih) + elipsis + "Berikutnya".

---

## 2. Data Aset Mobile — frame `1556` (390px)

Header sticky 60px (shell, sudah ada) + konten padding 16, gap 16, bottom padding 88; bottom nav 68px.

1. **Page Title + CTA** (`1583`, h 46): "Data Aset & Klasifikasi" 22/600 + "Direktori fisik lintas cabang" 13/400 `#6B6762`; kanan tombol "+ Tambah" (indigo, h 34, radius 8).
2. **Ringkasan Unit Aset** (`1594`, gap 8, grid 2 kolom): 4 kartu (175×86/78): Total Populasi (teal), Aktiva Tetap (indigo), Peralatan (sky), Tampil Kini (violet) — nilai 26/700 + satuan 13/400, label 13/600 + info 15px, radius 10, padding 20/16.
3. **Pencarian dan Filter Aset** (`1632`, padding 12, gap 8): input search 44px radius 13 + kanan tombol "Filter" (putih, border `#D8D4D0`, ikon) membuka sheet filter; bawahnya chip preset "Semua", "Perlu Perbaikan", "Dipinjam", "Aktiva Tetap".
4. **Klasifikasi Explorer** (`1654`, padding 12): label "Klasifikasi Explorer" 13/600 + info; chip horizontal (scroll-x) "Semua (1.284)", "Elektronik & IT (512)", "Mesin & Utilitas (214)", "Kendaraan…", "Furnitur…" + kanan "Root › Semua".
5. **View mode tabs** (`1702`, h 42): tablist "Bento Grid" (aktif indigo) & "Tabel Ringkas".
6. **TAB PANEL 1** (`1714`): section per grup:
   - Header grup: ikon 28 + nama grup 16/600 + badge count "3 Unit" + meta klaster 12/500 `#6B6762`.
   - Kartu aset (list vertikal, h ~104): checkbox + kode 12/600 `#3730A3` + badge tipe; nama 13/600; lokasi + PIC; badge status/kondisi; thumbnail QR 40×40 di kanan; tombol "Detail".

---

## 3. Detail Aset Desktop — frame `1955` (1280px)

Header sticky 72px (shell) + main padding 24, gap 24.

1. **Identitas Unit Aset** (`2100`, 972×180, radius 10, fill `#F9F7F6`, border `#D8D4D0`, padding 24):
   - Tile ikon 56×56 `#EBF5FF` border `#0284C7` radius 10, ikon 28 `#0284C7`.
   - Baris badge (h 24, radius 6, 12/500): kode aset `#EEF2FF`/`#3730A3`; status (Dipinjam `#FEF6E6`/`#8A5300`); "Kondisi: Baik" `#E6F7F5`/`#0F6B62`; "Opname Terverifikasi" `#EDF6EE`/`#2E6F40`.
   - Judul H2 22/600 Plus Jakarta Sans `#25221E` (nama aset).
   - Subjudul 13/400 `#6B6762`: "Elektronik & IT › Laptop & Workstation".
   - Baris aksi lifecycle (h 36, gap 8): 4 tombol radius 8 — Ajukan Mutasi (`#EBF5FF`/border `#0284C7`, teks `#035388`), Pinjam/Kembalikan (`#FEF6E6`/`#8A5300`), Ajukan Penghapusan (`#FDF0EE`/`#DE483A`, teks `#B93226`), aksi utama indigo (`#4F46E5`, teks putih).
2. **Workspace 2 kolom** (`2140`, gap 24): kiri 308px, kanan 640px.
   - **Kiri** `2141`: (a) Section "Pratinjau Label QR dan Barcode" (398px, padding 24, gap 16): judul 16/600 + info; preview stiker putih (radius 8, border) berisi QR/barcode + kode; selector ukuran label. (b) Section "Spesifikasi dan Kepemilikan Unit" — daftar definisi (label 12/600 `#6B6762`, nilai 13/400 `#25221E`).
   - **Kanan** `2289`: (a) Strip 4 kartu siklus hidup (148×82, radius 10, padding 16, gap 4): Total Mutasi, Dipinjam Aktif, Dalam Perbaikan, Servis Terakhir — label 12/500 aksen, nilai 22/600 Plus Jakarta Sans + unit 11/600 aksen. (b) Section "Log Mutasi dan Peminjaman" (padding 24): header (tile ikon 32 `#EBF5FF` + judul 16/600) + filter pills (`#F2EFED` radius 8) + tabel (header `#F9F7F6` 11/600 `#6B6762`, sel padding 16, baris putih, border `#E8E5E2`). (c) Section "Riwayat Servis dan Pemeliharaan" — header (tile ikon 32 `#FDF0EE` + judul) + chip radius penuh `#E6F7F5`; item servis (kartu putih radius 8 border `#E8E5E2`, padding 16, gap 12).

---

## 4. Detail Aset Mobile — frame `2457` (390px)

Header sticky 60px, konten padding 16, gap 16, bottom padding 88; bottom nav 68px.
1. Breadcrumb & back bar (h 22): link kembali "‹ Data Aset" + badge status.
2. Identitas Unit Aset (h 221, padding 16): tile ikon 56/28, badge, judul 22/600, subjudul, grid 2×2 aksi lifecycle.
3. Ringkasan Siklus Hidup: 4 kartu 175×78 (2 kolom).
4. Pratinjau Label QR dan Barcode: preview stiker + ukuran label.
5. Spesifikasi dan Lokasi Unit: daftar definisi.
6. Log Mutasi dan Peminjaman: header + filter pills + daftar log.
7. Riwayat Servis dan Pemeliharaan: daftar item servis.

---

## 5. Fitur baru yang harus dibangun (sesuai keputusan user)

| Fitur | Tempat | Backend/Frontend |
|---|---|---|
| Ekspor XLSX / PDF inventaris terfilter | Tombol di baris aksi filter (desktop) + sheet filter (mobile) | Endpoint ekspor (XLSX via `maatwebsite/excel` bila tersedia, jika tidak CSV/HTML-print fallback) + tombol mengunduh |
| Cetak Label Terpilih | Bulk actions baris tab (desktop) | Bunyi dari route label existing dengan daftar id terpilih (query `ids[]`) |
| Ajukan Mutasi (dari seleksi & dari detail) | Bulk actions + tombol detail | Dialog/halaman form mutasi memakai route `asset-transfers` existing |
| Tandai Opname | Bulk actions | Modul stock opname baru (tabel `stock_opnames` + `stock_opname_items`) — sesi opname + penandaan unit terpilih sebagai terverifikasi |
| Klaster/Sub-Klaster sebagai filter nyata | Grid filter | Taksonomi existing: kategori + item sebagai klaster/sub-klaster |

---

## 6. Verifikasi

- ESLint 0, Prettier rapi, `npm run build` exit 0, `tsc --noEmit` tanpa error baru.
- Bandingkan visual di 1440 (desktop) & 390 (mobile) light + dark: struktur, tipografi, warna, dan spacing mengikuti frame.
- Semua angka berasal dari DB (uji: filter mengubah semua hitungan; tenant tanpa aset → empty state jujur).