# Asset Disposal (Penghapusan Aset) — FigCraft UI/UX Implementation Plan

Tanggal: 2026-12-21
Status: **Rencana — belum diimplementasikan**
Scope: `resources/js/pages/asset-disposals/{Index,Create,Edit,Show}.tsx`, shared helper lokal, prop controller yang bersifat aditif, dan pengujian pendukung.
Referensi desain: `opti-asset.figcraft`, `DESIGN.md` (v4), pola halaman `resources/js/pages/asset-transfers/*`.
Referensi backend: `app/Http/Controllers/AssetDisposalController.php`, `tests/Feature/AssetDisposalTest.php`.
Skill yang dipakai: `impeccable` (audit visual/UI) dan `ui-ux-pro-max` (audit UX/aksesibilitas/pola interaksi).

---

## 1. Ringkasan Eksekutif

File FigCraft **tidak memiliki frame khusus untuk halaman penghapusan aset**. Karena itu, arah visual mengikuti sistem halaman v4 yang sudah ada (`asset-transfers`) dan token `DESIGN.md`, bukan membuat bahasa visual baru.

Halaman `asset-disposals` saat ini sudah berfungsi dan perilaku backend-nya terlindungi tes, tetapi belum mengikuti kedalaman UI v4 dan masih memiliki celah UX penting:

1. **Struktur halaman belum setara v4** — belum ada summary cards, status tabs, tabel desktop, kartu mobile terstruktur, dan shell `max-w-[1440px]`.
2. **Aksi berisiko tidak konsisten** — Setujui/Tolak langsung dieksekusi di Index dan Show tanpa dialog konfirmasi; Hapus muncul dalam beberapa gaya berbeda (ikon saja, tombol teks, `variant="destructive"`).
3. **Visibilitas izin belum diatur di UI** — tombol aksi selalu tampil dan baru ditolak server (403), padahal halaman transfer sudah memakai `useCan()`.
4. **Kontrak data nama aset tidak cocok** — UI membaca `asset.nama_asset` yang tidak pernah dikirim controller; nama aset selalu jatuh ke fallback `"Aset"`.
5. **Aksesibilitas form dan feedback belum memadai** — tidak ada ringkasan error, asosiasi `aria-invalid`/`aria-describedby`, tombol ikon tanpa label lengkap, dan toast sukses lokal berpotensi ganda dengan flash toast server.
6. **Masih ada artefak kelas dan error tipe** — kelas duplikat seperti `rounded-2xl rounded-xl` / `p-3 p-5`, serta pemanggilan route Wayfinder tanpa argumen `tenant`/`disposal` yang gagal di `tsc`.

Rencana ini mempertahankan seluruh perilaku backend yang ada (status transition, aturan aset aktif, riwayat aset, otorisasi, pencarian/filter/pagination) dan hanya menambah prop `stats` serta eager-load data item aset yang memang dibutuhkan UI.

---

## 2. Blocker FigCraft MCP & Workaround

- Pemanggilan FigCraft MCP `file.open` / dokumen aktif tidak dapat membaca file proyek karena server dibatasi ke read-root `/var/www/opti-asset/storage/figcraft` (di sesi ini kosong/`Untitled`).
- Workaround yang dipakai: inspeksi langsung file lokal `/home/devuser/projects/opti-asset/opti-asset.figcraft` memakai CLI `figcraft-cli` (`info`, `convert`, `export`) ke `/tmp/opencode/opti.json` dan PNG frame.
- **Catatan untuk implementasi:** jika akses FigCraft MCP dibutuhkan lagi, file `.figcraft` perlu ditempatkan/di-copy ke read-root server atau read-root dikonfigurasi ulang. Ini bukan blocker untuk implementasi UI karena spesifikasi desain sudah bisa diturunkan dari `DESIGN.md` + pola `asset-transfers`.

---

## 3. Bukti FigCraft & Coverage Gap

Hasil inspeksi file FigCraft (30 frame top-level):

- Tidak ada frame `Penghapusan Aset`, `Asset Disposal`, atau varian desktop/mobile-nya.
- Penghapusan hanya muncul sebagai potongan di layar lain:
  - item navigasi sidebar;
  - ringkasan dashboard `Dihapus / Disposed (DSP)`;
  - KPI dashboard `Penghapusan pending`;
  - `Button - Info Disposed`;
  - bagian lifecycle/riwayat pada detail aset.
