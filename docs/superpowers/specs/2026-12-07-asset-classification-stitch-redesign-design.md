# Desain Redesain Halaman Klasifikasi Aset — mengikuti Stitch "Enterprise Asset Management UI"

Tanggal: 2026-12-07
Status: jawaban builder-check sudah masuk; menunggu persetujuan akhir pemilik project
Pendekatan terpilih: **A — Persis Stitch, termasuk backend pendukungnya**

## Maksud dan alasan

Halaman `asset-classification` dirombak total agar mengikuti persis gaya
screen Stitch project `4579260346870190653`, bukan sekadar memoles tampilan
lama. Bentuk sekarang (tree indentasi + panel detail yang bisa diedit
langsung, form berupa Sheet kanan, 4 kartu statistik per level) digantikan
oleh pola Stitch: **cascading explorer** (kolom per level), **modal tengah**
untuk tambah/edit/hapus, dan tampilan mobile bertumpuk.

Screen sumber (file HTML diambil lewat tool resmi `download_file`; URL
download langsung Stitch mengembalikan 401):

| Screen | Resource name file HTML |
| --- | --- |
| Klasifikasi Aset (Cascading Explorer) | `projects/4579260346870190653/screens/05bb56c071cc479ba21d0f5855d22171/fileEntries/html` |
| Modal Tambah Klasifikasi | `projects/4579260346870190653/files/15499731900625673089` |
| Modal Edit Klasifikasi | `projects/4579260346870190653/screens/39ab3c81f216460a882e52feee54d233/fileEntries/html` |
| Modal Hapus Klasifikasi | `projects/4579260346870190653/screens/82cdb76322d6481795ac9b305bc77bb8/fileEntries/html` |
| Klasifikasi Aset Mobile | `projects/4579260346870190653/screens/fd29a06bbc1c4b58bba4ef10d8d114bf/fileEntries/html` |

Kelas/spacing persis per elemen wajib diekstrak ulang dari file HTML di
atas saat implementasi; dokumen ini mengunci struktur, perilaku, data, dan
keputusan — bukan menyalin seluruh atribut kelas Stitch.

## Tujuan

1. Halaman klasifikasi menjadi cascading explorer desktop + mobile sesuai
   Stitch, dengan modal Tambah/Edit/Hapus di tengah.
2. Semua elemen Stitch berfungsi sungguhan — tidak ada kontrol mati atau
   data palsu. Karena itu field baru yang di Stitch ada tetapi di sistem
   belum ada dibuatkan backend-nya (lihat "Perubahan backend").
3. Perilaku bisnis existing yang benar dipertahankan: tipe klasifikasi
   (Aktiva Tetap/Peralatan) tetap wajib dan mengikuti induk, node tidak
   bisa pindah induk/tipe lewat PATCH, penghapusan men-null-kan FK aset
   (`nullOnDelete` — terverifikasi di migrasi `create_assets_table`)
   sehingga salinan modal hapus Stitch akurat.

## Non-goals dan anti-goals

- Tidak mengubah shell aplikasi (sidebar, topbar, mobile header/bottom
  nav). Screen Stitch menggambar shell sendiri; yang diganti hanya konten
  halaman. Bottom-nav mobile tetap versi aplikasi (Beranda, Aset, Scan,
  Aktivitas, Lainnya), bukan versi Stitch (…Mutasi…).
- Tidak mengubah `GenerateAssetCodeAction`: field Prefix Kode Aset hanya
  disimpan dan ditampilkan pada redesign ini; belum dipakai untuk
  penomoran kode aset. (Keputusan saya — silakan koreksi.)
- Endpoint backend lama (reorder, impor, ekspor tidak ada di backend,
  hapus massal) **tidak dihapus**; yang dihapus hanya UI-nya di halaman
  ini. Route dan controller di luar kebutuhan field baru tidak disentuh.
- Anti-goal: tombol/fitur yang ditampilkan tetapi tidak berfungsi;
  kehilangan validasi `classification_type`; mock data statistik.

## Pendekatan yang dipertimbangkan

- **A. Persis Stitch, termasuk backend pendukungnya (dipilih).**
  Status Aktif/Nonaktif dan Prefix Kode Aset dibuatkan migrasi, model,
  validasi, payload, dan UI sungguhan; statistik strip dihitung backend.
  Fitur lama yang tidak ada di Stitch (drag-reorder, multi-select/hapus
  massal, expand/collapse-all, duplikat, impor/ekspor spreadsheet, panel
  detail inline-edit, seksi per-tipe, field Keterangan) dihapus dari UI
  halaman ini. Hasil paling persis; scope paling besar.
