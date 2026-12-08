# Redesain Halaman Klasifikasi Aset (Stitch Cascading Explorer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Romak total halaman `asset-classification` mengikuti persis screen Stitch (cascading explorer desktop + mobile, modal tengah Tambah/Edit/Hapus), termasuk membuat backend sungguhan untuk field baru Status dan Prefix Kode Aset serta statistik strip.

**Architecture:** Backend tetap satu controller (`AssetClassificationController`) dan satu halaman Inertia; payload pohon diperluas (`is_active`, `asset_code_prefix`, `asset_count` semua level, `classification_stats` dalam cache yang sama). Frontend: halaman ditulis ulang sebagai cascading explorer (kolom per level dari satu pohon terfilter), form existing diubah dari Sheet menjadi isi Dialog, panel detail dan tree-row lama dihapus. Shell aplikasi tidak diubah.

**Tech Stack:** Laravel 12/PHP 8.4, Inertia v3 + React 19, shadcn/ui, Tailwind v4, Wayfinder, PHPUnit.

**Spec:** `docs/superpowers/specs/2026-12-07-asset-classification-stitch-redesign-design.md`

## Global Constraints

- Shell aplikasi (sidebar, topbar, mobile header/bottom-nav) **tidak diubah**; hanya konten halaman. Bottom-nav mobile tetap Beranda/Aset/Scan/Aktivitas/Lainnya.
- Screen sumber Stitch project `4579260346870190653`, resource name file HTML persis seperti tabel di spec. URL download langsung mengembalikan 401 — ambil file lewat tool MCP `download_file` bila perlu mengekstrak kelas persis.
- Status memakai semantik **efektif diwariskan**: node tampil aktif hanya bila flag sendiri + semua leluhur aktif. Payload backend hanya membawa flag milik node (`is_active`); status efektif selalu dihitung di frontend.
- Definisi statistik mengikuti project existing: terklasifikasi = aset dengan `asset_group_id` terisi (sama seperti `DashboardController`); `asset_count` per node = hitungan FK langsung level itu, bukan rollup keturunan. Rantai aset boleh berhenti di level mana pun (`Category::chainFor()`).
- Statistik dihitung dalam `Cache::remember` yang sama dengan pohon (`classification.tree.{tenantId}`, 1 hari). Tidak ada observer/invalidasi baru pada Asset.
- Salinan modal hapus sadar-level: hanya hapus Group yang membuat aset "Belum Terklasifikasi"; Category/Cluster/Sub-cluster melepaskan ruas itu saja (FK aset `nullOnDelete` — terverifikasi).
- Label level di halaman ini memakai istilah Stitch: Group, Category, Cluster, Sub-cluster (Level 1–4). Label global di halaman lain tidak diubah.
- Baris terpilih memakai tint oranye Stitch (`bg-accent-brand/10 border-accent-brand/40` — token `--accent-brand: #ff7a45` sudah ada di `resources/css/app.css`); ini pengecualian yang disetujui pemilik project dari aturan seleksi abu di `DESIGN.md`, khusus halaman ini.
- Warna lain memakai token semantik existing (`bg-card`, `bg-background`, `border-border`, `bg-primary`, `text-muted-foreground`, dst.) agar mode gelap berparitas; tanpa hex literal baru di komponen bila token padanannya ada.
- Kontrol mutasi (tambah/edit/hapus) hanya tampil bila `useCan` mengizinkan (`asset.classification.create/edit/delete` — pola yang sama dengan `resources/js/pages/assets/components/asset-page-header.tsx`); backend Gate existing tidak diubah.
- Tidak ada dependensi npm/composer baru. Route tidak berubah. Endpoint lama (reorder, impor CSV/Excel, `destroyBulk`) tetap ada di backend; hanya UI-nya yang hilang dari halaman ini.
- PATCH update tetap tidak pernah mengirim induk (`asset_group_id`/`asset_category_id`/`asset_cluster_id`) maupun `classification_type`; field `notes` (Keterangan sub-cluster) tidak dikirim lagi oleh form sehingga data lama utuh.
- Commit mengikuti gaya repo: conventional commits Bahasa Indonesia, mis. `feat(classification): ...`, dan setiap perubahan kode diikuti `graphify update .` sesuai `AGENTS.md`.
- PHP diformat dengan `vendor/bin/pint --dirty --format agent`; JS/TS diformat dengan `npm run format` pada file yang diubah saja bila formatter menimbulkan churn di luar file tugas, batasi ke file tugas.

## Review Focus

