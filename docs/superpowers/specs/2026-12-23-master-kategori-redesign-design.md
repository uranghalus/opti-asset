# Desain Redesain Halaman Master Kategori (`/categories`) — FigCraft + Backend

Tanggal: 2026-12-23
Status: disetujui pemilik project (varian frame A, 2026-12-23) — siap implementasi
Pendekatan terpilih: **A — FigCraft Master Item penuh, termasuk backend pendukungnya**

## Maksud dan alasan

Halaman `/categories` (menu "Kategori", `resources/js/pages/categories/Index.tsx`
+ `CategoryController`) adalah satu-satunya halaman master data yang masih
memakai gaya glassmorphism lama: `VibrantBackground`, `glass-panel`/`glass-card`,
`backdrop-blur-xl`, tile gradient amber/emerald/sky, hover-lift, dan warna accents
yang dipilih berdasarkan `index % 3`. Gaya ini melanggar `DESIGN.md` (No-Glass
Rule, Structural Shadow Rule, token) dan tidak sejalan dengan shell FigCraft
maupun halaman **Master Item Aset** (`FR-03`) yang sudah dimigrasikan.

Audit UX (`ui-ux-pro-max`) dan audit UI (`impeccable`, skor 7/20) menemukan
masalah utama: pelanggaran No-Glass, dua `h1` (header shell + konten), touch
target 28–40px, input pencarian tanpa accessible name, error form tidak
terhubung ke field, seleksi bulk yang tetap tersimpan saat filter/halaman
berubah, tidak ada info jumlah item pemakai kategori padahal FK
`items.category_id` bersifat `nullOnDelete`, mojibake (`Aâ€“Z`, `â€“`), N+1
`Category::chainFor()` per baris, dan tidak ada statistik/filter level/golongan.

Tujuan redesain: menjadikan Master Kategori **indeks katalog operasional** yang
tenang dan konsisten dengan FigCraft Master Item, dengan data nyata dari server
(statistik, usage count, filter) tanpa mengubah perilaku bisnis yang sudah ada.

## Sumber acuan visual

Tidak ada frame khusus "Master Kategori" di `opti-asset.figcraft`. Bahasa visual
mengacu pada:

- Frame `27072` "Opti-Asset — Master Item Aset Desktop (1440px)" dan `27823`
  mobile (390px): susunan page intro + 4 kartu ringkasan → panel katalog
  (judul panel + pill filter → filter bar → tabel/cards → paginasi) → bulk bar.
- Frame `16423`/`17582` "Klasifikasi & Master Item" untuk pola jalur
  klasifikasi, chip group, dan tile tone.
- `DESIGN.md` bagian Dashboard FigCraft (v4.x), Data Aset (v4.2), No-Glass
  Rule, Code Face Rule, touch 44px, dark-mode parity, copy Bahasa Indonesia.

## Tujuan

1. Migrasi visual penuh Master Kategori ke token `fc-*`, Plus Jakarta Sans untuk
   judul/angka, Inter untuk UI, mono + `tabular-nums` untuk kode/angka, border
   1px + `shadow-fc`, tanpa glass/gradient dekoratif/hover-lift.
2. Integrasi header halaman dengan sistem header shell (`usePageHeader`) seperti
   Master Item; judul halaman mobile tampil di konten, satu `h1` per viewport.
3. Menampilkan data operasional nyata dari server: 4 kartu ringkasan, jumlah item
   pemakai per kategori (dengan tautan ke `/items?category=<id>`), filter level
   klasifikasi, filter golongan, filter status pemakaian, sort, dan `per_page`.
4. Memperbaiki aksesibilitas (label, `aria-describedby`, `role="alert"`,
   `aria-busy`/live region, touch target 44px, fokus terlihat, kontras light/dark)
   dan menghapus bug mojibake.
5. Menghapus risiko bulk delete tersembunyi: seleksi hanya untuk baris yang
   tampil dan dibersihkan saat filter/halaman/pencarian berubah; dialog hapus
   menyebut jumlah item terdampak.
6. Menghilangkan N+1 query pada serialisasi `chain` dan memvalidasi parameter
   query dengan aman.