- **B. Visual Stitch, backend tidak diubah, fitur lama dipertahankan.**
  Ditolak: hasil hibrida, elemen Stitch tanpa data dibuang, fitur lama
  menjadi tempelan yang tidak jelas tempatnya.
- **C. Visual Stitch, backend tidak diubah, fitur lama dibuang.**
  Ditolak: tanpa migrasi tetapi tampilan tetap tidak penuh (tanpa
  Status/Prefix) dan fitur lama hilang tanpa pengganti data.

## Struktur desktop (persis Stitch, dengan adaptasi level 4 di bawah)

Urutan halaman:

1. **Header halaman.** Judul "Klasifikasi Aset" 30px/700, subtitel
   "Kelola struktur pengelompokan aset bertingkat (Group, Category,
   Cluster) secara terstruktur." Di kanan: tombol outline "Kelola Item
   Aset" (ikon list) dan tombol hitam "+ Tambah Klasifikasi".
   - Keputusan saya: "Kelola Item Aset" mengarah ke halaman Data Aset
     existing. Ikon huruf/berubahi tidak ada.
2. **Strip statistik.** Tiga item sebaris dari data backend:
   "48 Total Klasifikasi", "1.188 Unit Terklasifikasi (95,2%)",
   "60 Unit Belum Terklasifikasi" (format angka & persen Indonesia,
   `tabular-nums`). Definisi hitungan ada di "Perubahan backend".
3. **Toolbar.** Kartu berisi: input cari "Cari kode atau nama
   klasifikasi...", chip tingkat (Semua Tingkat, Group, Category,
   Cluster), dan select status (Semua Status, Aktif, Nonaktif).
   - Keputusan saya untuk level 4: chip desktop di Stitch hanya sampai
     Cluster, tetapi ditambah chip "Sub-cluster" agar konsisten dengan
     modal dan mobile. Chip menentukan level terdalam yang ditampilkan:
     Group = 1 kolom, Category = 2, Cluster = 3, Sub-cluster/Semua =
     mengikuti seleksi sampai 4 kolom. Pencarian selalu global.