1. **Aset yang rantainya berhenti di atas Sub-cluster** (hanya Group terisi, dst.) — `asset_count` FK langsung tetap benar dan statistik terklasifikasi tetap menghitungnya; pengguna mengharapkan angka kartu dan strip konsisten. Dipin di Task 1.
2. **Leluhur dinonaktifkan saat subtree sedang terseleksi / ditampilkan** — subtree hilang dari filter Aktif, seleksi terdampak direset ke hasil pertama yang terlihat, dan induk nonaktif-efektif tidak ditawarkan di modal. Dipin di Task 3 (skenario browser).
3. **Pencarian cocok di Sub-cluster cabang lain** — kolom atas tetap menampilkan leluhurnya (semantik `filterNodes` existing) dan memilih hasil menyetel seluruh rantai seleksi. Dipin di Task 3 (skenario browser).
4. **Pengguna hanya berizin lihat** (mis. role `staff-asset`) — tidak ada tombol tambah/edit/hapus/ikon mutasi, tetapi pencarian, filter, dan navigasi kolom tetap jalan; tidak ada klik yang berujung 403. Dipin di Task 3 (skenario browser).
5. **Tenant tanpa klasifikasi sama sekali** — semua kolom menampilkan keadaan kosong yang jujur dengan CTA tambah Group, auto-select tidak meledak, strip statistik menampilkan 0 dengan persen aman (tidak ada pembagian nol). Dipin di Task 3 (skenario browser).

---

### Task 1: Backend — field status/prefix, asset_count semua level, statistik

**Files:**
- Create: `database/migrations/2026_12_07_000000_add_is_active_and_asset_code_prefix_to_classification_tables.php` (dibuat via `php artisan make:migration add_is_active_and_asset_code_prefix_to_classification_tables --no-interaction`)
- Modify: `app/Models/AssetGroup.php`, `app/Models/AssetCategory.php`, `app/Models/AssetCluster.php`, `app/Models/AssetSubCluster.php` (`$fillable`, `casts()`, PHPDoc `@property`)
- Modify: `app/Http/Controllers/AssetClassificationController.php` (`index`, `buildTree`/`serializeGroup`, validasi store/update keempat level, PHPDoc serialized types di atas kelas)
- Test: `tests/Feature/AssetClassificationTest.php` (tambah test baru; test existing `test_tree_carries_asset_counts_and_levels` diperluas)

**Interfaces:**
- Consumes: relasi `assets()` yang sudah ada di keempat model (FK `asset_group_id`/`asset_category_id`/`asset_cluster_id`/`asset_sub_cluster_id` pada tabel `assets`); cache key `classification.tree.{tenantId}` yang di-forget oleh trait `FlushesClassificationCache` (tetap berfungsi apa pun bentuk nilainya).
- Produces (dipakai Task 2–5):
  - Tiap node payload: `is_active: bool`, `asset_code_prefix: string|null`, `asset_count: int` (semua level; `item_count` pada sub-cluster **tetap dipertahankan** untuk kompatibilitas).
  - Prop halaman baru `classification_stats: {total_classifications: int, total_assets: int, classified_assets: int, unclassified_assets: int}`.
  - Kunci validasi store/update yang diterima: `is_active` (sometimes boolean), `asset_code_prefix` (nullable string max 20).

- [ ] **Step 1: Write the failing tests**

Tambahkan ke `AssetClassificationTest`:

```php
public function test_store_group_saves_status_and_prefix(): void
{
    $this->actingAs($this->user)
        ->post(route('tenant.asset-classification.groups.store', ['tenant' => $this->tenant->code]), [
            'classification_type' => 'peralatan',
            'code' => 'GRPX',
            'name' => 'Grup Uji',
            'is_active' => false,
            'asset_code_prefix' => 'UJI-',
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('asset_groups', [
        'code' => 'GRPX',
        'is_active' => false,
        'asset_code_prefix' => 'UJI-',
    ]);
}

public function test_update_cluster_can_change_status_and_prefix(): void
{
    $cluster = AssetCluster::factory()->create(['code' => 'CLX']);

    $this->actingAs($this->user)
        ->patch(route('tenant.asset-classification.clusters.update', [
            'tenant' => $this->tenant->code,
            'cluster' => $cluster->id,
        ]), [
            'code' => 'CLX',
            'name' => 'Cluster Baru',
            'is_active' => false,
            'asset_code_prefix' => 'CB-',
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('asset_clusters', [
        'id' => $cluster->id,
        'is_active' => false,
        'asset_code_prefix' => 'CB-',
    ]);
}

public function test_index_payload_carries_status_prefix_counts_and_stats(): void
{
    $group = AssetGroup::factory()->create(['code' => '01', 'is_active' => true]);
    $category = AssetCategory::factory()->create(['asset_group_id' => $group->id, 'code' => '01.01']);
    $cluster = AssetCluster::factory()->create(['asset_category_id' => $category->id, 'code' => '01.01.01']);
    $subCluster = AssetSubCluster::factory()->create(['asset_cluster_id' => $cluster->id, 'code' => '01.01.01.01']);

    // Aset yang rantainya berhenti di Group saja (tanpa category/cluster/sub).
    Asset::factory()->create([
        'item_id' => Item::factory()->create()->id,
        'asset_group_id' => $group->id,
    ]);
    // Aset penuh sampai sub-cluster.
    Asset::factory()->create([
        'item_id' => Item::factory()->create()->id,
        'asset_group_id' => $group->id,
        'asset_category_id' => $category->id,
        'asset_cluster_id' => $cluster->id,
        'asset_sub_cluster_id' => $subCluster->id,
    ]);
    // Aset belum terklasifikasi.
    Asset::factory()->create(['item_id' => Item::factory()->create()->id]);

    $this->actingAs($this->user)
        ->get(route('tenant.asset-classification.index', ['tenant' => $this->tenant->code]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('groups.0.is_active', true)
            ->where('groups.0.asset_code_prefix', null)
            ->where('groups.0.asset_count', 2)
            ->where('groups.0.children.0.asset_count', 1)
            ->where('groups.0.children.0.children.0.asset_count', 1)
            ->where('groups.0.children.0.children.0.children.0.asset_count', 1)
            ->where('groups.0.children.0.children.0.children.0.item_count', 1)
            ->where('classification_stats.total_classifications', 4)
            ->where('classification_stats.total_assets', 3)
            ->where('classification_stats.classified_assets', 2)
            ->where('classification_stats.unclassified_assets', 1));
}
```