- Pola v4 yang tersedia dan relevan berasal dari halaman `asset-transfers`:
  - shell konten `mx-auto w-full max-w-[1440px]` dengan spacing `p-4 md:p-6`;
  - header halaman + CTA permission-gated;
  - 4 summary cards;
  - toolbar tab + pencarian + filter;
  - tabel desktop + kartu mobile;
  - empty state kontekstual;
  - detail 2 kolom `xl:grid-cols-[minmax(0,1fr)_340px]`;
  - form 2 kolom dengan section bernomor;
  - dialog konfirmasi keputusan.

**Keputusan arah desain:** jadikan `asset-transfers` sebagai acuan struktural untuk keempat halaman disposal, dengan komponen yang sudah ada (`Button`, `Dialog`, `Table`, `Select`, `Textarea`, `Spinner`) dan token `fc-*`.

---

## 4. Audit Halaman Saat Ini

### 4.1 Impeccable — temuan visual/UI

Detektor `impeccable detect` mengembalikan `[]`, tetapi review manual menemukan:

| Severity | Area | Temuan | Bukti | Rekomendasi |
| --- | --- | --- | --- | --- |
| High | Layout hierarchy | Index/Show/Create/Edit memakai container sempit (`max-w-6xl` / `max-w-3xl` / `max-w-2xl`) dan tidak memiliki summary cards/tabs/table v4 | `Index.tsx:248`, `Show.tsx:130`, `Create.tsx:61`, `Edit.tsx:74` | Samakan shell `max-w-[1440px]`, tambah summary cards + status tabs + table/card |
| High | Action safety / consistency | Setujui & Tolak langsung jalan tanpa konfirmasi; Hapus tampil dalam 4 gaya berbeda | `Index.tsx:469-525`, `Show.tsx:158-194`, `Show.tsx:274-291` | Satu pola aksi: label jelas, konfirmasi untuk approve/reject/delete, tone konsisten |
| High | Data contract | UI membaca `nama_asset`, controller tidak mengirimnya; Index bahkan hanya eager-load `asset:id,kode_asset` | `Index.tsx:53,458`, `Create.tsx:25,127`, `Show.tsx:38,210`; `AssetDisposalController.php:36,130` | Tampilkan `asset.item.name`; eager-load `asset.item:id,name,code` |
| Medium | Tokens / styling artifacts | Kelas duplikat dan warna hardcoded di luar token semantik | `rounded-2xl rounded-xl`, `p-3 p-5`, `emerald-500/30`, `rose-500/30`, `text-destructive` | Bersihkan duplikat; pakai `fc-*`/badge metadata terpusat |
| Medium | Permissions in UI | Semua tombol selalu tampil meski user tidak punya izin | Tidak ada `useCan` di 4 halaman | Gate CTA/aksi dengan `useCan()` seperti transfers |
| Medium | Status presentation | Badge status tidak memakai pola dot + label yang sama antar halaman | `STATUS_STYLES` disalin di Index & Show; Show tanpa dot | Satukan di `shared.tsx` mengikuti `STATUS_META` transfers |
| Medium | Typography | Label/badge uppercase kecil dan campuran ukuran tidak konsisten dengan v4; teks pagination mengandung mojibake `â€“` | `Index.tsx:615`, badge uppercase | Pakai skala 12/13/14px v4, perbaiki en dash |
| Low | Icon tiles | `p-5` pada container ikon kecil membuat padding berlebihan; ukuran ikon tidak konsisten | `Index.tsx:266,395`; `Show.tsx:140` | Reuse ukuran tile v4 40–48px |

### 4.2 UI/UX Pro Max — temuan UX, interaksi, aksesibilitas

| Severity | Area | Temuan | Rekomendasi |
| --- | --- | --- | --- |
| High | Destructive action safety | Approve mengubah aset menjadi `DISPOSED` (tidak ada jalur undo di UI), tetapi langsung dieksekusi dari ikon kecil | Dialog konfirmasi menjelaskan konsekuensi; tombol aksi berlabel |
| High | Error recovery | Error validasi hanya muncul inline di bawah field; tidak ada ringkasan error di atas form, tidak ada fokus ke field invalid | Error summary `role="alert"` + link/fokus ke field, `aria-invalid`, `aria-describedby` |
| Medium | Permission feedback | Pengguna bisa melihat/menekan aksi yang akan berujung 403 | Sembunyikan/disable aksi berdasarkan izin; jangan andalkan error server saja |
| Medium | Status accessibility | Status hanya badge teks/warna tanpa penanda bentuk yang konsisten | Dot/ikon + label teks; jangan pernah warna sebagai satu-satunya kanal |
| Medium | Navigation & density | 4 aksi ikon berdampingan di kartu Index sulit ditemukan dan rawan salah klik, terutama di mobile | Tabel desktop dengan aksi tersusun; kartu mobile dengan tombol berlabel |
| Medium | Feedback / duplicate toast | Halaman memanggil `toast.success` lokal sementara server juga mengirim flash toast | Pilih satu sumber feedback (utamakan flash server) atau verifikasi deduplikasi |
| Medium | Bulk selection clarity | Label "Pilih semua pending" ambigu karena hanya memilih baris pending di halaman aktif | Label "Pilih semua pending di halaman ini" |
| Medium | Empty states | Satu empty state dipakai untuk "belum ada data" dan "filter kosong"; CTA selalu muncul | Pisahkan copy + aksi: CTA buat (jika boleh) vs reset filter |
| Low | Form usability | Textarea alasan tanpa batas karakter terlihat (`max 1000`); tanggal tidak dapat dibersihkan dengan jelas | Tampilkan counter `0/1000`; sediakan tombol reset tanggal atau biarkan native clear |
| Low | Processing states | Beberapa aksi belum menonaktifkan tombol selama request; `isProcessing` global membuat overlay seluruh halaman | Disable kontrol relevan + spinner tombol; hindari overlay ganda bila memungkinkan |