## Non-goals dan anti-goals

- Tidak mengubah shell, sidebar, route, nama menu, atau gate permission
  (`asset.category.view/create/edit/delete`).
- Tidak membuat migrasi database baru: `item_count` dihitung dari relasi
  `Category::items()`; statistik agregat dari tabel yang ada.
- Tidak mengubah aturan bisnis: `GenerateCategoriesFromClassificationsAction`
  tetap idempoten, kode otomatis dari level terdalam tetap, `destroy` kategori
  tetap men-null-kan `items.category_id` (bukan memblokir hapus), validasi
  klasifikasi tenant tetap.
- Tidak mengubah nama prop yang sudah dikonsumsi test/komponen existing:
  `categories`, `groups`, `optionCategories`, `optionClusters`,
  `optionSubClusters`, `filters` dipertahankan; prop baru hanya ditambahkan.
- Tidak membuat frame FigCraft baru atau data mock; tidak ada tautan/aksi mati.
- Anti-goal: glassmorphism, `backdrop-blur`, gradient dekoratif, hover-lift,
  pill-shaped CTA, warna status untuk dekorasi, angka statistik palsu.

## Pendekatan yang dipertimbangkan

- **A. FigCraft Master Item penuh + backend pendukungnya (dipilih).** Migrasi
  visual penuh mengikuti komposisi Master Item, ditambah statistik, filter
  level/golongan/status, `per_page`, usage count, perbaikan N+1, dan dialogs
  yang dirapikan. Konsisten dengan halaman master lain dan menyelesaikan temuan
  audit; effort sedang–besar.
- **B. Seperti A + penjelajah hierarki klasifikasi di kiri (gaya frame 16423).**
  Lebih ekspresif untuk eksplorasi taksonomi, tetapi menambah kompleksitas
  layout, state, dan query filter subtree; tidak diperlukan untuk daftar
  kategori master yang datar.
- **C. Minimal compliance.** Hanya menghapus glass/gradient, memperbaiki touch
  target, ARIA, header ganda, mojibake, dan N+1; UI tetap grid kartu. Effort
  kecil, tetapi tidak menyelesaikan kesenjangan informasi (usage count, stats,
  filter) dan tetap terasa berbeda dari Master Item.

## Keputusan desain (calls — silakan dikoreksi saat review)

1. **Judul halaman** "Master Kategori"; breadcrumb dan menu sidebar tetap
   "Kategori" (tidak mengubah navigasi). Subjudul header: "Kelola kategori item
   berdasarkan struktur klasifikasi aset."
2. **Tanpa tag requirement pill** di header karena belum ada kode FR resmi untuk
   halaman ini (tidak mengarang `FR-xx`).
3. **Header desktop** lewat `usePageHeader`: judul, subjudul, satu aksi utama
   "Tambah Kategori" (hanya jika `can('asset.category.create')`). Di bawah `lg`,
   halaman merender blok judul mobile sendiri (Plus Jakarta Sans + subjudul) di
   bawah `AppMobileHeader`, dengan tombol primary "Tambah" (≥44px) dan tombol
   outline ikon `Sparkles` 44×44 ber-`aria-label` "Buat dari Klasifikasi".
4. **Aksi "Buat dari Klasifikasi"** (pengganti copy "Generate dari Klasifikasi")
   ditempatkan di header panel katalog desktop sebagai tombol outline (jika
   boleh create), dan di blok judul mobile sebagai tombol ikon 44px.
5. **Halaman memakai `useCan`**: sembunyikan/tombolkan aksi create/generate/edit/
   hapus/bulk sesuai permission; backend Gate tetap sumber kebenaran.
6. **Pemilihan `per_page`** `[8, 16, 32]`, default 8, mengikuti Master Item.
   Nilai query tidak valid jatuh ke 8. Test pagination existing disesuaikan.
7. **Filter status pemakaian** (`used`/`unused`) disertakan agar kartu ringkasan
   "Dipakai Item"/"Belum Dipakai" bisa langsung ditindaklanjuti.