Catatan: bila nama route store/update di atas ternyata berbeda, samakan dengan nama route existing yang dipakai test `test_group_can_be_created` — jangan membuat route baru. Bila factory model menolak kolom baru sebelum migrasi (strict), tulis test dulu persis apa adanya; ia harus gagal karena kolom belum ada.

- [ ] **Step 2: Run tests to verify they fail**

Run: `php artisan test --compact tests/Feature/AssetClassificationTest.php --filter="test_store_group_saves_status_and_prefix|test_update_cluster_can_change_status_and_prefix|test_index_payload_carries_status_prefix_counts_and_stats"`
Expected: FAIL (kolom tidak ada / kunci payload tidak ada / `asset_count` null).

- [ ] **Step 3: Buat migrasi**

Isi `up()`: untuk masing-masing dari `asset_groups`, `asset_categories`, `asset_clusters`, `asset_sub_clusters` tambahkan `is_active` boolean default true dan `asset_code_prefix` string nullable. `down()` drop keduanya. Satu migrasi untuk keempat tabel (mengikuti pola migrasi multi-tabel existing di folder yang sama). Jalankan `php artisan migrate --no-interaction` pada database test/dev sesuai konfigurasi repo.

- [ ] **Step 4: Update keempat model**

Di tiap model: tambahkan `'is_active'` dan `'asset_code_prefix'` ke `$fillable` (setelah `classification_type`), tambahkan `'is_active' => 'boolean'` ke `casts()`, dan baris `@property bool $is_active` + `@property string|null $asset_code_prefix` ke PHPDoc kelas. Ikuti urutan field seperti di `AssetGroup.php` saat ini.

- [ ] **Step 5: Update controller — payload dan statistik**

- Di `index()`: cache sekarang menyimpan keduanya bersama-sama dalam satu closure agar statistik dan pohon selalu konsisten:
  ```php
  $payload = Cache::remember(
      "classification.tree.{$tenantId}",
      now()->addDay(),
      fn () => [
          'groups' => $this->buildTree(),
          'stats' => $this->buildStats($tenantId),
      ],
  );
  ```
  lalu render `'groups' => $payload['groups']`, `'classification_stats' => $payload['stats']`. Bentuk nilai cache berubah tetapi semua penghapus cache existing hanya me-*forget* key-nya, jadi aman; verifikasi dengan grep `classification.tree` bahwa tidak ada pembaca bentuk lama.
- Tambahkan `buildStats(?string $tenantId): array` dengan bentuk persis interface di atas: `total_classifications` = jumlah node keempat level pada tenant; `total_assets`/`classified_assets`/`unclassified_assets` dari `Asset::query()` tenant saat ini (`Tenant::current()` seperti pola `buildTree`), classified = `whereNotNull('asset_group_id')`.
- Di `buildTree()`: tambahkan `->withCount('assets')` pada query groups, categories, clusters (sub-clusters sudah punya). Di `serializeGroup()` sertakan per level: `'is_active' => (bool) $node->is_active`, `'asset_code_prefix' => $node->asset_code_prefix`, `'asset_count' => $node->assets_count`. Perbarui PHPDoc `@phpstan-type Serialized*` di atas kelas agar memuat ketiga kunci baru.
- Pertahankan `item_count` sub-cluster seperti sekarang.

- [ ] **Step 6: Update controller — validasi store/update**

Di kedelapan method store/update (Group/Category/Cluster/Sub-cluster): tambahkan ke array validasi
`'is_active' => ['sometimes', 'boolean']` dan `'asset_code_prefix' => ['nullable', 'string', 'max:20']`, dan pastikan kedua kunci ikut ke dalam `::create($validated)` / `->update($validated)` existing (jangan kirim dari transform frontend yang tidak ada). Aturan existing (unik kode per tenant+tipe, tipe wajib dan harus sama dengan induk, dll.) tidak diubah.

- [ ] **Step 7: Run tests to verify they pass**