---

## 5. Prinsip Desain Target & Non-Goals

### Prinsip

- **Operate mode:** utamakan kejelasan data, status, dan tindakan; tanpa dekorasi baru.
- **Konsisten dengan v4:** pakai shell, spacing, summary card, badge, tabel, kartu mobile, dan dialog dari pola `asset-transfers`.
- **Aman untuk aksi ireversibel:** approve/reject/delete selalu dikonfirmasi dan menjelaskan akibatnya.
- **Permission-aware:** UI mencerminkan izin `asset.disposal.*`; server tetap menjadi otoritas akhir.
- **Mobile-first fallback:** tabel desktop diganti kartu mobile yang tetap bisa memilih, melihat status, dan menjalankan aksi.
- **Tidak mengubah perilaku bisnis:** status transition, aturan aset aktif, riwayat aset, route, validasi, dan pesan server dipertahankan.

### Non-goals

- Tidak menambah alur/status baru (misalnya pembatalan approval).
- Tidak membuat komponen global baru di `components/ui` jika komponen yang ada cukup.
- Tidak mengubah backend `AssetTransferController` atau halaman `asset-transfers` yang sedang memiliki perubahan working tree.
- Tidak menambah dokumentasi/fitur di luar scope halaman disposal.

---

## 6. Rencana File & Batas Reuse

### File yang diubah

| File | Perubahan |
| --- | --- |
| `resources/js/pages/asset-disposals/shared.tsx` (baru) | Tipe `DisposalRecord`, `AssetOption`, `Pagination`, `Filters`, `DisposalStats`; metadata status (`label`, `full`, `className`, `dot`); helper `formatDate`, `formatDateTime`, `formatNumber`, `assetName`, `assetCode`, `statusMeta` |
| `resources/js/pages/asset-disposals/Index.tsx` | Redesign list v4: summary cards, status tabs, toolbar, tabel desktop, kartu mobile, permission gates, dialog aksi, empty state, pagination |
| `resources/js/pages/asset-disposals/Create.tsx` | Form 2 kolom v4, section bernomor, preview aset terpilih, error summary, counter alasan, submit state, route dengan tenant |
| `resources/js/pages/asset-disposals/Edit.tsx` | Form 2 kolom v4, prefill tanggal aman untuk input date, merge opsi aset saat ini bila tidak ada di daftar eligible, error summary, status/notice pending |
| `resources/js/pages/asset-disposals/Show.tsx` | Detail 2 kolom v4, header/status badge konsisten, action bar permission-gated, dialog konfirmasi approve/reject/delete, tampilan read-only untuk non-pending |
| `app/Http/Controllers/AssetDisposalController.php` | Tambah prop `stats` di `index()`; eager-load `asset.item:id,name,code` di index/show/edit; tidak mengubah aturan bisnis |
| `tests/Feature/AssetDisposalTest.php` | Tambah assertion `stats` (global per tenant, mengabaikan filter) dan payload `asset.item.name`; regresi perilaku lama tetap dijalankan |

### Batas reuse

- **Reuse komponen UI yang ada:** `Button`, `Dialog*`, `Input`, `Textarea`, `Label`, `Select*`, `Table*`, `Spinner`, `useCan`, `useIsProcessing`, `sonner`/flash toast.
- **Tidak** mengimpor `asset-transfers/shared.tsx` lintas fitur; buat `shared.tsx` lokal dengan pola serupa agar disposal mandiri dan tidak mengkopel fitur.
- **Tidak** menambah dependency baru.

