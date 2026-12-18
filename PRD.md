# Product Requirement Document (PRD)

## Sistem Manajemen Aset (Asset Management System)

**Versi:** 1.4
**Tanggal:** 16 November 2026
**Status:** Living Document — Draft untuk Review
**Pemilik Dokumen:** Product Owner / Tim Pengembangan Internal
**Klasifikasi:** Internal

---

## Riwayat Perubahan

| Versi | Tanggal     | Diubah oleh | Deskripsi Perubahan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----- | ----------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.0   | 23 Jul 2026 | Tim Produk  | Draft awal PRD disusun dari problem statement, goals, user story, dan requirement awal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.1   | 25 Agu 2026 | Tim Dev     | Update tracking §12: FR-04/07/12 ditandai Selesai (filter kategori cascade, Disposal UI+enum+toast Indonesia, Audit Trail `ActivityLog`+observer+UI). Tambah fitur bulk delete aset, import spreadsheet format kantor, remember-last-list, toast glass premium.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1.2   | 1 Sep 2026  | Tim Produk  | Tambah requirement Tipe Aset: aset dipilah menjadi **Aktiva Tetap** dan **Peralatan** (field terpisah, independen dari struktur klasifikasi Group/Category/Cluster/Sub-cluster). Penentuan tipe otomatis berdasarkan ambang batas (threshold) nilai perolehan yang dapat dikonfigurasi. Tambah field akuntansi khusus Aktiva Tetap (nilai perolehan, masa manfaat, metode & akumulasi penyusutan, nilai buku), override manual tipe aset, riwayat nilai buku per periode, dan mekanisme migrasi/backfill data aset lama. Lihat FR-13.                                                                                                                                                |
| 1.3   | 9 Sep 2026  | Tim Dev     | Update tracking §12 hasil review implementasi: FR-13 dari ❌ menjadi 🟡 (migrasi, model, observer, service, UI form/detail, filter, halaman pengaturan ambang batas + hitung ulang/backfill sudah ada; sisa: breakdown dashboard per tipe). Ekspor PDF/Excel (FR-10.6) dari ❌ menjadi ✅ (laporan mutasi & disposal, XLSX + PDF). Prioritas selanjutnya disegarkan.                                                                                                                                                                                                                                                                                                                 |
| 1.4   | 16 Nov 2026 | Tim Produk  | Penyelarasan dengan Proposal Pembuatan Aplikasi Manajemen Aset: tambah FR-14 (Stock Opname / Audit Aset), FR-15 (Kondisi Fisik), FR-16 (Peminjaman & Pengembalian), FR-17 (Pemeliharaan & Servis Berkala); peminjaman dan pemeliharaan dipindah dari Out of Scope ke In Scope; perluas field aset (merek/tipe, nomor seri, umur ekonomis, PIC), cetak label per aset/massal, peran pengguna (tambah Akunting dan Kepala Divisi), dan multi-organisasi (FR-11.5–11.7); latar data eksisting dikoreksi menjadi spreadsheet; pernyataan single-tenant dihapus (§9.2); tambah rencana pengembangan 14 minggu (§9.3); rapikan penomoran user story dan header versi; update tracking §12. |

---

## Daftar Isi