Run: `php artisan test --compact tests/Feature/AssetClassificationTest.php tests/Feature/ClassificationTypeTest.php`
Expected: PASS semua (test lama + baru). Lalu `vendor/bin/pint --dirty --format agent` dan `graphify update .`

- [ ] **Step 8: Commit**

```bash
git add database/migrations/*add_is_active_and_asset_code_prefix* app/Models/AssetGroup.php app/Models/AssetCategory.php app/Models/AssetCluster.php app/Models/AssetSubCluster.php app/Http/Controllers/AssetClassificationController.php tests/Feature/AssetClassificationTest.php
git commit -m "feat(classification): tambah status aktif, prefix kode aset, asset_count & statistik"
```

Gunakan pesan bergaya repo (`git log --oneline -5`) bila ada konvensi yang lebih spesifik.

---

### Task 2: Tipe frontend + modal form (Sheet menjadi Dialog Stitch)

**Files:**
- Modify: `resources/js/types/classification.ts`
- Modify: `resources/js/components/classification/classification-form.tsx` (ditulis ulang isinya; nama file dan komponen tetap)
- Modify (penyesuaian minimal agar compile): `resources/js/pages/asset-classification.tsx` — hanya meneruskan prop baru ke `ClassificationForm`; tampilan lama belum diubah di task ini.

**Interfaces:**
- Consumes: payload Task 1 (`is_active`, `asset_code_prefix`, `asset_count`).
- Produces (dipakai Task 3–4):
  - `ClassificationNode.is_active: boolean`, `ClassificationNode.asset_code_prefix: string | null`, `ClassificationNode.asset_count: number`.
  - `ClassificationParentOption = { id: string; label: string }` di `types/classification.ts` (label = path lengkap Stitch, mis. `GRP-01 • Peralatan & Mesin > CAT-01 • Perangkat IT & Komputer`).
  - Props `ClassificationForm`: `{ level; parentId: string | null; parentType: string | null; parentOptionsByLevel: Record<ClassificationLevel, ClassificationParentOption[]>; currentParentLabel: string | null; item: ClassificationNode | null; onClose: () => void }`. (`parentName` lama dihapus.)

- [ ] **Step 1: Update types**

Di `ClassificationNode` tambah `asset_code_prefix: string | null`, `is_active: boolean`, dan ubah `asset_count` menjadi wajib (`number`, hapus `| undefined` implisit opsionalnya). Di `ClassificationFormValues` tambah `is_active: boolean` dan `asset_code_prefix: string`. Ekspor `ClassificationParentOption`. Nilai awal form: `is_active: item?.is_active ?? true`, `asset_code_prefix: item?.asset_code_prefix ?? ''`.

- [ ] **Step 2: Tulis ulang `classification-form.tsx` menjadi Dialog**

Pertahankan logika submit existing (route STORE/UPDATE per level, `form.transform`, `only: ['groups']`, toast, komentar tentang moves-via-reorder) dengan perubahan persis berikut:

- Komponen luar `Dialog`/`DialogContent` (bukan `Sheet`), `max-w-lg` atau lebar modal Tambah Stitch yang diekstrak dari HTML sumber; header berisi judul sesuai spec (Tambah: "Tambah Klasifikasi Baru" + deskripsi Stitch; Edit: "Edit Klasifikasi" + deskripsi Stitch) dan tombol X bawaan Dialog.
- Field, berurutan: **Tingkat Klasifikasi** (4 button pilihan Group (Level 1) … Sub-cluster (Level 4); state lokal `selectedLevel` dari prop `level`; terpilih bergaya oranye Stitch `border-accent-brand bg-accent-brand/10 text-accent-brand`; pada mode edit semua button nonaktif), **Induk Klasifikasi** (hanya bila `selectedLevel !== 'group'`; `select` berisi `parentOptionsByLevel[selectedLevel]`; pada mode edit nonaktif dengan nilai `currentParentLabel` ditampilkan sebagai opsi terpilih), **Tipe Klasifikasi** (hanya pada mode tambah: untuk group berupa dua button radio Aktiva Tetap/Peralatan seperti pola existing; untuk level lain input nonaktif berisi label tipe induk + teks penjelasan existing; pada mode edit tidak ditampilkan — tipe tidak berubah), **Kode Klasifikasi** (input mono placeholder "Contoh: CLS-04" + petunjuk "Otomatis / Unik"), **Prefix Kode Aset** (input mono placeholder "Contoh: LPT-" + petunjuk "Penomoran Otomatis"), **Nama Klasifikasi** (wajib, placeholder "Contoh: Perangkat Audio Visual"), **Deskripsi** (textarea placeholder teks Stitch), **Status Klasifikasi** (dua label radio Aktif/Nonaktif seperti pola radio existing di form).
- Kotak info di atas footer: Tambah memakai teks Stitch ("Klasifikasi baru akan langsung tersedia … tercatat di Audit Trail."); Edit memakai teks Stitch dengan jumlah dari `item.asset_count`.
- Footer: [Batal] outline menutup; submit [Simpan Klasifikasi] (tambah) / [Simpan Perubahan] (edit) hitam `bg-primary`, spinner saat `form.processing` seperti pola existing.
- Transform submit:
  - Tambah: `{ code, name, description, asset_code_prefix, is_active, classification_type, [parentField(selectedLevel)]: selectedParentId }`.
  - Edit: hanya `{ code, name, description, asset_code_prefix, is_active }` — tidak ada parent, tidak ada tipe, **tidak ada notes** (data notes lama dibiarkan utuh di server).