---

## 7. Kontrak Data & Perubahan Backend Aditif

### 7.1 `index()` — tambah `stats`

Bentuk prop:

```ts
type DisposalStats = {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
};
```

- Dihitung dari seluruh disposal tenant aktif (scoped tenant yang sama dengan query list, `whereHas('asset', tenant)`), **bukan** dari hasil pencarian/filter status.
- Semantik sama dengan `stats` pada `AssetTransferController::index()`.
- Tetap kirim `disposals` dan `filters` seperti sekarang; pencarian/filter/pagination tidak berubah.
- Query list tetap hanya mengambil data tenant aktif.

### 7.2 Payload aset untuk tampilan nama

- UI tidak boleh lagi bergantung pada `nama_asset` yang tidak ada.
- `index()`: eager-load `asset:id,kode_asset,item_id` + `asset.item:id,name,code` (atau select yang setara) sehingga UI bisa menampilkan `asset.item?.name ?? asset.kode_asset ?? 'Aset'`.
- `show()`: sudah memuat `asset.item:id,name,code`; pertahankan dan pastikan tipe UI memakainya.
- `edit()`: sudah memuat `asset.item`; tambahkan `created_at`, status, dan field yang diperlukan UI bila belum tersedia otomatis dari model.
- `create()`: `assets` sudah memuat `item:id,name,code`; UI menampilkan `asset.item?.name` + `asset.kode_asset ?? asset.item?.code`.

### 7.3 Perbaikan kontrak kecil di frontend

- Route Wayfinder wajib memakai argumen yang diketik, misalnya `indexRoute.url({ tenant: tenantCode })`, `showRoute.url({ tenant: tenantCode, disposal: id })`, `storeRoute.url({ tenant: tenantCode })`, `updateRoute.url({ tenant: tenantCode, disposal: id })`, `destroy.url({ tenant: tenantCode, disposal: id })`, `approve.url({ tenant: tenantCode, disposal: id })`, `reject.url({ tenant: tenantCode, disposal: id })`, `bulk.url({ tenant: tenantCode })`. Ambil `tenant.code` dari shared props seperti halaman transfers.
- Untuk input `<input type="date">` di Edit, normalisasi nilai awal ke `YYYY-MM-DD` dari string tanggal server (mis. `disposal_date.slice(0, 10)`), karena cast `date` dapat terserialisasi sebagai ISO datetime.
- Opsi aset di Edit: jika `disposal.asset` tidak ada dalam daftar `assets` eligible (misalnya status aset berubah setelah pengajuan), gabungkan opsi aset saat ini ke daftar pilihan dengan penanda `(saat ini)` agar select tetap menampilkan nilai tersimpan. Aturan validasi backend tidak diubah.

### 7.4 Yang tidak berubah

- `Gate::authorize` di semua action.
- Aturan hanya aset `ACTIVE` yang bisa diajukan.
- Approve hanya mengubah aset menjadi `DISPOSED` bila aset masih `ACTIVE`.
- Reject mengubah status disposal menjadi `REJECTED`.
- Destroy/bulk hanya untuk status `PENDING`.
- Semua pencatatan `RecordAssetHistoryAction`.
- Route, nama route, request validation, pesan flash server.

---

## 8. Spesifikasi Halaman

### 8.1 Index — Daftar Penghapusan Aset

**Tujuan:** pengguna bisa memindai pengajuan, memfilter status, memilih pending untuk aksi massal, dan menjalankan keputusan dengan aman.

**Layout desktop/tablet:**

1. Shell `max-w-[1440px]` dengan padding dan jarak sesuai `asset-transfers/Index.tsx`.
2. Header:
   - ikon tile + judul `Penghapusan Aset` + subjudul singkat;
   - CTA `Ajukan Penghapusan` hanya tampil jika `can('asset.disposal.create')`.
3. **4 summary cards** (grid responsif, mis. 2 kolom mobile, 4 kolom desktop):
   - Total Pengajuan;
   - Menunggu (`pending`);
   - Disetujui (`approved`);
   - Ditolak (`rejected`);
   - angka `tabular-nums`, ikon, tone mengikuti palet `fc-*` (sky/amber/green/red).
4. Toolbar:
   - **Status tabs** dengan hitungan: `Semua`, `Menunggu`, `Disetujui`, `Ditolak` — menggantikan `Select` status yang duplikatif karena hanya ada satu dimensi filter status. Di mobile, tabs dapat di-scroll horizontal.
   - Input pencarian dengan ikon dan tombol clear, debounce 350ms, `aria-label` untuk clear.
   - Tombol reset filter saat filter/search aktif.