4. **Cascading explorer.** Grid beberapa kolom yang bisa di-scroll
   sendiri-sendiri, mengikuti rantai seleksi:
   - Kolom 1: header "Group (Level 1)" + jumlah ("4 Group"); baris node
     (kode mono, nama, jumlah unit aset, chevron, dan ikon edit/hapus
     kecil di kanan — tambahan di luar Stitch agar Group bisa
     diedit/dihapus; keputusan pemilik project); tombol putus-putus
     "Tambah Group" di bawah.
   - Kolom 2: header "Category (Level 2)" + chip kode group terpilih;
     baris node (kode, nama, jumlah unit, chevron, ikon edit/hapus
     kecil yang sama) hanya dari group terpilih; tombol "Edit" di
     header kolom berikutnya tetap ada seperti Stitch sebagai jalur
     kedua untuk category terpilih; "Tambah Category" putus-putus.
   - Kolom 3: header konteks (kode • nama Category terpilih), tombol
     outline "Edit" untuk category itu, tombol hitam "+ Tambah Cluster";
     kartu Cluster (kode • jumlah Unit, badge status, nama, deskripsi,
     tombol ikon mata/edit/hapus).
   - Kolom 4 (adaptasi keputusan saya — Stitch desktop hanya 3 kolom):
     muncul setelah Cluster dipilih, meniru pola kartu kolom 3 untuk
     Sub-cluster (kode, unit, badge, deskripsi, edit/hapus; tanpa ikon
     mata) dengan tombol "+ Tambah Sub-cluster", dan "Tambah
     Sub-cluster" putus-putus.
   - Baris/kartu terpilih memakai tint oranye Stitch
     (`#FF7A45`/bg 10% + border 40%). Ini pengecualian yang disetujui
     pemilik project dari aturan seleksi abu di `DESIGN.md`, khusus
     halaman ini.
   - Ikon mata pada kartu Cluster = memilih cluster itu (menampilkan
     Sub-cluster-nya di kolom 4), sama seperti mengklik kartunya.
   - Proporsi lebar kolom pada mode 4 kolom keputusan builder, dengan
     syarat kartu kolom 3/4 tetap terbaca dan tiap kolom scroll sendiri.
   - Keadaan awal mengikuti Stitch: group pertama dan category
     pertamanya terpilih otomatis bila ada data.
   - Mengganti pilihan di kolom hulu me-reset pilihan di kolom hilir.
   - Pencarian aktif: memakai semantik `filterNodes()` existing —
     pohon hasil filter mempertahankan leluhur dari node yang cocok
     (anak yang tidak cocok dipangkas), dan tiap kolom diturunkan dari
     pohon terfilter itu; memilih hasil pencarian memilih juga
     induk-induknya (ancestors) hingga rantai seleksi utuh. Filter
     status mem-prune subtree dengan cara yang sama sebelum kolom
     diturunkan. Aturan seleksi: bila node terpilih tidak lagi terlihat
     akibat pencarian/filter status, pilihan level itu dan semua level
     di bawahnya direset, lalu yang terlihat pertama pada level
     teratas yang terdampak dipilih ulang otomatis; mempersempit chip
     tingkat tidak menghapus pilihan level yang lebih dalam (tersembunyi
     sementara, muncul lagi bila chip diperlebar). Auto-select awal
     mengikuti daftar terfilter, bukan daftar mentah.
   - Filter status menyaring semua kolom; hitungan di header kolom =
     jumlah node yang tampil setelah filter cari + status. Semantik
     status **efektif diwariskan** (keputusan pemilik project): node
     dianggap aktif hanya bila flag-nya sendiri dan flag semua
     leluhurnya aktif. Badge kartu, filter Aktif/Nonaktif, dan pilihan
     induk di modal memakai status efektif; flag tersimpan per node
     tidak berubah saat leluhur dinonaktifkan, dan subtree hidup lagi
     saat leluhur diaktifkan. Status efektif dihitung di frontend
     saat menurunkan kolom dari pohon; payload backend tetap hanya
     mengirim flag milik node itu sendiri. Statistik strip tidak
     memakai status (definisi terklasifikasi mengikuti project:
     `asset_group_id` terisi, apa pun statusnya).
   - Keadaan kosong per kolom jujur: ikon + satu kalimat Bahasa
     Indonesia + CTA tambah hanya bila relevan (pola existing).
5. **Info footer.** Kotak info: "Setiap aset wajib terhubung dengan satu
   klasifikasi aktif (FR-02.5). Perubahan kode klasifikasi tercatat
   otomatis di Audit Trail."

Label level di halaman ini memakai istilah Stitch (Group, Category,
Cluster, Sub-cluster). Istilah global di halaman lain tidak diubah oleh
redesign ini.

## Modal Tambah dan Edit (sama-sama modal tengah, bukan Sheet)

Urutan field mengikuti Stitch:

1. Judul — Tambah: "Tambah Klasifikasi Baru" / "Buat Group, Category,
   atau Cluster baru dalam struktur hierarki aset." Edit: "Edit
   Klasifikasi" / "Perbarui informasi, kode, atau status klasifikasi
   aset yang dipilih." Tombol tutup (X) di kanan atas.
2. **Tingkat Klasifikasi** — 4 tombol pilihan Group (Level 1) …
   Sub-cluster (Level 4); terpilih bergaya oranye Stitch. Pada Edit,
   Tingkat tampil terpilih tetapi **nonaktif** (keputusan saya: tingkat
   node tidak berubah; pindah induk tetap lewat mekanisme reorder
   existing, yang endpoint-nya tetap ada).
3. **Induk Klasifikasi** — select berisi pilihan induk yang sah untuk
   tingkat terpilih, dengan label path lengkap
   `GRP-01 • Peralatan & Mesin > CAT-01 • Perangkat IT & Komputer`
   (bila tidak ada induk untuk level yang dipilih, select kosong dan
   form tidak bisa disimpan untuk level itu). Pilihan yang ditawarkan
   hanya induk yang **efektif aktif** (flag sendiri + semua leluhur
   aktif), sehingga anak tidak dibuat di bawah induk nonaktif. Pada
   Edit tampil sebagai nilai terpilih nonaktif (alasan sama seperti
   Tingkat), dan nilai yang tampil adalah induk saat ini apa pun
   status efektifnya.
4. **Tipe Klasifikasi** — satu-satunya tambahan di luar Stitch, wajib
   karena backend mewajibkannya: untuk Group baru berupa pilihan
   Aktiva Tetap/Peralatan; untuk level lain tampil nonaktif mengikuti
   induk (teks penjelasan seperti form existing). Pada Edit selalu
   nonaktif.