1. [Latar Belakang dan Problem Statement](#1-latar-belakang-dan-problem-statement)
2. [Tujuan dan Metrik Keberhasilan](#2-tujuan-dan-metrik-keberhasilan)
3. [Target Pengguna](#3-target-pengguna)
4. [Ruang Lingkup (Scope)](#4-ruang-lingkup-scope)
5. [Manajemen Status Aset](#5-manajemen-status-aset)
6. [User Stories](#6-user-stories)
7. [Functional Requirements](#7-functional-requirements)
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [Asumsi dan Batasan](#9-asumsi-dan-batasan)
10. [Risiko dan Mitigasi](#10-risiko-dan-mitigasi)
11. [Glosarium](#11-glosarium)
12. [Tracking Implementasi (TO‑DO)](#12-tracking-implementasi-to-do)
13. [Catatan Living Document](#13-catatan-living-document)

---

## 1. Latar Belakang dan Problem Statement

Saat ini, pencatatan aset organisasi masih dilakukan secara manual atau menggunakan lembar kerja terpisah (spreadsheet) dan belum terkelola secara sistematis. Tidak ada mekanisme khusus untuk melacak riwayat perubahan data, lokasi fisik, maupun kondisi aset, sehingga setiap kali dilakukan pemeriksaan fisik (stock opname), tim pengelola harus mencocokkan data pembukuan dengan fisik barang secara manual karena tidak ada identitas unik yang terstandarisasi pada setiap unit aset. Kondisi ini menyebabkan proses pengelolaan aset menjadi terganggu, tidak efisien, dan rentan terhadap ketidakakuratan data.

Diperlukan sebuah sistem digital yang mampu menyatukan pengelolaan data aset — mulai dari klasifikasi, status, kondisi, hingga riwayat perubahannya, termasuk pemeriksaan fisik (stock opname) berbasis barcode — dalam satu platform yang terintegrasi, akurat, dan mudah ditelusuri.

---

## 2. Tujuan dan Metrik Keberhasilan

### 2.1 Tujuan (Goals)

Membangun pengelolaan data aset yang terpadu, mencakup empat pilar utama:

- Pengelompokkan (klasifikasi) data aset secara terstruktur.
- Status aset yang valid dan selalu terkini.
- Riwayat (history) perubahan aset yang terdokumentasi secara lengkap dan dapat ditelusuri.
- Pemeriksaan fisik (stock opname) dan pelacakan siklus hidup aset (mutasi, peminjaman, pemeliharaan, disposal) yang cepat, akurat, dan terdokumentasi.

### 2.2 Metrik Keberhasilan

Keberhasilan pengelolaan data aset yang terpadu diukur dari persentase aset yang memenuhi ketiga aspek berikut secara bersamaan, dibandingkan dengan total aset yang dikelola:

- Aset telah terklasifikasi sesuai kategori yang benar.
- Aset memiliki status yang valid dan terkini.
- Aset memiliki riwayat perubahan yang terdokumentasi lengkap dan dapat ditelusuri.

> **Target:** minimal 95% aset memenuhi ketiga aspek di atas (terklasifikasi dengan benar, status akurat, dan histori lengkap serta dapat ditelusuri) dalam 3 bulan pertama pasca go-live.

---

## 3. Target Pengguna

| Kategori       | Peran                                  | Deskripsi                                                                                                                                      |
| -------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| End User       | Karyawan tiap department               | Pemilik/pengguna data aset di unit kerja masing-masing; melihat dan mencari informasi aset yang relevan.                                       |
| Stakeholder    | Super User (Root)                      | Memiliki akses penuh atas seluruh modul sistem, termasuk konfigurasi dan manajemen pengguna.                                                   |
| Stakeholder    | Admin Aset (Staff Asset) / GA / Gudang | Mengelola pendataan, klasifikasi dan pengkodean aset, barcode dan label, serta siklus hidup aset (mutasi, peminjaman, pemeliharaan, disposal). |
| Stakeholder    | Akunting                               | Memverifikasi data nilai perolehan, umur ekonomis, dan nilai buku Aktiva Tetap; memantau laporan nilai aset.                                   |
| Stakeholder    | Kepala Divisi                          | Memantau aset di divisinya serta menyetujui mutasi dan serah terima tanggung jawab aset pada unitnya.                                          |
| Stakeholder    | Manajemen                              | Memantau kondisi, distribusi, dan status aset organisasi untuk pengambilan keputusan, serta menyetujui disposal aset.                          |
| Stakeholder    | Auditor (Tim Audit) & Staf Lapangan    | Melakukan pemindaian barcode, pengecekan fisik (stock opname), serta meninjau riwayat mutasi/disposal untuk kepatuhan.                         |
| Tim Pengembang | AI/Dev                                 | Membangun aplikasi menggunakan pendekatan vibe coding (AI-assisted development).                                                               |

---

## 4. Ruang Lingkup (Scope)

### In Scope

- Manajemen Data Aset (CRUD Asset)
- Impor data aset dari spreadsheet untuk migrasi data eksisting
- Manajemen Tipe Aset (Aktiva Tetap & Peralatan) beserta data akuntansi terkait
- Manajemen Klasifikasi Aset (CRUD Klasifikasi Asset)
- Manajemen Data Item Aset (CRUD Item)
- Pembuatan dan pengelolaan barcode untuk aset, termasuk cetak label (per aset dan massal)
- Pemindaian (scan) aset menggunakan barcode
- Stock opname / audit aset (pencocokan fisik dengan data sistem dan laporan selisih)
- Pengelolaan kondisi fisik aset (Baik, Rusak Ringan, Rusak Berat)
- Pencarian dan filter data aset
- Mutasi aset antar lokasi, unit, atau pengguna
- Peminjaman dan pengembalian aset
- Pemeliharaan aset (perbaikan dan jadwal servis berkala)
- Pengelolaan status aset
- Asset Disposal (penghapusan/pensiun aset)
- Pencatatan riwayat (history) aset — perubahan data, mutasi, dan disposal
- Dashboard ringkasan data aset
- Laporan data aset, mutasi aset, dan disposal aset
- Manajemen pengguna dan hak akses (role-based access)
- Audit trail aktivitas pengguna
- Multi-organisasi atau multi-tenant management

### Out of Scope

- Integrasi dengan sistem ERP, HRIS, atau sistem pihak ketiga lainnya
- Integrasi dengan perangkat IoT atau RFID untuk pelacakan aset otomatis
- Manajemen pengadaan (procurement) aset
- Mobile application native (Android/iOS)
- Prediksi umur aset dan analitik berbasis AI
- Integrasi dengan sistem keuangan/akuntansi eksternal untuk depresiasi aset (perhitungan penyusutan di dalam sistem tercakup pada FR-13)
- Notifikasi otomatis melalui email, WhatsApp, atau SMS (termasuk pengingat jadwal servis; jadwal ditampilkan di dalam aplikasi)
- Digital signature untuk proses persetujuan mutasi dan disposal

---

## 5. Manajemen Status Aset

Sistem mendukung siklus status aset berikut, yang diperbarui secara otomatis maupun manual sesuai proses bisnis yang berjalan:

| Status             | Deskripsi                                                                        | Kode |
| ------------------ | -------------------------------------------------------------------------------- | ---- |
| Aktif              | Aset tersedia dan digunakan dalam operasional normal.                            | ACT  |
| Dipinjamkan        | Aset sedang dipinjam/digunakan oleh unit atau pengguna tertentu.                 | LOAN |
| Dalam Perbaikan    | Aset sedang dalam proses perbaikan/maintenance dan tidak dapat digunakan.        | RPR  |
| Dimutasi           | Aset sedang dalam proses perpindahan lokasi/unit/pengguna.                       | MUT  |
| Dihapus (Disposed) | Aset telah dihapus/dipensiunkan dan tidak dapat digunakan dalam transaksi aktif. | DSP  |

Perubahan status berjalan otomatis mengikuti proses terkait:

- Peminjaman dicatat → **LOAN**; pengembalian → **ACT** (FR-16).
- Pemeliharaan/perbaikan dimulai → **RPR**; selesai → **ACT** (FR-17).
- Mutasi diajukan/diproses → **MUT**; mutasi disetujui → **ACT** pada lokasi baru (FR-06).
- Disposal selesai → **DSP** (status akhir; FR-07).

### Kondisi Fisik Aset

Kondisi fisik dicatat terpisah dari status aset (misalnya aset berstatus Aktif dapat berkondisi Rusak Ringan) dan diperbarui oleh Staff Asset atau saat pemindaian/stock opname (FR-15).

| Kondisi      | Deskripsi                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Baik         | Aset berfungsi normal dan layak digunakan.                                                                  |
| Rusak Ringan | Aset mengalami kerusakan kecil, masih dapat digunakan atau dapat diperbaiki.                                |
| Rusak Berat  | Aset mengalami kerusakan serius dan tidak layak digunakan; perlu ditindaklanjuti (perbaikan atau disposal). |

---

## 6. User Stories

### 6.1 CRUD Asset

| Peran          | User Story                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------- |
| End User       | Aku mau melihat data aset supaya aku dapat mengetahui informasi aset yang tersedia.             |
| Pengelola Aset | Aku mau menambah, mengubah, dan menghapus data aset supaya data aset selalu akurat dan terkini. |
| Manajemen      | Aku mau melihat daftar aset supaya dapat memantau kondisi dan ketersediaan aset organisasi.     |

### 6.2 CRUD Klasifikasi Asset

| Peran          | User Story                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| Pengelola Aset | Aku mau membuat dan mengelola klasifikasi aset supaya aset dapat dikelompokkan secara terstruktur.     |
| End User       | Aku mau melihat aset berdasarkan klasifikasi supaya lebih mudah menemukan aset yang dibutuhkan.        |
| Manajemen      | Aku mau melihat distribusi aset berdasarkan klasifikasi supaya memudahkan analisis dan pelaporan aset. |

### 6.3 CRUD Item

| Peran          | User Story                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau mengelola data item aset supaya setiap aset memiliki informasi yang lengkap dan konsisten.                   |
| End User       | Aku mau melihat detail item aset supaya mengetahui spesifikasi dan informasi aset yang digunakan.                    |
| Manajemen      | Aku mau memantau data item aset supaya dapat mendukung pengambilan keputusan terkait pengadaan dan pengelolaan aset. |

### 6.4 Scan Asset Melalui Barcode

| Peran          | User Story                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| End User       | Aku mau memindai barcode aset supaya dapat memperoleh informasi aset secara cepat tanpa pencarian manual.                                       |
| Pengelola Aset | Aku mau memindai barcode aset supaya proses verifikasi dan identifikasi aset menjadi lebih efisien.                                             |
| Auditor        | Aku mau memindai barcode aset supaya dapat melakukan pengecekan fisik aset dengan lebih akurat.                                                 |
| Pengelola Aset | Aku mau mencetak label barcode untuk satu aset maupun banyak aset sekaligus supaya aset baru dan eksisting dapat segera diberi identitas resmi. |

### 6.5 Mutasi Asset

| Peran          | User Story                                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau mencatat mutasi aset supaya perpindahan aset antar lokasi atau unit dapat terlacak.                                              |
| End User       | Aku mau mengetahui lokasi terkini aset supaya dapat menemukan aset yang dibutuhkan.                                                      |
| Manajemen      | Aku mau melihat riwayat mutasi aset supaya dapat mengawasi pemanfaatan dan distribusi aset.                                              |
| Kepala Divisi  | Aku mau meninjau dan menyetujui mutasi serta serah terima aset di divisiku supaya perpindahan aset tercatat dan tanggung jawabnya jelas. |

### 6.6 Asset Disposal

| Peran          | User Story                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau mencatat proses penghapusan aset supaya aset yang sudah tidak digunakan dapat terdokumentasi dengan baik.                |
| Manajemen      | Aku mau menyetujui penghapusan aset supaya proses disposal sesuai dengan kebijakan organisasi.                                   |
| Auditor        | Aku mau melihat riwayat penghapusan aset supaya dapat memastikan proses disposal dilakukan secara transparan dan terdokumentasi. |

### 6.7 Tipe Aset (Aktiva Tetap & Peralatan)

| Peran          | User Story                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau sistem otomatis menentukan tipe aset (Aktiva Tetap atau Peralatan) berdasarkan nilai perolehan supaya klasifikasi akuntansi konsisten dan tidak perlu dicek manual satu per satu.   |
| Pengelola Aset | Aku mau mencatat data akuntansi (nilai perolehan, masa manfaat, metode penyusutan) khusus untuk aset bertipe Aktiva Tetap supaya datanya selaras dengan pencatatan akuntansi.               |
| Manajemen      | Aku mau melihat nilai buku (book value) Aktiva Tetap yang terkini supaya dapat memantau nilai aset organisasi.                                                                              |
| Auditor        | Aku mau melihat daftar aset berdasarkan tipe (Aktiva Tetap/Peralatan) supaya dapat memverifikasi kesesuaiannya dengan pencatatan akuntansi organisasi.                                      |
| Staff Asset    | Aku mau bisa mengoverride tipe aset hasil penentuan otomatis secara manual (dengan alasan tercatat) supaya kebijakan internal yang tidak selalu mengikuti threshold tetap bisa diakomodasi. |
| Auditor        | Aku mau melihat riwayat nilai buku Aktiva Tetap per periode (bukan hanya nilai terkini) supaya dapat menelusuri histori penyusutan untuk kebutuhan audit.                                   |
| Super User     | Aku mau ada mekanisme migrasi/backfill tipe aset untuk data aset yang sudah ada supaya seluruh data konsisten setelah fitur ini diimplementasikan.                                          |

### 6.8 Stock Opname / Audit Aset

| Peran         | User Story                                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auditor       | Aku mau menjalankan stock opname dengan memindai barcode aset di lokasi supaya hasil pencocokan antara data sistem dan fisik tercatat secara real-time. |
| Auditor       | Aku mau langsung mengonfirmasi kesesuaian lokasi dan memperbarui kondisi fisik saat memindai supaya tidak perlu mencatat ulang di kertas.               |
| Staf Lapangan | Aku mau memindai aset menggunakan kamera smartphone atau scanner barcode supaya pemeriksaan di lapangan berjalan cepat.                                 |
| Manajemen     | Aku mau melihat laporan selisih hasil opname (matched vs. missing) supaya dapat menindaklanjuti aset yang tidak ditemukan atau berbeda lokasi.          |

### 6.9 Peminjaman & Pengembalian

| Peran          | User Story                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau mencatat peminjaman dan pengembalian aset supaya posisi pengguna dan status aset selalu jelas.        |
| End User       | Aku mau mengetahui apakah suatu aset sedang dipinjam atau tersedia supaya dapat merencanakan penggunaan aset. |
| Kepala Divisi  | Aku mau melihat aset divisiku yang sedang dipinjamkan supaya dapat memantau penggunaannya.                    |

### 6.10 Pemeliharaan & Servis Berkala

| Peran          | User Story                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau mencatat perbaikan dan pemeliharaan aset beserta riwayatnya supaya kondisi aset dapat ditelusuri.                                 |
| Pengelola Aset | Aku mau menjadwalkan servis berkala per aset supaya aset terawat dan jadwal servis tidak terlewat.                                        |
| Manajemen      | Aku mau melihat aset yang sedang dalam perbaikan serta jadwal servis yang akan datang atau terlambat supaya dapat memantau kesiapan aset. |

### 6.11 Kondisi Fisik Aset

| Peran          | User Story                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| Pengelola Aset | Aku mau memperbarui kondisi fisik aset (Baik, Rusak Ringan, Rusak Berat) supaya data kondisi selalu terkini.         |
| Manajemen      | Aku mau melihat sebaran aset berdasarkan kondisi fisik supaya dapat memprioritaskan perbaikan atau penghapusan aset. |

### 6.12 Pengguna, Hak Akses & Multi-Organisasi

| Peran          | User Story                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| Super User     | Aku mau mengelola pengguna, peran, dan organisasi supaya akses sistem terkendali.                                   |
| Pengelola Aset | Aku mau hanya melihat dan mengelola data aset milik organisasiku supaya data antar organisasi tidak tercampur.      |
| Akunting       | Aku mau mengakses data nilai perolehan, umur ekonomis, dan laporan nilai aset tanpa mengubah data operasional aset. |

### 6.13 User Story Umum Sistem

| Peran          | User Story                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| End User       | Aku mau mencari dan melihat informasi aset supaya dapat menggunakan aset yang tepat sesuai kebutuhan.                                       |
| Pengelola Aset | Aku mau mengelola seluruh siklus hidup aset mulai dari pencatatan, mutasi, hingga disposal supaya data aset selalu akurat dan terintegrasi. |
| Manajemen      | Aku mau memantau kondisi, lokasi, dan status aset supaya dapat mengambil keputusan yang tepat terkait pengelolaan aset organisasi.          |

---

## 7. Functional Requirements

### FR-01 — Manajemen Data Aset

| No.     | Deskripsi Requirement                                                                                                                                                                                                                                                                                 |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-01.1 | Sistem harus menyediakan fitur untuk menambah data aset baru.                                                                                                                                                                                                                                         |
| FR-01.2 | Sistem harus menyediakan fitur untuk melihat daftar aset.                                                                                                                                                                                                                                             |
| FR-01.3 | Sistem harus menyediakan fitur untuk melihat detail aset.                                                                                                                                                                                                                                             |
| FR-01.4 | Sistem harus menyediakan fitur untuk mengubah data aset.                                                                                                                                                                                                                                              |
| FR-01.5 | Sistem harus menyediakan fitur untuk menghapus data aset.                                                                                                                                                                                                                                             |
| FR-01.6 | Sistem harus menyimpan informasi aset berupa kode aset, nama aset, Tipe Aset (FR-13), klasifikasi, merek/tipe, nomor seri, tanggal perolehan, harga perolehan, umur ekonomis (masa manfaat, untuk Aktiva Tetap sesuai FR-13.4), lokasi penempatan, penanggung jawab (PIC), status, dan kondisi fisik. |
| FR-01.7 | Sistem harus menghasilkan kode aset yang unik untuk setiap aset.                                                                                                                                                                                                                                      |
| FR-01.8 | Sistem harus menyediakan fitur impor data aset dari spreadsheet untuk migrasi data aset eksisting.                                                                                                                                                                                                    |

### FR-02 — Manajemen Klasifikasi Aset

| No.     | Deskripsi Requirement                                                       |
| ------- | --------------------------------------------------------------------------- |
| FR-02.1 | Sistem harus menyediakan fitur untuk menambah klasifikasi aset.             |
| FR-02.2 | Sistem harus menyediakan fitur untuk melihat daftar klasifikasi aset.       |
| FR-02.3 | Sistem harus menyediakan fitur untuk mengubah klasifikasi aset.             |
| FR-02.4 | Sistem harus menyediakan fitur untuk menghapus klasifikasi aset.            |
| FR-02.5 | Sistem harus menghubungkan setiap aset dengan satu klasifikasi yang sesuai. |

### FR-03 — Manajemen Item Aset

| No.     | Deskripsi Requirement                                                |
| ------- | -------------------------------------------------------------------- |
| FR-03.1 | Sistem harus menyediakan fitur untuk menambah data item aset.        |
| FR-03.2 | Sistem harus menyediakan fitur untuk melihat daftar item aset.       |
| FR-03.3 | Sistem harus menyediakan fitur untuk mengubah data item aset.        |
| FR-03.4 | Sistem harus menyediakan fitur untuk menghapus data item aset.       |
| FR-03.5 | Sistem harus menghubungkan item dengan klasifikasi aset yang sesuai. |

### FR-04 — Pencarian dan Filter Data

| No.     | Deskripsi Requirement                                                                            |
| ------- | ------------------------------------------------------------------------------------------------ |
| FR-04.1 | Sistem harus menyediakan fitur pencarian aset berdasarkan nama, kode aset, atau barcode.         |
| FR-04.2 | Sistem harus menyediakan filter berdasarkan klasifikasi, lokasi, status, dan kondisi fisik aset. |
| FR-04.3 | Sistem harus menampilkan hasil pencarian secara cepat dan akurat.                                |

### FR-05 — Scan Asset Menggunakan Barcode

| No.     | Deskripsi Requirement                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------- |
| FR-05.1 | Sistem harus menghasilkan barcode untuk setiap aset.                                                              |
| FR-05.2 | Sistem harus menyediakan fitur pemindaian barcode aset melalui kamera perangkat maupun scanner barcode eksternal. |
| FR-05.3 | Sistem harus menampilkan informasi aset berdasarkan hasil pemindaian barcode.                                     |
| FR-05.4 | Sistem harus memvalidasi barcode yang dipindai dengan data aset yang tersimpan.                                   |
| FR-05.5 | Sistem harus menyediakan pencetakan label barcode untuk satu aset (per aset).                                     |
| FR-05.6 | Sistem harus menyediakan pencetakan label barcode untuk banyak aset sekaligus (massal/batch).                     |

### FR-06 — Mutasi Aset

| No.     | Deskripsi Requirement                                                                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-06.1 | Sistem harus menyediakan fitur pencatatan mutasi aset.                                                                                                      |
| FR-06.2 | Sistem harus mencatat lokasi asal dan lokasi tujuan mutasi aset.                                                                                            |
| FR-06.3 | Sistem harus mencatat tanggal mutasi aset.                                                                                                                  |
| FR-06.4 | Sistem harus mencatat pengguna yang melakukan mutasi aset.                                                                                                  |
| FR-06.5 | Sistem harus memperbarui lokasi aset secara otomatis setelah mutasi disetujui.                                                                              |
| FR-06.6 | Sistem harus menyimpan riwayat mutasi aset.                                                                                                                 |
| FR-06.7 | Sistem harus mewajibkan persetujuan (approve/reject) mutasi aset oleh peran yang berwenang (Kepala Divisi atau Staff Asset) sebelum lokasi aset diperbarui. |
| FR-06.8 | Sistem harus mencatat serah terima penanggung jawab (PIC) aset saat mutasi.                                                                                 |

### FR-07 — Asset Disposal (Penghapusan Aset)

| No.     | Deskripsi Requirement                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------- |
| FR-07.1 | Sistem harus menyediakan fitur pengajuan penghapusan aset.                                                                 |
| FR-07.2 | Sistem harus mencatat alasan penghapusan aset.                                                                             |
| FR-07.3 | Sistem harus mencatat tanggal penghapusan aset.                                                                            |
| FR-07.4 | Sistem harus mengubah status aset menjadi "Disposed" atau "Dihapus" setelah proses selesai.                                |
| FR-07.5 | Sistem harus menyimpan riwayat penghapusan aset.                                                                           |
| FR-07.6 | Sistem harus mencegah aset yang telah dihapus digunakan dalam transaksi aktif.                                             |
| FR-07.7 | Sistem harus mewajibkan persetujuan Manajemen atas pengajuan penghapusan aset sebelum status aset berubah menjadi Dihapus. |

### FR-08 — Riwayat Aset (Asset History)

| No.     | Deskripsi Requirement                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| FR-08.1 | Sistem harus mencatat seluruh aktivitas aset.                                                                      |
| FR-08.2 | Sistem harus menyimpan riwayat perubahan data aset.                                                                |
| FR-08.3 | Sistem harus menyimpan riwayat mutasi aset.                                                                        |
| FR-08.4 | Sistem harus menyimpan riwayat disposal aset.                                                                      |
| FR-08.5 | Sistem harus menampilkan riwayat aset berdasarkan aset yang dipilih.                                               |
| FR-08.6 | Sistem harus mencatat peminjaman, pemeliharaan, perubahan kondisi fisik, dan hasil stock opname pada riwayat aset. |

### FR-09 — Manajemen Status Aset

| No.     | Deskripsi Requirement                                                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-09.1 | Sistem harus menyediakan pengelolaan status aset.                                                                                                                  |
| FR-09.2 | Sistem harus mendukung status seperti Aktif, Dipinjamkan, Dalam Perbaikan, Dimutasi, dan Dihapus.                                                                  |
| FR-09.3 | Sistem harus memperbarui status aset sesuai proses bisnis yang dilakukan.                                                                                          |
| FR-09.4 | Sistem harus memperbarui status aset secara otomatis mengikuti proses peminjaman/pengembalian (FR-16), pemeliharaan (FR-17), mutasi (FR-06), dan disposal (FR-07). |
| FR-09.5 | Sistem harus memisahkan kondisi fisik aset (FR-15) dari status aset.                                                                                               |

### FR-10 — Dashboard dan Pelaporan

| No.      | Deskripsi Requirement                                                                                            |
| -------- | ---------------------------------------------------------------------------------------------------------------- |
| FR-10.1  | Sistem harus menampilkan jumlah aset berdasarkan klasifikasi.                                                    |
| FR-10.2  | Sistem harus menampilkan jumlah aset berdasarkan status.                                                         |
| FR-10.3  | Sistem harus menampilkan jumlah aset berdasarkan lokasi.                                                         |
| FR-10.4  | Sistem harus menyediakan laporan mutasi aset.                                                                    |
| FR-10.5  | Sistem harus menyediakan laporan disposal aset.                                                                  |
| FR-10.6  | Sistem harus menyediakan fitur ekspor laporan ke format Excel atau PDF.                                          |
| FR-10.7  | Sistem harus menyediakan laporan rekapitulasi nilai Aktiva Tetap dan daftar Peralatan (Perlengkapan) yang aktif. |
| FR-10.8  | Sistem harus menyediakan laporan selisih hasil stock opname (matched vs. missing).                               |
| FR-10.9  | Sistem harus menyediakan laporan peminjaman dan pemeliharaan, termasuk jadwal servis mendatang dan terlambat.    |
| FR-10.10 | Sistem harus menampilkan jumlah aset berdasarkan kondisi fisik.                                                  |

### FR-11 — Manajemen Pengguna dan Hak Akses

| No.     | Deskripsi Requirement                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-11.1 | Sistem harus menyediakan autentikasi pengguna.                                                                                                                                                          |
| FR-11.2 | Sistem harus mendukung manajemen peran (role) pengguna.                                                                                                                                                 |
| FR-11.3 | Sistem harus membatasi akses fitur berdasarkan peran pengguna.                                                                                                                                          |
| FR-11.4 | Sistem harus mencatat aktivitas pengguna dalam audit log.                                                                                                                                               |
| FR-11.5 | Sistem harus mendukung minimal peran berikut: Super User, Admin Aset (Staff Asset), Akunting, Kepala Divisi, Auditor/Staf Lapangan, Manajemen, dan End User, dengan hak akses yang dapat dikonfigurasi. |
| FR-11.6 | Sistem harus mendukung pengelolaan beberapa organisasi (multi-tenant) dengan data aset, klasifikasi, lokasi, dan pengguna yang terpisah antar organisasi.                                               |
| FR-11.7 | Sistem harus mengizinkan pengguna yang berhak berpindah antar organisasi sesuai hak akses yang dimiliki.                                                                                                |

### FR-12 — Audit Trail

| No.     | Deskripsi Requirement                                               |
| ------- | ------------------------------------------------------------------- |
| FR-12.1 | Sistem harus mencatat aktivitas tambah, ubah, dan hapus data.       |
| FR-12.2 | Sistem harus mencatat waktu aktivitas dilakukan.                    |
| FR-12.3 | Sistem harus mencatat pengguna yang melakukan aktivitas.            |
| FR-12.4 | Sistem harus menyediakan fitur pencarian dan penelusuran audit log. |

### FR-13 — Manajemen Tipe Aset dan Data Akuntansi

| No.      | Deskripsi Requirement                                                                                                                                                                                                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-13.1  | Sistem harus menyediakan field **Tipe Aset** pada setiap aset dengan dua nilai: **Aktiva Tetap** atau **Peralatan**, terpisah dan independen dari struktur klasifikasi (Group/Category/Cluster/Sub-cluster).                             |
| FR-13.2  | Sistem harus menentukan Tipe Aset secara otomatis berdasarkan nilai perolehan aset dibandingkan dengan ambang batas (threshold) kapitalisasi yang berlaku.                                                                               |
| FR-13.3  | Sistem harus menyediakan pengaturan (setting) untuk mengonfigurasi nilai ambang batas (threshold) kapitalisasi, dapat diubah oleh Super User.                                                                                            |
| FR-13.4  | Sistem harus menampilkan field akuntansi tambahan pada aset bertipe Aktiva Tetap: nilai perolehan, masa manfaat, metode penyusutan, akumulasi penyusutan, dan nilai buku.                                                                |
| FR-13.5  | Sistem harus menghitung nilai buku (book value) Aktiva Tetap secara otomatis berdasarkan nilai perolehan, metode penyusutan, dan akumulasi penyusutan.                                                                                   |
| FR-13.6  | Sistem tidak menampilkan field akuntansi (FR-13.4) pada aset bertipe Peralatan.                                                                                                                                                          |
| FR-13.7  | Sistem harus menyediakan filter dan pencarian aset berdasarkan Tipe Aset.                                                                                                                                                                |
| FR-13.8  | Sistem harus menampilkan ringkasan/breakdown jumlah dan nilai aset per Tipe Aset pada dashboard dan laporan.                                                                                                                             |
| FR-13.9  | Sistem harus mengizinkan Staff Asset melakukan override manual terhadap Tipe Aset hasil penentuan otomatis, dengan mewajibkan pengisian alasan override yang tercatat pada riwayat aset.                                                 |
| FR-13.10 | Sistem harus mencatat riwayat nilai buku (book value) Aktiva Tetap per periode (bukan hanya nilai terkini) untuk kebutuhan audit dan pelaporan historis.                                                                                 |
| FR-13.11 | Sistem harus menyediakan mekanisme migrasi/backfill Tipe Aset untuk aset yang sudah ada di sistem sebelum FR-13 diimplementasikan, baik secara otomatis (dihitung ulang berdasarkan threshold) maupun manual per batch oleh Staff Asset. |

### FR-14 — Stock Opname / Audit Aset

| No.      | Deskripsi Requirement                                                                                                                                                     |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-14.1  | Sistem harus menyediakan fitur pembuatan sesi stock opname (periode, lingkup lokasi/unit, dan penanggung jawab/tim audit).                                                |
| FR-14.2  | Sistem harus menampilkan daftar aset yang menjadi target opname berdasarkan lingkup sesi.                                                                                 |
| FR-14.3  | Sistem harus mendukung pencatatan hasil opname dengan memindai barcode aset melalui kamera smartphone atau scanner barcode eksternal secara real-time.                    |
| FR-14.4  | Pada setiap pemindaian, sistem harus menampilkan profil aset (nama, tipe/kategori, lokasi seharusnya, tahun perolehan, PIC) dan menyediakan konfirmasi kesesuaian lokasi. |
| FR-14.5  | Sistem harus memungkinkan auditor memperbarui kondisi fisik aset (FR-15) saat pemindaian.                                                                                 |
| FR-14.6  | Sistem harus menentukan hasil per aset: Sesuai (matched), Tidak Sesuai Lokasi, atau Tidak Ditemukan (missing) untuk aset target yang belum terpindai saat sesi ditutup.   |
| FR-14.7  | Sistem harus menandai barcode yang tidak dikenali atau tidak termasuk lingkup sesi sebagai temuan, bukan sebagai aset sesuai.                                             |
| FR-14.8  | Sistem harus menyediakan laporan selisih hasil opname (FR-10.8) yang dapat difilter dan diekspor (FR-10.6).                                                               |
| FR-14.9  | Sistem harus menyimpan riwayat sesi opname dan hasilnya pada riwayat aset (FR-08.6).                                                                                      |
| FR-14.10 | Perubahan lokasi atau data aset akibat temuan opname harus dilakukan melalui proses mutasi/ubah data yang tercatat, tidak diubah otomatis oleh hasil opname.              |

### FR-15 — Kondisi Fisik Aset

| No.     | Deskripsi Requirement                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-15.1 | Sistem harus menyediakan field Kondisi Fisik pada setiap aset dengan nilai Baik, Rusak Ringan, atau Rusak Berat, terpisah dari Status Aset. |
| FR-15.2 | Sistem harus mengizinkan kondisi fisik diperbarui oleh Staff Asset dan oleh Auditor saat pemindaian/stock opname.                           |
| FR-15.3 | Sistem harus mencatat setiap perubahan kondisi fisik (nilai lama, nilai baru, pengguna, dan waktu) pada riwayat aset.                       |
| FR-15.4 | Sistem harus menyediakan filter dan pencarian aset berdasarkan kondisi fisik.                                                               |

### FR-16 — Peminjaman dan Pengembalian Aset

| No.     | Deskripsi Requirement                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-16.1 | Sistem harus menyediakan pencatatan peminjaman aset: aset, peminjam (unit/pengguna), tanggal pinjam, rencana tanggal kembali, dan keterangan.       |
| FR-16.2 | Sistem hanya mengizinkan peminjaman aset berstatus Aktif, dan mengubah status aset menjadi Dipinjamkan saat peminjaman dicatat.                     |
| FR-16.3 | Sistem harus menyediakan pencatatan pengembalian aset (tanggal kembali dan kondisi fisik saat kembali) dan mengembalikan status aset menjadi Aktif. |
| FR-16.4 | Sistem harus menampilkan daftar peminjaman aktif dan peminjaman yang melewati rencana tanggal kembali.                                              |
| FR-16.5 | Sistem harus menyimpan riwayat peminjaman per aset.                                                                                                 |
| FR-16.6 | Sistem harus mencegah mutasi atau disposal aset yang sedang berstatus Dipinjamkan hingga aset dikembalikan.                                         |

### FR-17 — Pemeliharaan dan Servis Berkala

| No.     | Deskripsi Requirement                                                                                                                                           |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-17.1 | Sistem harus menyediakan pencatatan pemeliharaan/perbaikan aset: jenis (berkala atau korektif), tanggal mulai, deskripsi, dan pelaksana (internal atau vendor). |
| FR-17.2 | Sistem harus mengubah status aset menjadi Dalam Perbaikan selama pemeliharaan berlangsung, dan mencegah aset tersebut dipinjamkan atau dimutasi.                |
| FR-17.3 | Sistem harus mencatat penyelesaian pemeliharaan (tanggal selesai, hasil, dan kondisi fisik setelah perbaikan) dan mengembalikan status aset menjadi Aktif.      |
| FR-17.4 | Sistem harus menyediakan penjadwalan servis berkala per aset (interval atau tanggal servis berikutnya).                                                         |
| FR-17.5 | Sistem harus menampilkan daftar jadwal servis mendatang dan terlambat pada aplikasi dan dashboard.                                                              |
| FR-17.6 | Sistem harus menyimpan riwayat pemeliharaan per aset.                                                                                                           |

---

## 8. Non-Functional Requirements

### NFR-01 — Performance (Kinerja)

| No.      | Deskripsi Requirement                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------ |
| NFR-01.1 | Sistem harus mampu menampilkan data aset dalam waktu maksimal 3 detik untuk pencarian dan pengambilan data normal. |
| NFR-01.2 | Sistem harus mampu memproses hasil pemindaian barcode dalam waktu maksimal 2 detik.                                |
| NFR-01.3 | Sistem harus mampu menangani minimal 100 pengguna aktif secara bersamaan tanpa penurunan performa yang signifikan. |
| NFR-01.4 | Sistem harus mampu menangani penyimpanan dan pengelolaan minimal 10.000 data aset.                                 |

### NFR-02 — Availability (Ketersediaan)

| No.      | Deskripsi Requirement                                                                           |
| -------- | ----------------------------------------------------------------------------------------------- |
| NFR-02.1 | Sistem harus tersedia (availability) minimal 99% selama jam operasional.                        |
| NFR-02.2 | Sistem harus dapat diakses melalui jaringan internal maupun internet sesuai hak akses pengguna. |
| NFR-02.3 | Sistem harus memiliki mekanisme backup data secara berkala.                                     |

### NFR-03 — Reliability (Keandalan)

| No.      | Deskripsi Requirement                                                                       |
| -------- | ------------------------------------------------------------------------------------------- |
| NFR-03.1 | Sistem harus menjamin konsistensi data saat proses tambah, ubah, mutasi, dan disposal aset. |
| NFR-03.2 | Sistem harus mampu melakukan pemulihan data dari backup jika terjadi kegagalan sistem.      |
| NFR-03.3 | Sistem harus mencegah kehilangan data akibat kegagalan proses transaksi.                    |

### NFR-04 — Security (Keamanan)

| No.      | Deskripsi Requirement                                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| NFR-04.1 | Sistem harus menerapkan autentikasi pengguna sebelum mengakses aplikasi.                                                     |
| NFR-04.2 | Sistem harus menerapkan otorisasi berbasis peran (Role-Based Access Control/RBAC).                                           |
| NFR-04.3 | Sistem harus mengenkripsi komunikasi data menggunakan protokol HTTPS/TLS.                                                    |
| NFR-04.4 | Sistem harus mencatat seluruh aktivitas penting pengguna dalam audit trail.                                                  |
| NFR-04.5 | Sistem harus melindungi data dari akses tidak sah dan serangan umum aplikasi web (SQL Injection, XSS, CSRF, dan sejenisnya). |
| NFR-04.6 | Sistem harus menjamin isolasi data antar organisasi (tenant) pada seluruh akses data.                                        |

### NFR-05 — Usability (Kemudahan Penggunaan)

| No.      | Deskripsi Requirement                                                                      |
| -------- | ------------------------------------------------------------------------------------------ |
| NFR-05.1 | Antarmuka sistem harus mudah dipahami dan digunakan oleh pengguna non-teknis.              |
| NFR-05.2 | Pengguna harus dapat mengakses fungsi utama sistem dengan maksimal 3 klik dari menu utama. |
| NFR-05.3 | Sistem harus menyediakan pesan kesalahan dan notifikasi yang informatif.                   |
| NFR-05.4 | Sistem harus mendukung penggunaan pada perangkat desktop, laptop, tablet, dan smartphone.  |

### NFR-06 — Compatibility (Kompatibilitas)

| No.      | Deskripsi Requirement                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------- |
| NFR-06.1 | Sistem harus dapat berjalan pada browser modern seperti Google Chrome, Microsoft Edge, Mozilla Firefox, dan Safari. |
| NFR-06.2 | Sistem harus mendukung pembacaan barcode dari kamera perangkat maupun scanner barcode eksternal.                    |
| NFR-06.3 | Sistem harus dapat diintegrasikan dengan sistem lain melalui API jika diperlukan.                                   |

### NFR-07 — Scalability (Skalabilitas)

| No.      | Deskripsi Requirement                                                                                                                        |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-07.1 | Sistem harus dapat dikembangkan untuk menangani pertambahan jumlah aset, pengguna, dan transaksi tanpa perubahan arsitektur yang signifikan. |
| NFR-07.2 | Sistem harus mendukung penambahan modul atau fitur baru di masa mendatang.                                                                   |

### NFR-08 — Maintainability (Kemudahan Pemeliharaan)

| No.      | Deskripsi Requirement                                                                     |
| -------- | ----------------------------------------------------------------------------------------- |
| NFR-08.1 | Kode program harus mengikuti standar pengembangan yang terdokumentasi.                    |
| NFR-08.2 | Sistem harus memiliki dokumentasi teknis dan dokumentasi pengguna.                        |
| NFR-08.3 | Perubahan atau pembaruan sistem harus dapat dilakukan tanpa mengganggu operasional utama. |
| NFR-08.4 | Sistem harus mendukung proses monitoring dan troubleshooting.                             |

### NFR-09 — Auditability (Audit dan Pelacakan)

| No.      | Deskripsi Requirement                                                                      |
| -------- | ------------------------------------------------------------------------------------------ |
| NFR-09.1 | Sistem harus menyimpan log aktivitas pengguna minimal selama 1 tahun.                      |
| NFR-09.2 | Sistem harus menyediakan riwayat perubahan data aset yang dapat ditelusuri.                |
| NFR-09.3 | Sistem harus mampu menampilkan informasi siapa, kapan, dan apa yang diubah pada data aset. |

### NFR-10 — Data Integrity (Integritas Data)

| No.      | Deskripsi Requirement                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-10.1 | Setiap aset harus memiliki identitas unik yang tidak boleh duplikat.                                                                  |
| NFR-10.2 | Sistem harus memvalidasi data sebelum disimpan ke dalam database.                                                                     |
| NFR-10.3 | Sistem harus menjaga konsistensi relasi antara aset, klasifikasi, item, mutasi, peminjaman, pemeliharaan, stock opname, dan disposal. |

### NFR-11 — Backup dan Recovery

| No.      | Deskripsi Requirement                                                                          |
| -------- | ---------------------------------------------------------------------------------------------- |
| NFR-11.1 | Sistem harus melakukan backup database secara otomatis minimal 1 kali per hari.                |
| NFR-11.2 | Sistem harus menyediakan mekanisme restore data dari backup.                                   |
| NFR-11.3 | Waktu pemulihan sistem (Recovery Time Objective/RTO) maksimal 4 jam setelah terjadi kegagalan. |

### NFR-12 — Compliance (Kepatuhan)

| No.      | Deskripsi Requirement                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| NFR-12.1 | Sistem harus mengikuti kebijakan dan prosedur pengelolaan aset yang berlaku di organisasi.                    |
| NFR-12.2 | Sistem harus mendukung penyimpanan data historis untuk kebutuhan audit dan pelaporan.                         |
| NFR-12.3 | Sistem harus menjaga kerahasiaan, integritas, dan ketersediaan data sesuai standar tata kelola TI organisasi. |

---

## 9. Asumsi dan Batasan

### 9.1 Asumsi

- Setiap aset organisasi dapat diberikan kode unik dan barcode fisik yang dapat ditempelkan pada aset.
- Pengguna memiliki perangkat (komputer, tablet, atau smartphone) dengan akses kamera untuk pemindaian barcode.
- Data aset eksisting (tersimpan dalam spreadsheet) akan dimigrasikan secara bertahap ke dalam sistem melalui fitur impor (FR-01.8) oleh tim pengelola aset.
- Jadwal servis berkala ditetapkan oleh Admin Aset per aset; pengingat otomatis tidak termasuk fase ini.
- Struktur klasifikasi aset dan daftar lokasi/unit organisasi sudah/akan disepakati sebelum implementasi.
- Koneksi internet/jaringan internal tersedia secara stabil di seluruh lokasi pengguna.
- Nilai ambang batas (threshold) kapitalisasi untuk membedakan Aktiva Tetap dan Peralatan akan ditentukan/disepakati oleh tim keuangan/akuntansi sebelum implementasi FR-13, dan bersifat dapat dikonfigurasi (bukan hardcode).
- Aset yang sudah ada di sistem sebelum FR-13 diimplementasikan perlu dimigrasi/backfill Tipe Asetnya (FR-13.11); strategi migrasi (full-otomatis vs manual per batch) akan ditentukan menjelang implementasi.

### 9.2 Batasan

- Sistem dikembangkan sebagai aplikasi web (bukan aplikasi mobile native) pada fase ini.
- Sistem tidak mencakup proses pengadaan (procurement) aset.
- Sistem tidak melakukan integrasi otomatis dengan sistem keuangan/akuntansi eksternal untuk perhitungan depresiasi aset (perhitungan penyusutan dilakukan di dalam sistem sesuai FR-13).
- Sistem bersifat multi-tenant: mendukung beberapa organisasi dengan data yang terpisah antar organisasi (FR-11.6).

### 9.3 Rencana Pengembangan (14 Minggu, 5 Fase)

| Fase                                           | Minggu  | Cakupan                                                                                                                                                                                                                                                                     |
| ---------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Analisis Kebutuhan & Standarisasi Kode Aset | 1 – 2   | Standar penomoran dan klasifikasi aset bersama Keuangan/Akunting, GA, dan Audit Internal; penetapan peran pengguna, hak akses, serta struktur organisasi dan lokasi; penyusunan SRS.                                                                                        |
| 2. Desain Arsitektur & UI/UX                   | 3 – 4   | Perancangan database aset dan riwayat transaksi (mutasi, peminjaman, pemeliharaan, audit), struktur multi-organisasi, serta prototipe UI/UX desktop dan responsif mobile.                                                                                                   |
| 3. Pengembangan Sistem & Modul Barcode         | 5 – 10  | Sprint 1: master data, lokasi, pengguna/hak akses, multi-organisasi, audit trail. Sprint 2: barcode generator, cetak label (per aset dan massal), mutasi, peminjaman. Sprint 3: scanner, stock opname, pemeliharaan dan servis berkala, dashboard dan laporan rekonsiliasi. |
| 4. Pengujian Sistem & Uji Coba Label           | 11 – 12 | SIT dan UAT bersama Admin Aset dan Tim Audit; pengujian hak akses dan pemisahan data antar organisasi; uji cetak label dan kecepatan pemindaian.                                                                                                                            |
| 5. Pelatihan, Labelling Awal & Go-Live         | 13 – 14 | User manual dan pelatihan per peran; go-live; migrasi data dari spreadsheet, pendataan awal, pencetakan massal, dan penempelan barcode.                                                                                                                                     |

---

## 10. Risiko dan Mitigasi

| Risiko                                                                                               | Dampak                                                             | Mitigasi                                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Data aset eksisting (spreadsheet) tidak lengkap, duplikat, atau formatnya tidak seragam saat migrasi | Data awal di sistem tidak akurat, menghambat pencapaian target 95% | Impor spreadsheet dengan validasi data (FR-01.8) dan verifikasi fisik bertahap melalui stock opname (FR-14) |
| Resistensi pengguna terhadap perubahan proses manual ke digital                                      | Adopsi sistem rendah, proses tetap menggunakan cara lama           | Pelatihan (training) dan sosialisasi bertahap ke seluruh unit                                               |
| Barcode fisik rusak/hilang pada aset                                                                 | Aset tidak dapat diidentifikasi cepat via scan                     | Fitur pencarian manual (nama/kode aset) sebagai alternatif scan                                             |
| Kesalahan pemberian hak akses (role) pengguna                                                        | Risiko keamanan data dan penyalahgunaan akses                      | RBAC yang ketat dan audit trail atas seluruh aktivitas pengguna                                             |
| Aset terpindai di lokasi berbeda atau tidak ditemukan saat stock opname                              | Selisih antara data sistem dan kondisi fisik                       | Laporan selisih (FR-14.8) dan tindak lanjut melalui mutasi/ubah data yang tercatat                          |
| Jadwal servis berkala terlewat karena tidak ada notifikasi otomatis                                  | Pemeliharaan tertunda dan risiko kerusakan aset                    | Daftar servis mendatang dan terlambat pada dashboard dan laporan (FR-17.5)                                  |

---

## 11. Glosarium

| Istilah                       | Definisi                                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aset                          | Barang atau sumber daya milik organisasi yang dikelola dan dicatat dalam sistem.                                                                  |
| Klasifikasi Aset              | Pengelompokan aset berdasarkan kategori tertentu (misal: elektronik, furnitur, kendaraan).                                                        |
| Item Aset                     | Detail spesifikasi/atribut dari suatu aset.                                                                                                       |
| Mutasi Aset                   | Proses perpindahan aset antar lokasi, unit, atau pengguna.                                                                                        |
| Disposal Aset                 | Proses penghapusan/pensiun aset yang sudah tidak digunakan.                                                                                       |
| Barcode                       | Kode unik dalam bentuk visual yang digunakan untuk identifikasi cepat suatu aset.                                                                 |
| RBAC                          | Role-Based Access Control — pembatasan akses fitur sistem berdasarkan peran pengguna.                                                             |
| Audit Trail                   | Catatan aktivitas pengguna (tambah/ubah/hapus) beserta waktu dan pelaku aktivitas.                                                                |
| Super User                    | Pengguna dengan akses penuh (root) atas seluruh modul dan konfigurasi sistem.                                                                     |
| Vibe Coding                   | Pendekatan pengembangan aplikasi dengan bantuan AI (AI-assisted development).                                                                     |
| Tipe Aset                     | Pengelompokan aset menjadi Aktiva Tetap atau Peralatan, terpisah dari klasifikasi fisik aset.                                                     |
| Aktiva Tetap                  | Aset bernilai di atas ambang batas kapitalisasi, dicatat dengan data akuntansi (nilai perolehan, penyusutan, nilai buku) sesuai kaidah akuntansi. |
| Peralatan (Perlengkapan)      | Aset bernilai di bawah ambang batas kapitalisasi, tidak memerlukan pencatatan akuntansi/penyusutan. Disebut "Perlengkapan" pada proposal.         |
| Threshold Kapitalisasi        | Nilai ambang batas nominal yang menentukan apakah suatu aset dikategorikan sebagai Aktiva Tetap atau Peralatan.                                   |
| Nilai Buku (Book Value)       | Nilai aset setelah dikurangi akumulasi penyusutan (nilai perolehan − akumulasi penyusutan).                                                       |
| Stock Opname                  | Pemeriksaan fisik aset dengan memindai barcode untuk mencocokkan keberadaan, lokasi, dan kondisi aset dengan data sistem.                         |
| Matched / Missing             | Hasil opname: aset ditemukan sesuai data (matched) atau tidak ditemukan saat opname (missing).                                                    |
| Kondisi Fisik                 | Keadaan fisik aset (Baik, Rusak Ringan, Rusak Berat), terpisah dari Status Aset.                                                                  |
| Peminjaman                    | Penggunaan aset sementara oleh unit atau pengguna tertentu dengan pencatatan tanggal pinjam dan kembali.                                          |
| Pemeliharaan / Servis Berkala | Perbaikan atau perawatan aset, baik terjadwal (berkala) maupun korektif.                                                                          |
| PIC                           | Person in Charge — penanggung jawab aset.                                                                                                         |
| Multi-tenant                  | Pengelolaan beberapa organisasi dalam satu sistem dengan data yang terpisah antar organisasi.                                                     |

---

## 12. Tracking Implementasi (TO‑DO)

Status implementasi fitur berdasarkan PRD vs kondisi terkini repo `opti‑asset` (Laravel + Inertia + React). Diperbarui saat sesi review.

### 12.1 Functional Requirements

| Kode  | Fitur                                                            | Status      | Keterangan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----- | ---------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-01 | Manajemen Data Aset (CRUD + scan + label + import + bulk delete) | ✅ Selesai  | CRUD, scan, label (single/batch), import spreadsheet kantor, bulk delete, remember-last-list.                                                                                                                                                                                                                                                                                                                                                                                                               |
| FR-02 | Manajemen Klasifikasi Aset                                       | ✅ Selesai  | Group/Category/Cluster/Sub‑cluster CRUD tersedia.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| FR-03 | Manajemen Item Aset                                              | ✅ Selesai  | Index, store, update, destroy, batch‑category ada.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| FR-04 | Pencarian & Filter                                               | ✅ Selesai  | Pencarian + filter (golongan, kategori cascade, department, status, kondisi).                                                                                                                                                                                                                                                                                                                                                                                                                               |
| FR-05 | Scan Barcode                                                     | ✅ Selesai  | `assets/scan`, `scan-lookup`, halaman Scan tersedia. Label cetak per aset dan massal tersedia (FR-05.5–05.6).                                                                                                                                                                                                                                                                                                                                                                                               |
| FR-06 | Mutasi Aset                                                      | ✅ Selesai  | Index, create, store, show, approve, reject ada. Persetujuan oleh Kepala Divisi (FR-06.7) dan serah terima PIC (FR-06.8) belum diverifikasi.                                                                                                                                                                                                                                                                                                                                                                |
| FR-07 | Asset Disposal                                                   | ✅ Selesai  | Migrasi, model, controller, route, UI selesai. Enum, toast Indonesia, bulk delete. Persetujuan Manajemen (FR-07.7) belum diverifikasi.                                                                                                                                                                                                                                                                                                                                                                      |
| FR-08 | Riwayat Aset (History)                                           | ✅ Selesai  | Model, controller (`AssetHistoryController`), route (`assets/{asset}/history`), halaman React `asset-history/Index.tsx`, dan test sudah lengkap.                                                                                                                                                                                                                                                                                                                                                            |
| FR-09 | Manajemen Status Aset                                            | ✅ Selesai  | Migrasi `update_asset_status_values` + enum status ada.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| FR-10 | Dashboard & Pelaporan                                            | 🟡 Sebagian | Dashboard, laporan mutasi/disposal, dan ekspor XLSX/PDF (FR-10.6) sudah ada. Laporan baru FR-10.7–10.10 (nilai Aktiva Tetap, selisih opname, peminjaman/pemeliharaan, kondisi fisik) belum.                                                                                                                                                                                                                                                                                                                 |
| FR-11 | Manajemen Pengguna & Hak Akses                                   | ✅ Selesai  | Roles, permissions, employees, departments, organizations ada. FR-11.3: `Gate::authorize('asset.view/create/edit/delete')` diverifikasi di AssetController (16 metode AssetTransfer + 10 AssetDisposal sudah terpasang; uji gate 403/200 lolos). Peran Akunting/Kepala Divisi (FR-11.5) belum diverifikasi; multi-tenant (FR-11.6–11.7) sudah ada (lihat §12.2).                                                                                                                                            |
| FR-12 | Audit Trail                                                      | ✅ Selesai  | `ActivityLog` model + observer + controller + UI halaman `/audit-logs` + tests.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| FR-13 | Manajemen Tipe Aset (Aktiva Tetap/Peralatan) + data akuntansi    | ✅ Selesai  | Migrasi, model `AssetBookValue`, `AssetTypeAssigner` (otomatis via ambang batas aktif), `DepreciationCalculator` + `AssetObserver` (penyusutan SL/200% DDB, floors at zero, snapshot nilai buku per periode), field akuntansi pada form (tampil hanya untuk Aktiva Tetap), override manual + alasan, riwayat tipe/override, filter tipe, halaman pengaturan ambang batas, hitung ulang massal (FR-13.11), book-value history UI pada Show, breakdown dashboard per tipe (FR-13.8), uji fitur lengkap lolos. |
| FR-14 | Stock Opname / Audit Aset                                        | ❌ Belum    | Ditambahkan pada v1.4; belum diverifikasi terhadap repo.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| FR-15 | Kondisi Fisik Aset                                               | 🟡 Sebagian | Filter kondisi sudah ada (FR-04). Field, riwayat perubahan, dan aturan lain belum diverifikasi.                                                                                                                                                                                                                                                                                                                                                                                                             |
| FR-16 | Peminjaman & Pengembalian                                        | ❌ Belum    | Status Dipinjamkan sudah ada pada enum (FR-09); alur peminjaman belum diverifikasi.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| FR-17 | Pemeliharaan & Servis Berkala                                    | ❌ Belum    | Status Dalam Perbaikan sudah ada pada enum (FR-09); alur pemeliharaan dan jadwal servis belum diverifikasi.                                                                                                                                                                                                                                                                                                                                                                                                 |

| Kode | Fitur Tambahan (diluar FR awal)     | Status     | Keterangan                                                                  |
| ---- | ----------------------------------- | ---------- | --------------------------------------------------------------------------- |
| —    | Label & Barcode Aset                | ✅ Selesai | Create, Edit, Labels (per aset), LabelsBatch (massal), Scan barcode.        |
| —    | Mutasi Aset (Transfer)              | ✅ Selesai | CRUD, approve/reject, update lokasi otomatis.                               |
| —    | Bulk Delete Aset                    | ✅ Selesai | Hapus massal dengan validasi tenant.                                        |
| —    | Remember-Last-List (Return-to-List) | ✅ Selesai | Kembali ke halaman daftar terakhir (page+filter) setelah edit/detail.       |
| —    | Import Spreadsheet Format Kantor    | ✅ Selesai | Parser fleksibel header multi-baris, auto-create item, kode aset dari file. |
| —    | Toast Premium Glass                 | ✅ Selesai | Glassmorphism, ikon ber-tint, mobile di atas tabbar, dark mode.             |

### 12.2 Non‑Functional & Lainnya

| Item                   | Status      | Keterangan                                                                              |
| ---------------------- | ----------- | --------------------------------------------------------------------------------------- |
| Multi‑tenant           | ✅ Selesai  | Model `Tenant` + `tenant/switch`.                                                       |
| Ekspor PDF/Excel       | ✅ Selesai  | FR-10.6: `reports/export/transfers` & `reports/export/disposals`, format xlsx + pdf.    |
| Sync eksternal         | 🟡 Sebagian | Route `sync` ada, tapi integrasi backend belum lengkap.                                 |
| UI mengikuti DESIGN.md | 🟡 Sebagian | Glassmorphism diterapkan di sebagian komponen (Toast premium glass, kartu aset, tabel). |

### 12.3 Rencana Selanjutnya (Prioritas)

1. **FR-13.8** — ringkasan/breakdown jumlah & nilai aset per Tipe Aset pada dashboard. ✅ Selesai (`TypeBreakdownCard` + uji fitur lolos).
2. **FR-11.3** — terapkan `Gate::authorize` (`asset.view/create/edit/delete`) di `AssetController`. ✅ Selesai (uji gate 403/200 lolos).
3. **Kalkulasi penyusutan otomatis** — `DepreciationCalculator` (SL + 200% DDB, floored at zero) + `AssetObserver` snapshot per periode. ✅ Selesai (terpadu di `AssetObserver`, uji lolos).
4. **Polish UI** mengikuti `DESIGN.md` (glassmorphism, warna, tipografi) dengan bantuan skill _impeccable_. 🟡 Belum selesai.
5. **FR-14** — Stock Opname / Audit Aset (sesi opname, pencocokan via scan, laporan selisih). ❌ Belum.
6. **FR-16 dan FR-17** — Peminjaman/pengembalian serta pemeliharaan dan jadwal servis berkala. ❌ Belum.
7. **FR-15 dan FR-10.7–10.10** — Lengkapi kondisi fisik (riwayat) dan laporan baru. 🟡 Sebagian.

---

## 13. Catatan Living Document

Dokumen ini bersifat living document. Setiap perubahan, penambahan, atau penyesuaian requirement wajib dicatat pada tabel **Riwayat Perubahan** di bagian awal dokumen ini, lengkap dengan versi, tanggal, penanggung jawab, dan deskripsi perubahan.