5. Aksi massal (hanya bila ada baris pending di halaman aktif dan user punya `asset.disposal.delete`):
   - checkbox select-all header tabel / kontrol pilih semua di mobile;
   - label jelas: `Pilih semua pending di halaman ini`;
   - tombol `Hapus N` membuka dialog konfirmasi.
6. **Tabel desktop** (`Table`):
   - checkbox (hanya baris pending);
   - Aset: nama (`asset.item?.name`) + kode aset (monospace);
   - Alasan: clamp/truncate dengan `title` untuk teks penuh;
   - Tanggal Penghapusan;
   - Diajukan Oleh;
   - Status badge dot + label;
   - Aksi.
   - Aksi baris:
     - `Detail` selalu;
     - jika pending + `can('asset.disposal.edit')`: `Edit`, `Setujui`, `Tolak`;
     - jika pending + `can('asset.disposal.delete')`: `Hapus`.
   - Di ruang sempit, tombol ikon boleh dipakai asalkan memiliki `aria-label` dan `title`; jangan menumpuk 4 ikon tanpa konteks. Utamakan label teks pada layar lebar.
7. **Kartu mobile** (`< lg`): setiap disposal menjadi kartu dengan:
   - checkbox pending + nama/kode aset;
   - badge status (dot + label) dan tanggal;
   - alasan (clamp 2 baris);
   - pengaju;
   - tombol aksi berlabel dalam baris/wrap yang nyaman disentuh (minimal area sentuh 40–44px), tidak hanya ikon.
8. **Empty state kontekstual:**
   - tanpa data & tanpa filter: pesan "Belum ada pengajuan penghapusan" + CTA `Ajukan Penghapusan` hanya bila boleh membuat;
   - dengan search/filter aktif: "Tidak ada pengajuan yang cocok" + tombol `Reset filter`.
9. **Pagination footer** mengikuti pola `asset-transfers/Index.tsx` (`pageWindow`, tombol prev/next, nomor halaman, ringkasan `Menampilkan X–Y dari Z`) dan link query string dipertahankan.
10. **Loading state:** pertahankan indikator proses yang halus; tombol/aksi dinonaktifkan saat request berjalan, tanpa memblokir seluruh halaman dengan overlay ganda.

**Dialog konfirmasi:**

| Aksi | Judul | Isi utama | Tombol |
| --- | --- | --- | --- |
| Setujui | `Setujui penghapusan aset?` | Menjelaskan aset akan ditandai `Dihapus (DSP)` dan keputusan tidak dapat dibatalkan dari UI | `Batal` / `Setujui` |
| Tolak | `Tolak pengajuan penghapusan?` | Menjelaskan status menjadi `Ditolak` dan aset tidak dihapus | `Batal` / `Tolak` (tone destruktif/error) |
| Hapus | `Hapus pengajuan penghapusan?` | Menjelaskan pengajuan pending dihapus permanen | `Batal` / `Hapus` |
| Hapus massal | `Hapus N pengajuan pending?` | Menyebut jumlah dan bahwa hanya pengajuan pending yang terhapus | `Batal` / `Hapus N` |

Semua dialog: disable tombol saat request, tampilkan `Spinner` di tombol aksi, tutup hanya setelah sukses, dan fokus kembali ke pemicu.

### 8.2 Create — Ajukan Penghapusan Aset

**Tujuan:** membuat pengajuan dengan data aset, alasan, dan tanggal yang jelas serta error yang mudah diperbaiki.

**Layout:**

- Shell `max-w-[1440px]`, header dengan tombol kembali/breadcrumb `Daftar Penghapusan / Ajukan Penghapusan`, judul, dan subjudul.
- Grid 2 kolom `xl:grid-cols-[minmax(0,1fr)_340px]`, aside sticky di `xl:top-24`, konsisten dengan `asset-transfers/Create.tsx`.

**Kolom utama (form):**

1. **Section 1 — Pilih Aset** (ikon/tile bernomor):
   - Select aset dengan label dan `htmlFor`;
   - opsi menampilkan nama item + kode aset;
   - deskripsi singkat bahwa hanya aset aktif tanpa pengajuan pending/approved yang tersedia;
   - jika `assets` kosong: empty state informatif + disable submit (jangan biarkan form yang mustahil disubmit);
   - error inline + border error.
2. **Section 2 — Alasan Penghapusan**:
   - textarea dengan `rows`, `maxLength={1000}`, counter karakter;
   - placeholder contoh yang membantu.
3. **Section 3 — Tanggal Penghapusan**:
   - input date native, opsional, ikon kalender, bisa dikosongkan.