5. **Kode Klasifikasi** — input mono, placeholder "Contoh: CLS-04",
   petunjuk "Otomatis / Unik". Tetap opsional sesuai validasi existing.
6. **Prefix Kode Aset** — input mono baru, placeholder "Contoh: LPT-",
   petunjuk "Penomoran Otomatis".
7. **Nama Klasifikasi** — wajib (tanda *), placeholder
   "Contoh: Perangkat Audio Visual".
8. **Deskripsi** — textarea, placeholder "Jelaskan cakupan jenis aset
   dalam klasifikasi ini..."
9. **Status Klasifikasi** — pilihan radio Aktif / Nonaktif (baru).
    Radio ini mengubah flag milik node itu sendiri; yang ditampilkan
    badge dan filter di tempat lain adalah status efektifnya
    (flag sendiri digabung semua leluhur).
10. Kotak info — Tambah: "Klasifikasi baru akan langsung tersedia …"
    Edit: "Perubahan pada klasifikasi akan langsung diperbarui pada
    <jumlah> unit aset terkait …" (jumlah = `asset_count` node).
11. Footer: [Batal] outline, [Simpan Klasifikasi] / [Simpan Perubahan]
    hitam. Keadaan loading mempertahankan label + spinner seperti pola
    existing.

Perilaku kontekstual:

- Tombol "+ Tambah Klasifikasi" di header membuka modal dengan tingkat
  bawaan = level setelah seleksi terdalam saat ini (Group bila belum
  ada pilihan), induk bawaan = node terpilih pada level di atasnya.
- "Tambah Group/Category" putus-putus dan "+ Tambah Cluster/Sub-cluster"
  membuka modal dengan tingkat dan induk sudah terkunci ke konteks
  tombol itu (Tingkat tetap bisa diganti di modal Tambah; induk
  mengikuti pilihan Tingkat).
- Field Keterangan (`notes`) khusus sub-cluster yang ada sekarang
  **dihapus dari UI form** mengikuti Stitch; kolom datanya tetap ada dan
  tidak disentuh.
- Semua submit memakai route Wayfinder dan pola Inertia existing
  (`only: ['groups', ...]`, `preserveState/Scroll`, toast sukses/error
  Bahasa Indonesia).

## Modal Hapus

Mengikuti Stitch, dengan satu kalimat tambahan dari perilaku existing:

- Ikon peringatan, judul "Hapus Klasifikasi", deskripsi "Tindakan ini
  akan menghapus klasifikasi dari struktur hierarki aset."
- Kotak ringkasan target: kode (mono), nama, label level
  ("Cluster (Level 3)"), dan path induk lengkap dengan ikon pohon.
- Kotak info (salinan sadar-level, karena rantai aset boleh berhenti di
  level mana pun dan hanya FK level itu ke bawah yang di-null-kan):
  "Klasifikasi ini saat ini terhubung dengan <jumlah> unit aset
  (jumlah = `asset_count` node). Menghapus klasifikasi akan melepas
  ruas klasifikasi ini dari aset terkait, mencatat aktivitas ini di
  Audit Trail, <frasa akibat per level>." Frasa akibat per level:
  Group → "dan memindahkan aset terkait ke status Belum
  Terklasifikasi (FR-02.5)" (akurat karena `asset_group_id` ikut
  di-null-kan); Category/Cluster/Sub-cluster → "aset tetap
  terklasifikasi pada level di atasnya". Ini mengoreksi salinan
  Stitch yang hanya akurat untuk level daun dunia 3-level Stitch.
- Kalimat tambahan (keputusan saya, mempertahankan informasi existing):
  bila node punya keturunan, sebutkan jumlahnya per level yang ikut
  terhapus (mis. "1 Kategori Asset, 3 Cluster Asset"), karena keturunan
  memang `cascadeOnDelete`.
- Footer [Batal] dan [Hapus Klasifikasi] merah `#EF4444` dengan keadaan
  loading "Menghapus..." seperti existing.
- Hapus massal tidak ada di UI lagi (pendekatan A); endpoint backend
  `destroyBulk` tidak diubah.

## Mobile (di bawah `md`, mengikuti screen mobile Stitch)

- Baris atas konten: tombol kembali (shell mobile existing), judul
  "Klasifikasi Aset", tombol oranye "Tambah" (`+`).