8. **Seleksi bulk** hanya untuk baris halaman aktif; `selected` dibersihkan saat
   filter/pencarian/sort/halaman/per_page berubah dan setelah mutasi sukses.
   Bulk bar menampilkan jumlah kategori + total item terdampak; dialog konfirmasi
   menyebut dampak ke item.
9. **Usage count** per kategori ditautkan ke Master Item terfilter
   (`/items` dengan query `category=<id>`, memakai route Wayfinder tenant items)
   hanya bila `item_count > 0`; jika 0 tampil teks muted non-tautan.
10. **Tone group** ditentukan dari urutan daftar `groups` tenant (deterministik,
    sama seperti halaman Master Item), bukan dari index kartu. Badge level
    memakai gaya netral (ikon + teks level), tidak memakai warna status LOCKED.
11. **Tidak ada tag pill status palsu**; badge/tone hanya untuk data nyata.

## Struktur halaman

Urutan vertikal sama untuk desktop dan mobile (grid berbeda), mengikuti Master
Item:

1. **Page intro**
   - Desktop `lg+`: header sticky shell menampilkan `h1` "Master Kategori",
     subjudul, dan CTA "Tambah Kategori".
   - Mobile/tablet `<lg`: baris judul halaman di konten: judul + subjudul di kiri;
     tombol ikon "Buat dari Klasifikasi" (44px) + primary "Tambah" di kanan.
2. **Kartu ringkasan 2×2 (mobile) / 4 kolom (desktop)** — komponen
   `CategorySummaryCards`, data dari `stats` server, ikon Lucide, nilai
   `font-jakarta` + `tabular-nums`, tone tint FigCraft:
   - Total Kategori (teal)
   - Terhubung Klasifikasi (indigo)
   - Dipakai Item (sky)
   - Belum Dipakai (amber)
3. **Panel katalog** (desktop: section `rounded-[10px] border border-fc-border
   bg-fc-panel p-6`):
   - Baris header: tile ikon + judul "Katalog Kategori Item" + deskripsi singkat;
     di kanan tombol outline "Buat dari Klasifikasi" (desktop).
   - **Pill level klasifikasi** horizontal, wrap/scroll aman tanpa memotong label:
     `Semua (N)`, `Golongan (N)`, `Kategori (N)`, `Cluster (N)`, `Sub Cluster (N)`
     dari `level_counts`; pill aktif `fc-primary` + teks kontras, nonaktif
     `fc-panel`/`fc-border`. Klik mengubah filter `level` (server-side).
   - **Filter bar desktop**: input cari (shortcut `/`, debounce 350ms), select
     Golongan, select Status pemakaian, select Urutan, tombol Reset Filter
     (aktif hanya bila ada filter); semua kontrol ≥44px tinggi target.
   - **Filter mobile**: panel berisi input cari, baris select Golongan + Status,
     tombol "Filter" yang membuka panel lanjutan (Urutan, `per_page`?) atau
     menampilkan semua kontrol; footer menampilkan rentang data + "Reset Filter";
     pill level tetap tersedia di atas panel. (Rincian susunan mengikuti pola
     `ItemMobileFilterPanel`; kontrol lanjutan disembunyikan di balik tombol
     dengan badge jumlah filter aktif.)