4. Footer form: `Batal` (Link kembali ke index) dan `Ajukan` (disabled saat `isProcessing || processing`).

**Aside — Ringkasan Pengajuan:**

- Preview aset terpilih (nama, kode, tipe item jika ada) atau empty hint "Pilih aset untuk melihat ringkasan".
- Status pengajuan awal `Menunggu`.
- Catatan konsekuensi: setelah disetujui, aset ditandai `Dihapus (DSP)`.
- Daftar singkat kelengkapan field (aset terpilih / alasan / tanggal) bila berguna; jangan menambah data backend baru.

**Validasi & error:**

- Ringkasan error di atas form (`role="alert"`) bila `Object.keys(errors).length > 0`, dengan tautan/anchors ke field.
- Field invalid: `aria-invalid`, `aria-describedby` ke id error, focus ke field invalid pertama setelah gagal submit (atau saat error summary dirender).
- `onError` tidak menampilkan toast generik "Gagal mengajukan" untuk error validasi; tampilkan error summary. Toast error hanya untuk kegagalan jaringan/server non-validasi bila terdeteksi.
- Submit memakai `post(storeRoute.url({ tenant: tenantCode }))`; sukses mengandalkan redirect + flash toast server (hindari toast lokal ganda).
- `preselectedAssetId` dari query tetap dihormati.

**Mobile:**

- Satu kolom; aside diletakkan setelah form atau ringkasan ringkas di atas; tombol submit mudah dijangkau.

### 8.3 Edit — Edit Pengajuan Penghapusan

**Tujuan:** memperbarui pengajuan pending dengan pola yang sama seperti Create, tanpa membingungkan bila status sudah tidak pending.

**Layout & isi:**

- Shell/header sama dengan Create; judul `Edit Pengajuan Penghapusan`, badge `#id`, tombol kembali ke daftar.
- Grid 2 kolom + aside ringkasan seperti Create.
- Section bernomor sama (Aset, Alasan, Tanggal), nilai awal:
  - `asset_id` dari `disposal.asset.id`;
  - `reason` dari `disposal.reason ?? ''`;
  - `disposal_date` dinormalisasi `YYYY-MM-DD` untuk input date.
- Daftar aset eligible dari controller; bila aset saat ini tidak ada di daftar, gabungkan opsi aset saat ini berlabel `(saat ini)` agar select tidak kosong.
- Aside menampilkan badge status `Menunggu`, ringkasan aset, dan catatan bahwa hanya pengajuan menunggu yang dapat diedit.
- Non-pending guard tetap di backend (redirect + flash error). UI tidak perlu menambah jalur edit untuk status lain.
- Error summary + inline errors + fokus field invalid sama seperti Create.
- Submit `patch(updateRoute.url({ tenant: tenantCode, disposal: disposal.id }))`; disable saat processing; andalkan flash toast server.

### 8.4 Show — Detail Penghapusan Aset

**Tujuan:** memahami detail pengajuan, status, dan keputusan yang mungkin, dengan aksi aman dan jelas.

**Layout:**

- Shell `max-w-[1440px]`, breadcrumb/kembali ke daftar, header dengan judul `Detail Penghapusan`, metadata `#id · kode aset`, dan badge status dot + label.
- Grid utama `xl:grid-cols-[minmax(0,1fr)_340px]`.

**Kolom utama:**

1. **Kartu Aset:**
   - ikon aset, nama (`asset.item?.name`), kode aset monospace, serial number bila ada;
   - badge status pengajuan.
2. **Kartu Informasi Penghapusan:**
   - grid field konsisten (`InfoField`-style atau kartu field): Alasan, Tanggal Penghapusan, Diajukan Oleh, Tanggal Pengajuan;
   - format tanggal konsisten `id-ID`;
   - alasan `whitespace-pre-wrap`, fallback `Tidak ada alasan.`.
3. **Action bar / area aksi:**
   - hanya untuk status `pending`;
   - `Setujui` dan `Tolak` hanya jika `can('asset.disposal.edit')`;
   - `Edit` hanya jika `can('asset.disposal.edit')`;
   - `Hapus` hanya jika `can('asset.disposal.delete')`;
   - tombol berlabel teks + ikon (bukan ikon-only untuk aksi utama); di mobile menjadi action bar wrap/sticky bawah yang nyaman;
   - di desktop ditempatkan di header atau kartu aksi yang konsisten, tidak duplikatif dengan tombol di dalam kartu.
4. **Status non-pending:**
   - tidak ada tombol mutasi;
   - tampilkan pesan read-only singkat: pengajuan `Disetujui` / `Ditolak` sudah final dan tidak dapat diubah.