- Tiga kartu statistik horizontal sesuai Stitch mobile:
  Total Klasifikasi (jumlah + label "Item"), Terklasifikasi (persen +
  jumlah + "Aset"), Belum (persen + jumlah + "Aset").
- Input cari, lalu baris pill filter tingkat yang bisa di-scroll
  horizontal: Semua Tingkat, Group, Category, Cluster, Sub-cluster.
  Perilaku pill di mobile (keputusan pemilik project): Group =
  daftar baris Group yang bisa dipilih (dengan ikon edit/hapus);
  Category = daftar baris Category dari group terpilih (ikon sama);
  Cluster = daftar kartu Cluster seperti screen Stitch (bawaan);
  Sub-cluster = daftar kartu Cluster yang sama dengan semua expand
  Sub-cluster terbuka; Semua Tingkat = perilaku Cluster. Memilih
  Group di daftar Group memajukan tampilan ke Category, dan memilih
  Category memajukan ke Cluster.
- Path konteks dua baris: `GRP-01 • Peralatan & Mesin ›` dan
  `CAT-01 • Perangkat IT & Komputer` dengan tombol panah ke atas untuk
  mengubah pilihan hulu. Mengetuk baris path mana pun membuka Sheet
  picker bertahap: daftar Group efektif-aktif (ketuk = lanjut ke
  daftar Category miliknya), lalu daftar Category (ketuk = konteks
  terpilih dan Sheet menutup). Daftar picker menghormati kata kunci
  pencarian yang sedang aktif bila ada.
- Daftar kartu Cluster dari category terpilih: kode • "Cluster" •
  badge status, judul, jumlah Unit, deskripsi, ikon mata/edit/hapus,
  dan baris "Sub-cluster ›" berwarna aksen yang meng-expand daftar
  Sub-cluster node itu di dalam kartu (tambah di dalamnya lewat tombol
  yang sama seperti desktop bila dibuka).
- Kotak info FR-02.5 yang sama seperti desktop.
- Modal pada mobile memakai Dialog responsif existing (lebar penuh
  dengan margin), bukan Sheet.

Di antara mobile dan desktop (tablet), builder memilih tumpukan kolom
cascading yang masuk akal; data yang ditampilkan tidak boleh berkurang.

## Perubahan backend

1. **Migrasi** — tambah ke empat tabel klasifikasi (`asset_groups`,
   `asset_categories`, `asset_clusters`, `asset_sub_clusters`):
   - `is_active` boolean default `true` (konvensi existing:
     `tenants.is_active`, `positions.is_active`).
   - `asset_code_prefix` string nullable (keputusan saya: maks. 20
     karakter di validasi, mengikuti batas kode existing).
2. **Model** — tambahkan kedua field ke `$fillable`, cast `is_active`
   boolean, dan perbarui PHPDoc `@property` di keempat model.
3. **Controller** (`AssetClassificationController`):
   - Payload pohon (`buildTree`/`serializeGroup`): sertakan
     `is_active` dan `asset_code_prefix` di semua level, dan
     `asset_count` di semua level (sekarang hanya sub-cluster yang
     punya `item_count`; `asset_count` dihitung dari FK langsung per
     level lewat relasi `assets` — mis. aset dengan
     `asset_group_id` = group itu — **bukan** rollup keturunan.
     Rantai klasifikasi aset boleh berhenti di level mana pun
     (`Category::chainFor()`), dan hitungan FK langsung tetap benar
     untuk semua kedalaman rantai tersebut.)
   - Validasi store/update keempat level menerima `is_active`
     (boolean, opsional, default aktif) dan `asset_code_prefix`
     (nullable string maks. 20). Update mengizinkan perubahan keduanya
     (perubahan status/prefix memang ditawarkan modal Edit Stitch);
     aturan lama yang tidak berubah: PATCH hanya mengirim
     code/name/description/notes + dua field baru ini — induk dan tipe
     tetap tidak pernah dikirim saat update.
   - Prop statistik baru untuk halaman, mis. `classification_stats`:
     `total_classifications` (jumlah semua node empat level),
     `total_assets`, `classified_assets` (aset tenant dengan
     `asset_group_id` terisi — definisi yang sama dengan skor integritas
     dashboard di `DashboardController`), `unclassified_assets`
     (sisanya). Persentase dihitung di frontend dari angka mentah ini.
     Statistik dihitung di dalam payload `Cache::remember` yang sama
     dengan pohon (1 hari, pola existing) agar tidak bertentangan
     dengan angka unit pada kartu; kebasian hitungan diterima sama
     seperti `item_count` existing, dan tidak ada observer/invalidasi
     baru pada Asset dalam scope ini.
   - Index juga memuat `classification_v2` seperti sekarang; halaman
     baru tidak lagi memakai seksi per-tipe, tetapi prop dan perilaku
     backend tidak diubah.