4. **Daftar hasil**
   - Desktop `hidden lg:block`: tabel (`overflow-x-auto`, `min-w` cukup) dengan
     kolom: checkbox | Kode (mono `fc-indigo-ink`) | Kategori (tile tone group +
     nama) | Jalur Klasifikasi (rantai `Golongan › Kategori › Cluster › Sub
     Cluster` dengan `title` teks lengkap; fallback "Tanpa klasifikasi") | Level
     (badge netral) | Item (tautan usage count) | Dibuat (format Indonesia) |
     Aksi (Ubah/Hapus pill teks dengan hit area 44px via pseudo-element).
   - Mobile `<lg`: `CategoryMobileCards` berisi kartu per kategori: checkbox 44px,
     tile group, kode mono + badge level, nama (`line-clamp-2` + `title`), jalur
     klasifikasi, footer usage count + Ubah/Hapus; state terpilih memakai border
     `fc-primary/50`.
   - **Empty state** jujur dengan ikon Lucide + pesan + CTA nyata:
     - belum ada kategori: "Belum ada kategori" + CTA "Tambah Kategori" (jika
       boleh create; bila tidak, teks tanpa CTA);
     - filter/pencarian aktif tanpa hasil: "Tidak ada kategori yang cocok" +
       tombol "Reset Filter" (tidak menghapus sort secara implisit tanpa label).
   - **Loading**: indikator "Memuat data..." kecil non-blocking dengan
     `role="status"`/`aria-live="polite"` seperti Master Item (bukan overlay
     `pointer-events-none` yang menutupi seluruh halaman); area hasil memakai
     `aria-busy` saat reload; tombol submit/delete memakai Spinner dengan label
     tetap + disabled.
   - **Paginasi**: footer desktop menampilkan rentang ("Menampilkan X–Y dari Z
     kategori"), select "Baris" (`per_page`), tombol Sebelumnya/Berikutnya dan
     nomor halaman dengan window + ellipsis; mobile paginasi ringkas; semua
     tombol punya hit area ≥44px dan `aria-current="page"`.
5. **Bulk bar** muncul hanya bila `selected.size > 0` dan boleh hapus: sticky
   `bottom-20 md:bottom-4`, menampilkan jumlah kategori dipilih + total item
   terdampak + tombol "Batal" dan "Hapus Terpilih".
6. **Dialogs** (semua opaque `bg-card`, tanpa `backdrop-blur`):
   - **Form Tambah/Edit Kategori**: `sm:max-w-2xl`; callout penjelasan netral
     (`bg-fc-panel` + border `fc-border`, tanpa gradient); 4 select cascade
     (Golongan wajib, Kategori, Cluster, Sub Cluster) dengan label + error;
     preview kode otomatis mono + `tabular-nums`; input Nama Kategori; error
     validasi ditampilkan inline dengan `role="alert"`, `aria-invalid`, dan
     `aria-describedby` (error klasifikasi ditautkan ke grup pemilih
     klasifikasi, bukan hanya di bawah Golongan); tombol Batal/Simpan dengan
     spinner dan label tetap; dialog tidak bisa ditutup saat `form.processing`.
     Cascade, auto-isi nama, dan pembuatan kode tetap seperti sekarang.
   - **Buat Kategori dari Klasifikasi**: penjelasan aturan daun (sub cluster,
     cluster tanpa sub cluster, kategori tanpa cluster, golongan tanpa kategori),
     idempoten, tombol Batal/Buat dengan spinner + label; toast memakai flash
     server yang ada.
   - **Hapus Kategori tunggal**: menyebut nama kategori; jika `item_count > 0`
     menampilkan peringatan jumlah item yang akan kehilangan kategori; tombol
     Hapus disabled + spinner saat proses; tutup otomatis saat sukses.
   - **Hapus Terpilih**: jumlah kategori + total item terdampak; disabled +
     spinner saat proses.
7. **Toast & copy**: semua copy Bahasa Indonesia; ganti "Generate" → "Buat";
   perbaiki mojibake dengan karakter en dash `–` langsung (`Nama (A–Z)`,
   `Menampilkan 1–8`).

## Perubahan backend (`CategoryController`)

Semua query memakai global scope tenant existing (`BelongsToTenant`).

### Props `index`

Prop existing dipertahankan (`categories`, `groups`, `optionCategories`,
`optionClusters`, `optionSubClusters`, `filters`), ditambah:

```php
'stats' => [
    'total_categories' => int,       // semua kategori tenant
    'linked_classification' => int,  // classification_type & classification_id tidak null
    'used_categories' => int,        // memiliki minimal 1 item (items.category_id)
    'unused_categories' => int,      // tidak memiliki item
    'linked_items' => int,           // total item tenant yang category_id-nya terisi
],
'level_counts' => [
    'all' => int,
    'GROUP' => int,
    'CATEGORY' => int,
    'CLUSTER' => int,
    'SUBCLUSTER' => int,
],
// filters bertambah:
'filters' => [
    'search' => string,
    'sort' => string,
    'level' => string,       // '' | GROUP | CATEGORY | CLUSTER | SUBCLUSTER
    'group' => string,       // '' | id AssetGroup tenant
    'status' => string,      // '' | used | unused
    'per_page' => int,
],
```

- `stats` dihitung dari seluruh kategori tenant (tidak terpengaruh filter),
  setara `stats` Master Item.
- `level_counts` dihitung dengan predikat `search + group + status` yang sama
  dengan hasil filter (sebelum filter `level`), sehingga angka pill selalu
  konsisten dengan hasil saat pill dipilih.
- `groups` tetap daftar opsi klasifikasi (dipakai form cascade dan select
  Golongan), diurutkan `sort_order` lalu `name`; `optionCategories`,
  `optionClusters`, `optionSubClusters` tetap.

### Serialisasi kategori

- Tiap item `categories.data.*` mempertahankan field existing (`id`, `name`,
  `code`, `classification_type`, `classification_id`, `chain`, `created_at`)
  dan menambah `item_count` (integer, dari `withCount('items')`).
- `chain` dibangun **in-memory** dari peta klasifikasi yang dimuat sekali per
  request (groups, categories, clusters, subclusters keyed by id) — bukan
  memanggil `Category::chainFor()` per baris. Bentuk output `chain` sama persis
  (`level`, `id`, `code`, `name`). `Category::chainFor()` tetap dipertahankan
  untuk pemanggil lain (Generate action, test model).
- `groups` for filter dapat memakai peta yang sama bila memungkinkan.

### Query filter & sort

- `search`: trim; cari `name` atau `code` (perilaku existing dipertahankan).
- `level`: validasi terhadap nilai `ClassificationLevel`; nilai asing diabaikan.
- `group`: id group tenant (dari daftar `AssetGroup` tenant); nilai asing
  diabaikan. Filter mencocokkan kategori yang node klasifikasinya (level apa pun)
  berada di bawah group tersebut, memakai peta klasifikasi in-memory:
  - `GROUP`: `classification_id = groupId`
  - `CATEGORY`: `classification_id IN kategori milik group`
  - `CLUSTER`: `classification_id IN cluster di bawah group`
  - `SUBCLUSTER`: `classification_id IN sub cluster di bawah group`
  Digabung sebagai satu `where(function)` dengan `orWhere` per level;
  kategori tanpa klasifikasi tidak ikut saat filter group aktif.
- `status`: `used` → `whereHas('items')`; `unused` → `whereDoesntHave('items')`;
  nilai asing diabaikan.
- `sort`: whitelist existing (`''`, `name`, `-name`, `code`, `-code`), fallback
  `created_at desc`.
- `per_page`: hanya `[8, 16, 32]`; selain itu 8.
- Paginasi tetap `->withQueryString()`.

### Route/aksi tulis

Tidak berubah: `generate`, `store`, `update`, `destroy`, `destroyBulk` tetap
dengan Gate, validasi, dan flash existing. Respons redirect `back()` tetap.

### Komponen/berkas frontend

- Tulis ulang `resources/js/pages/categories/Index.tsx` mengikuti pola
  `resources/js/pages/items/Index.tsx`.
- Komponen baru di `resources/js/pages/categories/components/`:
  - `types.ts` (tipe record, stats, level counts, filters, props, konstanta
    `CATALOG_PARTIAL_PROPS`)
  - `category-tokens.ts` (label level, opsi sort/status/per_page, tone map,
    helper tanggal/angka, `compactHitArea`)
  - `category-summary-cards.tsx`
  - `category-filters.tsx` (pills level, filter bar desktop, panel filter mobile,
    input cari dengan shortcut `/`)
  - `category-badges.tsx` (group tile, badge level, usage link/pill)
  - `category-table.tsx`
  - `category-mobile-cards.tsx`
  - `category-pagination.tsx` (window halaman + ellipsis)
  - `category-dialogs.tsx` (form, buat dari klasifikasi, hapus, hapus terpilih)
- Interaksi filter memakai partial reload Inertia dengan `only:
  CATALOG_PARTIAL_PROPS = ['categories', 'stats', 'level_counts', 'groups',
  'filters']`; `preserveState`, `preserveScroll`, `replace` untuk filter/sort/
  halaman; state lokal disinkronkan dari prop `filters` (pola `prevFilters`).
- Shortcut `/` dan debounce 350ms dipertahankan; bersihkan timer saat unmount
  dan saat reload.

## Aksesibilitas & tema

- Satu `h1` per viewport: desktop memakai `h1` header shell; mobile memakai `h1`
  di konten, keduanya tidak tampil bersamaan (`lg:` / `lg:hidden`).
- Semua ikon-only button punya `aria-label` Bahasa Indonesia; input cari punya
  `aria-label`; checkbox punya `aria-label`; tabel punya `caption` `sr-only`.
- Hit target minimum 44×44px: wrapper label checkbox, tombol aksi pill dengan
  pseudo-element, tombol paginasi, tombol ikon header mobile, tombol clear
  pencarian (`size-10` minimal / extended hit area).
- Fokus terlihat (`focus-visible:ring-2 ring-fc-primary/40`) di semua kontrol;
  tidak ada `outline-none` tanpa pengganti.
- Semua warna memakai token `fc-*`/shadcn; dark mode paritas (teks di atas
  `fc-primary` memakai `text-white dark:text-fc-canvas`; tint memakai varian
  `-ink`).
- Tidak ada `backdrop-blur`, `glass-*`, gradient dekoratif, glow, atau
  `translate/scale` hover; transisi hanya warna/border/opacity 150–200ms dan
  menghormati `prefers-reduced-motion` (kelas yang sudah ada di CSS).

## Test & verifikasi

- Perbarui `tests/Feature/CategoryTest.php`:
  - `test_index_renders_categories_with_pagination` disesuaikan default 8.
  - Tambah test: `stats` (total, linked, used, unused, linked_items), `level_counts`
    dengan filter search/group/status, filter `level`, filter `group` untuk
    kategori di tiap level, filter `status` used/unused, `per_page` valid/asing,
    `item_count` per kategori, kombinasi filter dengan query string, dan isolasi
    tenant untuk statistik/filter.
  - Pastikan test chain serialization existing tetap lulus (bentuk chain sama).
- Test gate existing `ItemCategoryLocationGateTest` tetap lulus.
- Verifikasi akhir: `vendor/bin/pint --format agent`, `php artisan test --compact
  tests/Feature/CategoryTest.php tests/Feature/ItemCategoryLocationGateTest.php`,
  `npm run types:check`, `npm run lint:check`, `npm run build`, `graphify update .`.
- Verifikasi manual: light/dark, 1440 desktop + 390 mobile, keyboard `/` dan Tab,
  fokus terlihat, target 44px, empty state kosong vs hasil filter, loading state,
  error validasi form, seleksi bulk + dialog, permission tersembunyi.

## Yang diserahkan ke builder

- Penulisan kelas Tailwind detail dan komposisi internal komponen (mengikuti
  komponen `items` yang sudah ada; boleh membuat helper kecil di
  `categories/components/` agar tidak duplikatif).
- Susunan persis panel filter mobile (selama kontrol setara tersedia dan target
  44px terpenuhi).
- Teks mikrocopy pendukung selama makna dan bahasa Indonesia sesuai; pesan sukses
  existing dipertahankan.
- Saran ukuran query tambahan bila perlu, selama kontrak props dan perilaku di
  atas terpenuhi.

## Catatan builder-check

(lihat bagian setelah review reviewer)

### 2026-12-23 (pasca-review, saat pra-implementasi)

- `opti-asset.figcraft` (di-update 15:09) kini **punya** frame khusus
  "Opti-Asset Master Kategori Aset": desktop `28080`, mobile `28590`, plus
  varian alternatif `29867`/`29614`/`28847`/`29357`.
- Varian `28080`/`28590` (panel katalog + pill level + 4 summary cards —
  susunan identik Master Item) **disetujui pemilik project** sebagai acuan;
  struktur di bagian "Struktur halaman" tetap valid apa adanya.
  Varian `29867` (panel hierarki kiri) dicatat sebagai iterasi berikutnya,
  tidak dikerjakan ronde ini.
- Rencana implementasi: `docs/superpowers/plans/2026-12-23-master-kategori-redesign.md`.