**Aside sticky:**

- Kartu ringkasan status: status saat ini + penjelasan singkat konsekuensinya.
- Untuk pending: penjelasan bahwa `Setujui` menandai aset `Dihapus (DSP)` dan tidak dapat dibatalkan dari UI, sedangkan `Tolak` mengembalikan keputusan tanpa menghapus aset.
- Metadata pengajuan yang relevan (`Diajukan`, `Tanggal rencana`) tanpa query tambahan.

**Dialog konfirmasi:**

- Approve, reject, dan delete memakai dialog yang sama maknanya dengan Index (copy disesuaikan konteks detail).
- Delete sukses mengarahkan kembali ke index; approve/reject sukses memperbarui halaman dengan flash toast server.
- Semua tombol dialog disabled saat proses, dengan spinner.

---

## 9. Pola Status, Warna, dan Copy

### Status metadata terpusat (`shared.tsx`)

| Status | Label | Badge |
| --- | --- | --- |
| `pending` | Menunggu | `bg-fc-amber-tint text-fc-amber-deep`, dot `bg-fc-amber-deep` |
| `approved` | Disetujui | `bg-fc-green-tint text-fc-green-ink`, dot `bg-fc-green-ink` |
| `rejected` | Ditolak | `bg-fc-red-tint text-fc-red-ink`, dot `bg-fc-red-ink` |

- Badge selalu berisi dot/ikon + label teks; warna bukan satu-satunya pembeda.
- Tone tombol:
  - `Setujui`: primary/outline sesuai konteks, bukan warna hardcoded `emerald`/`rose`;
  - `Tolak` dan `Hapus`: tone destruktif (`destructive`/token red) dan hanya di dialog konfirmasi untuk aksi ireversibel;
  - aksi netral (`Detail`, `Edit`, `Batal`) memakai varian standar.

### Copy utama yang disarankan

- Halaman: `Penghapusan Aset`; subjudul: `Ajukan dan pantau penghapusan aset organisasi.`
- CTA: `Ajukan Penghapusan`
- Tabs: `Semua`, `Menunggu`, `Disetujui`, `Ditolak`
- Empty awal: `Belum ada pengajuan penghapusan` / `Ajukan penghapusan aset pertama untuk mulai mencatatnya.`
- Empty filter: `Tidak ada pengajuan yang cocok` / `Ubah kata kunci atau reset filter untuk melihat daftar lengkap.`
- Konfirmasi approve: `Setujui penghapusan aset?` / `Aset akan ditandai Dihapus (DSP). Keputusan ini tidak dapat dibatalkan dari halaman ini.`
- Konfirmasi reject: `Tolak pengajuan penghapusan?` / `Pengajuan akan ditandai Ditolak dan aset tidak dihapus.`
- Konfirmasi delete: `Hapus pengajuan penghapusan?` / `Pengajuan pending akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`

---

## 10. Checklist Aksesibilitas & Responsif

- [ ] Semua input punya `<Label htmlFor>` dan id yang cocok.
- [ ] Error summary `role="alert"` + tautan ke field; field invalid punya `aria-invalid` dan `aria-describedby`.
- [ ] Semua tombol ikon punya `aria-label` (dan `title` bila perlu); tidak ada ikon tanpa nama yang dapat diakses.
- [ ] Tidak ada `Link` yang membungkus `Button` (nested interactive); gunakan `asChild`/styled link atau navigasi via router.
- [ ] Fokus terlihat (`focus-visible:ring`) pada seluruh kontrol dan item tabs.
- [ ] Dialog shadcn mempertahankan focus trap, Escape, dan pengembalian fokus.
- [ ] Status badge memiliki teks dan dot/ikon; tidak mengandalkan warna saja.
- [ ] Kontras teks memenuhi minimal WCAG AA pada light/dark mode.
- [ ] Target sentuh mobile minimal ~40–44px.
- [ ] Tabel desktop memiliki overflow/scroll yang aman; di breakpoint mobile beralih ke kartu, bukan tabel terpotong.
- [ ] Tabs dapat diakses keyboard dan memiliki state aktif yang jelas (`aria-current`/role tab yang sesuai pola yang ada).
- [ ] Teks panjang (alasan, nama aset) truncate/clamp dengan akses ke teks penuh (`title` atau detail).
- [ ] Motion/transisi halus dan tidak mengganggu; hormati preferensi reduced motion bila ada animasi.

---

## 11. Urutan Implementasi yang Disarankan