- Mengganti Tingkat pada mode tambah mereset `selectedParentId` ke induk yang cocok pertama dalam `parentOptionsByLevel[level]` baru (atau `null` bila kosong); tombol simpan nonaktif bila level non-group dan belum ada induk terpilih.

- [ ] **Step 3: Sesuaikan callsite lama agar tetap compile**

Di `asset-classification.tsx` lama: teruskan `parentOptionsByLevel` dan `currentParentLabel` baru. Untuk task ini boleh menghitungnya dengan helper sementara yang persis sama dengan yang akan dipakai Task 3 (langkah 1 di bawah), ditempatkan di file halaman; Task 3 akan memakainya kembali. Hapus teruskan prop `parentName`.

- [ ] **Step 4: Verify**

Run: `npm run types:check` lalu `npm run build`. Expected: keduanya sukses. Buka modal lama dari halaman untuk memastikan Dialog tampil dan submit tambah/edit satu node uji berhasil (state halaman masih lama — ini hanya verifikasi form).

- [ ] **Step 5: Commit**

```bash
git add resources/js/types/classification.ts resources/js/components/classification/classification-form.tsx resources/js/pages/asset-classification.tsx
git commit -m "feat(classification): form tambah/edit menjadi modal Stitch dengan status & prefix"
```

---

### Task 3: Halaman desktop — cascading explorer persis Stitch

**Files:**
- Modify (ditulis ulang besar): `resources/js/pages/asset-classification.tsx`
- Modify bila perlu untuk reuse: `resources/js/lib/classification-levels.tsx` (label Inggris khusus halaman ini tinggal di file halaman; jangan ubah label global `LEVEL_LABELS` di `types/classification.ts` yang dipakai halaman lain)

**Interfaces:**
- Consumes: Task 1 (`groups`, `classification_v2`, `classification_stats`), Task 2 (`ClassificationForm` props, `ClassificationParentOption`).
- Produces (dipakai Task 4): state seleksi & derivasi di dalam file halaman: `selection: { groupId: string | null; categoryId: string | null; clusterId: string | null; subClusterId: string | null }`, fungsi murni di file yang sama: `buildParentOptions(groups): Record<ClassificationLevel, ClassificationParentOption[]>`, `pruneByEffectiveStatus(groups, filter): ClassificationNode[]`, dan helper existing yang dipertahankan (`findInfo`, `ancestorsOf`, `filterNodes`, `rootTypeOf`).

- [ ] **Step 1: Helper murni di dalam file halaman**

Tulis ulang file halaman dengan mempertahankan helper existing (`findInfo`, `ancestorsOf`, `filterNodes`, `rootTypeOf`, `descendantBreakdown`) dan menambah:

- `effectiveActive(node, ancestorsActive)`: `node.is_active && ancestorsActive`; terapkan dengan traversal yang membawa flag leluhur. `pruneByEffectiveStatus(groups, 'all' | 'active' | 'inactive')` mempertahankan semantik pohon (node lolos hanya bila status efektifnya cocok; keturunannya mengikuti hasil prune subtree yang sama seperti `filterNodes`).
- `buildParentOptions(groups)`: untuk tiap level, daftar induk efektif-aktif pada level di atasnya dengan label path dari akar: tiap segmen `` `${code ? `${code} • ` : ''}${name}` `` digabung ` > `. Level group = `[]`.
- `pathLabelOf(nodeId)`: label path yang sama untuk satu node (dipakai modal hapus & `currentParentLabel`).

- [ ] **Step 2: State dan derivasi kolom**

- Satu state `selection` (bentuk Interfaces di atas) dengan setter `selectGroup(id)/selectCategory(id)/selectCluster(id)/selectSubCluster(id)` yang me-reset semua level di bawahnya.
- Derivasi: `visibleTree = pruneByStatus(filterNodes(groups, query), statusFilter)` (urutan: cari dulu dengan semantik existing, lalu status). Kolom diturunkan dari `visibleTree` + `selection`:
  - Kolom Group = akar `visibleTree`.
  - Kolom Category = children dari group terpilih yang terlihat.
  - Kolom Cluster = kartu children dari category terpilih.
  - Kolom Sub-cluster = kartu children dari cluster terpilih (hanya dirender bila ada cluster terpilih).