4. **Status dan halaman lain** — non-goals eksplisit redesign ini:
   dropdown klasifikasi di halaman aset lain tidak diubah perilakunya
   di tahap ini. (Bila pemilik ingin node nonaktif disembunyikan dari
   penugasan aset, itu pekerjaan lanjutan terpisah.)

## Frontend — file dan struktur

- `resources/js/pages/asset-classification.tsx` — ditulis ulang menjadi
  cascading explorer + toolbar + statistik + ketiga modal. State:
  query pencarian, filter tingkat, filter status, rantai seleksi
  (groupId/categoryId/clusterId/subClusterId), modal yang terbuka
  (tambah/edit/hapus beserta konteksnya), node terhapus yang sedang
  diproses. Helper murni existing (`findInfo`, `ancestorsOf`,
  `filterNodes`, `descendantBreakdown`) dipertahankan dan dipakai ulang
  bila cocok.
- `resources/js/components/classification/classification-form.tsx` —
  diubah dari Sheet menjadi isi Dialog (file tetap, nama komponen
  tetap) dengan field Stitch di atas; logika submit mengikuti pola
  existing (transform, tanpa parent/tipe saat update).
- `resources/js/components/classification/classification-detail-panel.tsx`
  dan `tree-node-row.tsx` — dihapus bila setelah penulisan ulang tidak
  ada pemakai lain (verifikasi dengan grep/graphify sebelum menghapus;
  bila masih dipakai tempat lain, file dibiarkan).
- `resources/js/types/classification.ts` — `ClassificationNode` tambah
  `is_active: boolean` dan `asset_code_prefix: string | null`;
  `ClassificationFormValues` tambah kedua field itu; `asset_count`
  yang sekarang opsional menjadi terisi dari backend.
- `resources/js/lib/classification-levels.tsx` — ikon/warna level
  dievaluasi ulang terhadap Stitch (ikon Material Symbols di Stitch
  diganti ikon Lucide yang setara di seluruh aplikasi; warna solid
  per-level existing dipertahankan hanya bila tidak bertabrakan dengan
  tampilan Stitch). Label Inggris khusus halaman ini boleh hidup di
  komponen halaman tanpa mengubah label global yang dipakai halaman
  lain.
- Impor tumpukan: `@/components/ui/dialog` yang sudah ada dipakai untuk
  ketiga modal; tidak ada dependensi baru.

## Aksesibilitas dan tema

- Semua tombol ikon punya `aria-label` Bahasa Indonesia; input punya
  label terikat (Stitch tidak selalu melakukannya — `DESIGN.md` menang
  untuk hal ini).
- Izin mengikuti pola project (`useCan`, mis. di header halaman aset):
  kontrol mutasi hanya tampil bila pengguna memiliki izin padanannya —
  pemicu tambah (`asset.classification.create`), edit
  (`asset.classification.edit`), hapus (`asset.classification.delete`) —
  sedangkan navigasi/pencarian/filter mengikuti izin lihat halaman.
  Kontrol yang pasti ditolak backend (403) tidak ditampilkan, sesuai
  anti-goal "tidak ada kontrol mati"; perilaku lama yang menampilkan
  semua tombol tidak dipertahankan.
- Sentuhan minimal 44px untuk target utama; ikon kecil pada kartu
  mengikuti Stitch secara visual dengan area sentuh efektif diperbesar
  lewat padding (keputusan builder dalam batas itu).
- Warna hex Stitch dipetakan ke token semantik existing
  (`bg-primary`=#292929, `bg-accent-brand`=#FF7A45, border `border`,
  bg kartu `bg-card`, latar halaman `bg-background`) supaya mode gelap
  tetap berparitas seperti halaman lain; hex literal hanya boleh bila
  pola existing di halaman ini sudah melakukannya dan tidak ada token
  padanannya.
- Gerakan hanya transisi warna/border 150–200ms; tidak ada glass,
  gradient dekoratif, atau hover-lift (menghapus gaya `glass-card`/
  `ease-premium` lama dari halaman ini memang bagian dari redesain).