1. **Shared module** — buat `asset-disposals/shared.tsx` (tipe, `STATUS_META`, helper format/tanggal/nama/kode).
2. **Backend aditif** — tambah `stats` di `AssetDisposalController::index()` dan lengkapi eager-load `asset.item` di index/show/edit; pastikan query tenant scoping.
3. **Index** — bangun ulang layout v4, summary cards, status tabs, toolbar, tabel desktop, kartu mobile, permission gates, dialog konfirmasi, pagination, empty states.
4. **Create** — form 2 kolom + aside, error summary/fokus, counter, empty assets state, route tenant yang benar.
5. **Edit** — form 2 kolom, prefill tanggal aman, merge opsi aset saat ini, error summary/fokus.
6. **Show** — detail 2 kolom, badge/status konsisten, action bar permission-gated, dialog konfirmasi, read-only non-pending.
7. **Bersihkan** kelas duplikat, toast ganda, dan error tipe route.
8. **Tes** — perbarui `AssetDisposalTest` dan jalankan verifikasi.

Setiap tahap harus menjaga build/type-check tetap hijau; jangan menyentuh file `asset-transfers` yang sedang dirty.

---

## 12. Rencana Pengujian & Verifikasi

### Tes backend (`tests/Feature/AssetDisposalTest.php`)

Tambahkan/perbarui:

1. **Index `stats` per tenant:**
   - buat disposal dengan status pending/approved/rejected di tenant aktif dan disposal tenant lain;
   - assert `stats.total`, `stats.pending`, `stats.approved`, `stats.rejected` hanya menghitung tenant aktif;
   - assert `stats` tidak berubah ketika request memakai `search` atau `status` (global per tenant), sementara `disposals.total` mengikuti filter.
2. **Payload aset:**
   - assert item index mengekspos `asset.item.name` (atau struktur yang dipilih) sehingga UI bisa menampilkan nama aset.
3. **Regresi yang sudah ada tetap lulus:**
   - permission view/create/edit/delete;
   - hanya aset aktif yang bisa diajukan;
   - pagination, search (kode, nama item, alasan), filter status;
   - tenant isolation;
   - create/update/delete pending-only, approve/reject, bulk delete, guest redirect.

### Verifikasi frontend

Jalankan setelah implementasi (tidak dijalankan pada tahap perencanaan ini):

- `npx tsc --noEmit` — pastikan tidak ada error baru di `resources/js/pages/asset-disposals/*`; error lama di luar scope (mis. `asset-classification.tsx`) dicatat terpisah.
- `npm run lint:check` / `npm run format:check` sesuai pola proyek (atau `composer` script terkait bila tersedia).
- `php artisan test --compact tests/Feature/AssetDisposalTest.php` (dan suite terkait jika ada perubahan controller).
- `vendor/bin/pint --dirty --format agent` bila file PHP diubah.
- `graphify update .` setelah perubahan kode sesuai aturan proyek.

### Verifikasi manual/visual

- Desktop ≥1280px: Index tabel + summary cards; Create/Edit 2 kolom; Show 2 kolom.
- Tablet/mobile: kartu Index, tabs scroll, action bar Show, form satu kolom, dialog tidak overflow.
- Semua state: loading, empty awal, empty filter, error validasi, sukses, non-pending Show, user tanpa izin create/edit/delete.
- Keyboard: tab melalui tabs/search/table actions/dialog; focus ring terlihat; Escape menutup dialog; fokus kembali ke pemicu.
- Light & dark mode: badge, border, tombol, error, dan teks kontras.

---

## 13. Keputusan yang Perlu Disetujui Sebelum Implementasi

1. **Menambah prop `stats`** di `AssetDisposalController::index()` untuk summary cards + hitungan tabs. Ini perubahan backend aditif dan perlu update tes.
2. **Status tabs menggantikan dropdown status** di Index (satu dimensi filter), dengan tabs scrollable di mobile — atau tetap pertahankan dropdown status bila ingin perilaku filter yang sama persis. Rekomendasi: tabs.
3. **Dialog konfirmasi untuk Setujui dan Tolak** (dan Hapus yang sudah ada), termasuk copy konsekuensi aset menjadi `Dihapus (DSP)`.
4. **Nama aset diambil dari `asset.item.name`** (bukan accessor `nama_asset` baru), dengan eager-load `asset.item` di controller. Rekomendasi: ikuti relasi yang sudah ada tanpa menambah accessor.
5. **Toast sukses mengandalkan flash toast server** untuk aksi tulis, menghindari toast ganda; konfirmasi apakah ada alasan khusus mempertahankan toast lokal di halaman tertentu.

Setelah disetujui, implementasi dapat dimulai dari langkah 1–8 di atas tanpa mengubah perilaku backend yang sudah teruji.