- `levelFocus: 'all' | ClassificationLevel` dari chip tingkat menentukan kolom terdalam yang dirender (Group=1 kolom … Sub-cluster=4); mempersempit tidak menghapus `selection` level yang lebih dalam.
- Aturan reset: bila id terpilih pada suatu level tidak ada lagi di daftar terlihat levelnya, kosongkan level itu dan semua di bawahnya, lalu pilih yang terlihat pertama pada level terdalam yang masih dirender. Auto-select awal memakai aturan yang sama terhadap daftar terfilter. Terapkan aturan ini dalam satu `useEffect` yang bergantung pada `visibleTree` (hindari setState-loop: hanya set bila benar-benar berubah).
- Pencarian: memilih node hasil cari menyetel `selection` penuh dari `ancestorsOf` + node itu sendiri (helper existing).

- [ ] **Step 3: Markup desktop mengikuti HTML Stitch**

Ekstrak kelas persis dari file HTML screen 1 saat menulis (tool `download_file`, resource name di Global Constraints), dengan pemetaan token di Global Constraints. Struktur:

- Header halaman: judul 30px "Klasifikasi Aset" + subtitel Stitch; kanan: tombol outline "Kelola Item Aset" (ikon `List` Lucide padanan `list_alt`; tautan ke halaman Data Aset existing — cari modul Wayfinder-nya dengan grep import route aset di `resources/js/pages/assets/Index.tsx`, jangan mengarang nama modul) dan tombol hitam "+ Tambah Klasifikasi" (`Plus`) membuka form dengan level bawaan = level setelah seleksi terdalam (Group bila kosong), `parentId` = node terpilih di level atasnya.
- Strip statistik tiga item dari `classification_stats` (ikon Lucide padanan `folder_copy` untuk Total; ikon lain diekstrak dari HTML): "N Total Klasifikasi", "N Unit Terklasifikasi (P%)", "N Unit Belum Terklasifikasi"; persen = `total_assets > 0 ? classified/total*100 : 0`, format Indonesia satu desimal koma (Review Focus 5).
- Toolbar: input cari (placeholder Stitch, tombol X bersih bila ada query), chip tingkat (Semua Tingkat/Group/Category/Cluster/Sub-cluster — Sub-cluster tambahan keputusan spec), `select` status (Semua Status/Aktif/Nonaktif). Chip terbungkus gaya segmented Stitch desktop (bukan pill).
- Grid cascading `lg:grid-cols-12` seperti Stitch (Group 3, Category 3, Cluster 6 pada mode 3 kolom); pada mode 4 kolom builder membagi ulang proporsi dengan syarat kartu Cluster/Sub-cluster tetap terbaca (mis. 2/3/3/4) — keputusan builder yang dicatat di PR. Tiap kolom: header kartu (judul level + hitungan terfilter; kolom Category menampilkan chip kode group terpilih; kolom Cluster menampilkan konteks `KODE • Nama` category + tombol outline "Edit" + tombol hitam "+ Tambah Cluster"; kolom Sub-cluster serupa dengan "+ Tambah Sub-cluster"), daftar scroll sendiri (`max-h` pola Stitch `max-h-[calc(100vh-130px)]`), tombol putus-putus tambah per kolom (Tambah Group/Category/Sub-cluster; untuk Cluster memakai tombol hitam header seperti Stitch).
- Baris Group/Category: kode mono + nama + `asset_count` unit + chevron + ikon edit/hapus kecil di kanan (keputusan pemilik; tampil hanya bila `useCan` mengizinkan masing-masing — ikon edit membuka modal edit node itu, ikon hapus membuka modal hapus node itu; klik baris tetap memilih). Baris/kartu terpilih: kelas tint oranye Global Constraints.
- Kartu Cluster/Sub-cluster: baris atas `KODE • N Unit` + badge status efektif (Aktif memakai resep ACT `DESIGN.md` — teks+bg+border; Nonaktif memakai resep netral muted+border, karena Stitch tidak memberi contoh), judul `h3`, deskripsi, tombol ikon hapus/edit (dan mata `Eye` hanya pada kartu Cluster = memilih cluster itu). Semua `aria-label` Bahasa Indonesia ("Lihat sub-cluster …", "Edit …", "Hapus …").
- Info footer Stitch (FR-02.5) di bawah grid.
- Keadaan kosong per kolom: ikon Lucide + satu kalimat Indonesia jujur + CTA tambah level itu bila pengguna berizin create. Judul seksi per-tipe, kartu statistik per level lama, latar radial/glass lama **dihapus**.
- `Head title="Klasifikasi Asset"` dan `AssetClassification.layout` breadcrumbs existing dipertahankan persis.

- [ ] **Step 4: Modal hapus sadar-level**

Ganti isi Dialog hapus lama dengan salinan spec: ikon peringatan, judul "Hapus Klasifikasi", deskripsi Stitch, kotak ringkasan target (kode mono, nama, label `Level N`, path `pathLabelOf`), kotak info sadar-level: jumlah = `asset_count` node; frasa akibat = Group → "…memindahkan aset terkait ke status Belum Terklasifikasi (FR-02.5)…"; level lain → "…aset tetap terklasifikasi pada level di atasnya…"; bila ada keturunan, kalimat tambahan hitungan per level dari `descendantBreakdown` existing ("…dan ikut menghapus N Kategori…"). Footer [Batal] / [Hapus Klasifikasi] merah (`bg-destructive` token) dengan spinner "Menghapus..." saat proses seperti perilaku existing. Logika `handleDelete` existing (route per level, toast, reset seleksi bila yang terhapus adalah yang terpilih) dipertahankan.