## Pengujian dan verifikasi

- Feature test backend: store/update keempat level menerima dan
  menyimpan `is_active` + `asset_code_prefix`; update tetap menolak/
  mengabaikan perubahan induk & tipe (perilaku existing tidak berubah);
  payload index memuat field baru, `asset_count` semua level, dan
  `classification_stats` dengan definisi hitungan di atas memakai data
  factory/seed sesuai pola test existing. Fixture statistik dan
  `asset_count` wajib mencakup aset yang rantainya berhenti di setiap
  level (Group saja, Category, Cluster, Sub-cluster) sesuai
  `Category::chainFor()`.
- Test existing untuk klasifikasi harus tetap hijau; test yang khusus
  mengikat UI lama (panel detail/tree) boleh disesuaikan ke UI baru
  bila ada.
- Frontend: build produksi sukses (`npm run build`), pemeriksaan tipe
  mengikuti script repo, dan halaman dibuka di browser pada desktop
  dan mobile (perbandingan visual terhadap screenshot Stitch),
  termasuk modal Tambah/Edit/Hapus dan keadaan kosong.
- Setelah kode berubah: `vendor/bin/pint --dirty --format agent` untuk
  PHP dan `graphify update .` sesuai aturan project.

## Yang terserah builder (keputusan implementasi)

- Kelas persis tiap elemen dari HTML Stitch (spacing, radius lg/md,
  ukuran ikon statistik, proporsi 4 kolom, lebar modal).
- Nama ikon Lucide padanan untuk ikon Material di Stitch (mis.
  `list_alt`, `folder_copy`, `account_tree`, `visibility`, `warning`).
- Penamaan prop statistik dan bentuk persis payload `asset_count`
  selama definisinya sama dengan dokumen ini.
- Strategi scroll tiap kolom dan perilaku tablet (`md`–`lg`).

## Keputusan saya yang menyertai dokumen ini (silakan koreksi)

1. Shell aplikasi tetap; hanya konten halaman yang diganti.
2. Sub-cluster desktop = kolom ke-4 cascading; chip tingkat desktop
   ditambah "Sub-cluster" meski Stitch desktop hanya sampai Cluster.
3. "Kelola Item Aset" menuju Data Aset; ikon mata = memilih node untuk
   menampilkan anaknya.
4. Tingkat & Induk pada modal Edit tampil nonaktif; Tipe Klasifikasi
   tetap ada di modal (wajib backend) meski tidak ada di Stitch.
5. Prefix Kode Aset baru disimpan/ditampilkan saja; belum memengaruhi
   penomoran kode aset.
6. Salinan hapus menggabungkan copy Stitch (aset → Belum
   Terklasifikasi) dengan hitungan keturunan yang ikut terhapus.
7. Field Keterangan sub-cluster hilang dari UI form; data lamanya
   tidak disentuh.
8. Status nonaktif belum memengaruhi dropdown penugasan aset di
   halaman lain pada tahap ini.
9. Definisi statistik mengikuti project existing (terklasifikasi =
   `asset_group_id` terisi, sama seperti dashboard); `asset_count`
   per node = hitungan FK langsung level itu, bukan rollup.
10. Salinan modal hapus sadar-level (hanya hapus Group yang membuat
    aset "Belum Terklasifikasi"; level lain melepaskan ruas itu saja).
11. Pencarian/filter memakai semantik `filterNodes()` existing
    (leluhur hasil cocok dipertahankan); seleksi yang tersembunyi
    filter direset ke hasil pertama yang terlihat.
12. Statistik ikut cache pohon yang sama (1 hari); tanpa invalidasi
    baru dari perubahan Asset.
13. Kontrol mutasi disembunyikan bila pengguna tidak memiliki izinnya
    (pola `useCan` project), bukan ditampilkan lalu ditolak 403.

14. Semantik `is_active` efektif diwariskan: status tampil = flag
    node digabung semua leluhur; select Induk hanya menawarkan induk
    efektif-aktif. (Jawaban pemilik project atas builder-check.)
15. Group & Category bisa diedit/dihapus dari barisnya di desktop
    (ikon kecil di kanan baris) dan dari daftar baris mode pill di
    mobile; pemilihan ulang konteks mobile lewat Sheet picker
    bertahap dari baris path. (Jawaban pemilik project atas
    builder-check.)