- [ ] **Step 5: Izin (useCan) pada seluruh kontrol mutasi**

Grep gate backend (`asset.classification.create/edit/delete`) padanannya di frontend dengan `const { can } = useCan()` (hook existing di `@/hooks/use-can`): tombol header tambah, tombol tambah putus-putus/hitam per kolom, ikon edit/hapus baris-kartu, tombol Edit header kolom, dan pemicu modal dari mana pun disembunyikan bila tidak berizin. Navigasi kolom, pencarian, filter, ikon mata tidak digate tambahan. (Review Focus 4.)

- [ ] **Step 6: Verify**

Run: `npm run types:check && npm run build`. Lalu skenario browser manual (dev server existing repo), dicatat hasilnya di PR:
1. Muat halaman dengan data seed existing: GRP-01 dan CAT-01 pertamanya terpilih, kartu Cluster tampil.
2. Review Focus 3: cari nama Sub-cluster di cabang lain → leluhurnya tampil di kolom atas; klik hasil → rantai seleksi penuh.
3. Review Focus 2: nonaktifkan Group terpilih lewat modal Edit → subtree hilang pada filter Aktif dan seleksi ter-reset ke hasil terlihat pertama; aktifkan lagi → subtree kembali.
4. Review Focus 4: login sebagai user hanya berizin lihat (role seeded `staff-asset` bila bisa dipakai di env ini; bila tidak, verifikasi nilai `can(...)` di React devtools/console) → tidak ada kontrol mutasi, kolom tetap bisa dipilih.
5. Review Focus 5: tenant kosong (atau samarkan query ke hasil nol) → keadaan kosong tiap kolom punya CTA tambah Group, strip statistik 0 tanpa NaN.
6. CRUD penuh satu node tiap level lewat modal; hapus Group berisi aset → kembali ke halaman, aset terkait tampil "Belum Terklasifikasi" di halaman aset.

- [ ] **Step 7: Commit**

```bash
git add resources/js/pages/asset-classification.tsx resources/js/lib/classification-levels.tsx
git commit -m "feat(classification): cascading explorer desktop mengikuti Stitch"
```

---

### Task 4: Mobile — statistik kartu, mode pill, picker konteks, kartu expand

**Files:**
- Modify: `resources/js/pages/asset-classification.tsx` (bagian mobile; state/derivasi Task 3 dipakai ulang)
- Create: `resources/js/components/classification/mobile-context-picker.tsx`

**Interfaces:**
- Consumes: `selection`, `visibleTree`, `classification_stats`, `pathLabelOf`/`buildParentOptions` dari Task 3; komponen `Sheet` existing.
- Produces: `ClassificationContextPicker` dengan props `{ open: boolean; onOpenChange: (open: boolean) => void; groups: ClassificationNode[]; groupId: string | null; categoryId: string | null; query: string; onSelect: (groupId: string, categoryId: string) => void }` — daftar Group efektif-aktif dari `groups`, ketuk group → daftar Category miliknya, ketuk category → `onSelect` lalu tutup. Keduanya difilter kata kunci `query` bila terisi (pencocokan nama/kode simpel di komponen).

- [ ] **Step 1: Buat `ClassificationContextPicker`**

`Sheet` sisi bawah/kanan mengikuti pola Sheet existing di repo (cek pemakaian `SheetContent side=` di codebase): judul "Pilih Klasifikasi", tahap 1 daftar Group (kode mono, nama, `asset_count` unit, chevron), tahap 2 daftar Category milik group yang diketuk dengan tombol kembali ke tahap 1. Penyaringan kata kunci diterapkan pada tahap yang sedang tampil. Baris terpilih sekarang ditandai tint oranye.

- [ ] **Step 2: Layout mobile di halaman (`<md`)**

Ekstrak kelas dari file HTML screen mobile (resource name di Global Constraints). Struktur di bawah header mobile shell existing:

- Baris judul konten: judul "Klasifikasi Aset" + tombol oranye "Tambah" (`bg-accent-brand` dengan ink token accent-ink, ikon `Plus`) — hanya tampil bila berizin create; membuka modal tambah dengan logika level bawaan Task 3.
- Tiga kartu statistik horizontal sesuai screen mobile (`min-w` + scroll-snap pola existing di repo bila ada): Total Klasifikasi (angka besar + label "Item"), Terklasifikasi (persen + angka + "Aset"), Belum (persen + angka + "Aset") dari `classification_stats` yang sama.
- Input cari (placeholder sama) dan baris pill tingkat yang bisa di-scroll Semua Tingkat/Group/Category/Cluster/Sub-cluster dengan `mode` lokal: `group | category | cluster | subcluster`. Semua Tingkat berperilaku seperti Cluster.
- Baris path konteks: dua baris teks `KODE • Nama ›` (group, category) — ketuk di mana pun membuka `ClassificationContextPicker`; tombol panah atas (`ArrowUp`/`ChevronsUpDown` padanan `arrow_upward`) melakukan hal yang sama. Baris hanya tampil bila mode cluster/subcluster.
- Daftar sesuai mode pill (keputusan pemilik):
  - `group`: baris Group (kode, nama, unit, chevron, ikon edit/hapus tergate izin). Ketuk baris (bukan ikon) → `selectGroup` dan mode menjadi `category`.
  - `category`: baris Category dari group terpilih (ikon sama). Ketuk → `selectCategory` dan mode menjadi `cluster`.
  - `cluster`: kartu Cluster seperti screen mobile Stitch (kode • label level • badge status efektif, judul, unit, deskripsi, mata/edit/hapus tergate, baris teks aksen "Sub-cluster ›" yang meng-expand daftar Sub-cluster di dalam kartu; di dalam expand ada tombol tambah Sub-cluster tergate izin).
  - `subcluster`: kartu Cluster yang sama dengan semua expand Sub-cluster terbuka.
- Kotak info FR-02.5 yang sama dengan desktop.
- Modal Tambah/Edit/Hapus pada mobile memakai `Dialog` responsif Task 2/3 apa adanya (tidak ada Sheet form khusus).

- [ ] **Step 3: Verify**

Run: `npm run types:check && npm run build`. Skenario browser pada lebar 390px (mode mobile):
1. Judul, tombol Tambah oranye, tiga kartu statistik, search, dan pill tampil sesuai screen mobile.
2. Pill Group → daftar group; pilih group → mode Category; pilih category → kartu Cluster. Ikon edit/hapus visible sesuai izin.
3. Ketuk baris path → picker dua tahap; memilih category menutup picker dan mengubah konteks + daftar kartu.
4. Expand "Sub-cluster ›" pada satu kartu; mode pill Sub-cluster membuka semua expand.
5. Modal tambah dari tombol Tambah bisa diisi dan disimpan pada viewport mobile tanpa overflow horizontal.

- [ ] **Step 4: Commit**

```bash
git add resources/js/pages/asset-classification.tsx resources/js/components/classification/mobile-context-picker.tsx
git commit -m "feat(classification): tampilan mobile klasifikasi mengikuti Stitch"
```

---

### Task 5: Cleanup komponen lama dan verifikasi menyeluruh

**Files:**
- Delete (bila tak ada pemakai): `resources/js/components/classification/classification-detail-panel.tsx`, `resources/js/components/classification/tree-node-row.tsx`
- Modify (bila ekspornya yatim setelah penghapusan): `resources/js/lib/classification-levels.tsx`

**Interfaces:**
- Consumes: hasil Task 3–4 (halaman tidak lagi mengimpor kedua komponen).
- Produces: tidak ada interface baru; halaman dan komponen baru adalah satu-satunya permukaan UI klasifikasi.

- [ ] **Step 1: Verifikasi pemakai sebelum menghapus**

Run: `grep -rn "classification-detail-panel\|tree-node-row\|ClassificationDetailPanel\|TreeNodeRow" resources/js --include="*.tsx" --include="*.ts"` dan `graphify query "ClassificationDetailPanel TreeNodeRow pemakai"`. Bila ada pemakai di luar halaman klasifikasi, **jangan hapus** — file dibiarkan dan dicatat di PR. Bila tidak ada, hapus kedua file dengan `git rm`.

- [ ] **Step 2: Bersihkan ekspor yatim di `classification-levels.tsx`**

Setelah penghapusan, grep pemakaian tiap ekspor (`LEVEL_TINTS`, `LEVEL_SHORT`, `LevelIcon`). Ekspor tanpa pemakai dihapus; ekspor yang masih dipakai halaman lain dipertahankan apa adanya.

- [ ] **Step 3: Verifikasi penuh**

Run berurutan:
```bash
php artisan test --compact tests/Feature/AssetClassificationTest.php tests/Feature/ClassificationTypeTest.php
vendor/bin/pint --dirty --format agent
npm run types:check
npm run build
npm run format:check   # bila gagal hanya pada file tugas, jalankan: npx prettier --write <file tugas>
graphify update .
```
Lalu satu putaran browser desktop + mobile Task 3 langkah 6 dan Task 4 langkah 3 pada build terakhir, termasuk toggle mode gelap sepintas (token parity, tidak ada hex terang yang bocor).

- [ ] **Step 4: Commit**

```bash
git add -A resources/js/components/classification resources/js/lib/classification-levels.tsx graphify-out
git commit -m "chore(classification): hapus komponen tree/detail lama & perbarui graf"
```

Pesan mengikuti gaya repo bila berbeda; `graphify-out` ikut hanya bila repo memang meng-commit-nya (cek `git status`).
