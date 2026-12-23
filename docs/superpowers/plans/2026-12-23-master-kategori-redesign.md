# Master Kategori Redesign (FigCraft / DESIGN.md v4) — Implementation Plan

**For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/superpowers/specs/2026-12-23-master-kategori-redesign-design.md` (disetujui pemilik project 2026-12-23, varian frame FigCraft **28080** desktop / **28590** mobile).

**Goal:** Tulis ulang `resources/js/pages/categories/Index.tsx` mengikuti pola FigCraft Master Item (`resources/js/pages/items/`): hapus glassmorphism/gradient, tambah 4 kartu ringkasan, pill level klasifikasi, filter bar desktop + panel mobile, tabel desktop + kartu mobile, paginasi window, bulk bar, dan dialogs opaque. Backend `CategoryController@index` menambah `stats`, `level_counts`, `item_count` per kategori, filter `level`/`group`/`status`/`per_page`, dan perbaikan N+1 `chain` (peta in-memory).

**Architecture:** Satu halaman React `categories/Index.tsx` + komponen baru di `resources/js/pages/categories/components/` (mengikuti struktur `items/components/`). Backend: hanya `CategoryController@index` + helper serialisasi; route aksi tulis (`store`/`update`/`destroy`/`destroyBulk`/`generate`) tidak berubah. Tidak ada migrasi database. Tidak ada field/data palsu — semua angka dari tabel nyata.

**Tech Stack:** Laravel + Inertia v3 + React 19 + Tailwind v4 (token `fc-*`) + shadcn/ui + lucide-react + Wayfinder.

## Global Constraints

- Copy Bahasa Indonesia; perbaiki mojibake (`Aâ€“Z` → `A–Z`).
- Semua warna lewat token `fc-*` / shadcn (`bg-fc-panel`, `border-fc-border`, `text-fc-ink`, `text-fc-ink-muted`, `bg-fc-primary`, `shadow-fc`, tint per-tone dengan teks varian `-ink`/`-deep`). **Tanpa hex literal.**
- Judul & angka: `font-jakarta` + `tabular-nums`; UI: Inter; kode: mono + `tabular-nums` (Code Face Rule).
- **No-Glass Rule:** tanpa `backdrop-blur`, `glass-*`, gradient dekoratif, glow, hover-lift (`translate/scale`); transisi hanya warna/border/opacity 150–200ms.
- Touch target ≥44px (ikon-only `aria-label` Bahasa Indonesia; pill kecil pakai `compactHitArea` pseudo-element).
- Satu `h1` per viewport: desktop via `usePageHeader` (header shell), mobile via blok judul konten `lg:hidden`.
- Dark-mode parity (semua sudah lewat token).
- Prop existing tidak diganti namanya: `categories`, `groups`, `optionCategories`, `optionClusters`, `optionSubClusters`, `filters` + field item `id,name,code,classification_type,classification_id,chain,created_at` — hanya ditambah (`item_count`; `stats`, `level_counts`, `filters.level/group/status/per_page`).
- Gate/permission name tidak berubah: `asset.category.view|create|edit|delete`; frontend menyembunyikan aksi via `useCan`, backend Gate tetap sumber kebenaran.
- `per_page` hanya `[8, 16, 32]`, default 8; nilai asing jatuh ke 8.
- Partial reload props: `CATALOG_PARTIAL_PROPS = ['categories', 'stats', 'level_counts', 'groups', 'filters']`.
- Verifikasi tiap task: `php artisan test --compact tests/Feature/CategoryTest.php`, `vendor/bin/pint --dirty --format agent`, `npm run types:check`, `npm run lint:check`.

## File Structure

- Modifikasi: `app/Http/Controllers/CategoryController.php` (index + helper), `resources/js/pages/categories/Index.tsx` (tulis ulang), `tests/Feature/CategoryTest.php` (update + tambah test).
- Baru (frontend, mengikuti pola `items/components/`):
  - `resources/js/pages/categories/components/types.ts` — `CategoryRecord`, `ChainNode`, `CatalogStats`, `LevelCounts`, `GroupFacet`, `ClassificationOption`, `Filters`, `PaginatedData`, `PageProps`, `CATEGORY_PARTIAL_PROPS`.
  - `resources/js/pages/categories/components/category-tokens.ts` — label level, `SORT_OPTIONS`/`STATUS_OPTIONS`/`PER_PAGE_OPTIONS` (dash benar), re-export `summaryTones`/`numId`/`compactHitArea` yang tersedia, peta tone group.
  - `resources/js/pages/categories/components/category-summary-cards.tsx` — 4 kartu (teal/indigo/sky/amber).
  - `resources/js/pages/categories/components/category-filters.tsx` — `CategorySearchInput` (shortcut `/`), `CategoryLevelPills`, `CategoryDesktopFilterBar`, `CategoryMobileFilterPanel`.
  - `resources/js/pages/categories/components/category-badges.tsx` — `CategoryGroupTile`, `CategoryLevelBadge`, `CategoryUsageLink`, `CategoryPath` (jalur klasifikasi dengan `title`).
  - `resources/js/pages/categories/components/category-table.tsx` — tabel desktop (caption sr-only, checkbox `aria-label`).
  - `resources/js/pages/categories/components/category-mobile-cards.tsx`.
  - `resources/js/pages/categories/components/category-pagination.tsx` — reuse `buildPageWindow` dari `items/components/item-pagination.tsx`.
  - `resources/js/pages/categories/components/category-dialogs.tsx` — form tambah/edit (cascade 4 select + preview kode), konfirmasi hapus (menyebut item terdampak), hapus terpilih, dialog "Buat dari Klasifikasi".
- Tidak mengubah: routes, sidebar, shell, `GenerateCategoriesFromClassificationsAction`, model `Category` (relasi `items()` sudah ada), `CategoryFactory`.

## Review Focus

- **Stats dihitung atas seluruh kategori tenant**, tidak terpengaruh filter/pagination (pola Master Item); `level_counts` dihitung dengan predikat `search + group + status` **sebelum** filter `level`.
- **Tidak ada N+1**: satu request memuat 4 tabel klasifikasi sekali (`AssetGroup`, `AssetCategory`, `AssetCluster`, `AssetSubCluster` keyed by id), chain + filter group dibangun dari peta in-memory. `Category::chainFor()` tetap untuk pemanggil lain.
- **Seleksi bulk dibersihkan** saat filter/search/sort/halaman/per_page berubah dan setelah mutasi sukses.
- **Rantai tenant-safe**: agregat memakai `Category::query()` / `Item::query()` (global scope `BelongsToTenant`), sama seperti pola `ItemController`.

---

### Task 1: Backend — `CategoryController@index` stats, level_counts, filter baru, anti-N+1

**Files:**
- Modify: `app/Http/Controllers/CategoryController.php`
- Modify: `tests/Feature/CategoryTest.php`

**Interfaces:**
- Consumes: model `Category` (relasi `items()` → `Item::class` FK `category_id`), enum `ClassificationLevel`, global scope tenant.
- Produces (kontrak props untuk Task 2):

```php
'stats' => [
    'total_categories' => int,        // semua kategori tenant
    'linked_classification' => int,   // classification_type & classification_id tidak null
    'used_categories' => int,         // memiliki >=1 item (items.category_id)
    'unused_categories' => int,       // tidak memiliki item
    'linked_items' => int,            // total item tenant dengan category_id terisi
],
'level_counts' => ['all' => int, 'GROUP' => int, 'CATEGORY' => int, 'CLUSTER' => int, 'SUBCLUSTER' => int],
'filters' => ['search' => string, 'sort' => string, 'level' => string, 'group' => string, 'status' => string, 'per_page' => int],
// tiap categories.data.*: + 'item_count' => int (withCount('items'))
```

- `chain` tetap bentuk `array{level,id,code,name}` tapi dibangun dari peta in-memory (`buildClassificationMaps()` private helper, pola `ItemController::buildClassificationMap()` L331).
- Grup tetap prop `groups` (kolom `id,code,name`, urut `sort_order` lalu `name`) — untuk opsi form cascade dan select Golongan.

**Steps:**

- [ ] **Step 1: Tulis test gagal** di `tests/Feature/CategoryTest.php`:
  - `test_index_provides_catalog_stats` — buat kategori (linked/unlinked classification, dengan/tanpa item via `Item::factory()` dengan `category_id`), assert `stats.*` benar atas semua kategori meski pagination/filter aktif.
  - `test_index_provides_level_counts_and_filters_by_level` — kategori di tiap `ClassificationLevel`, assert `level_counts` + filter `?level=GROUP` hanya level itu.
  - `test_index_filters_categories_by_group` — kategori tiap level yang berada di bawah satu AssetGroup: terjawab lewat peta in-memory (GROUP: `classification_id = groupId`; level lain: `classification_id IN node di bawah group`); kategori tanpa klasifikasi tidak muncul saat filter group; nilai asing diabaikan.
  - `test_index_filters_categories_by_usage_status` — `status=used|unused` sesuai `whereHas/whereDoesntHave('items')`.
  - `test_index_limits_per_page_values` — `per_page=16` dihormati; `per_page=7` jatuh ke 8; default 8.
  - `test_index_serializes_item_count_per_category` — `categories.data.0.item_count` integer.
  - `test_stats_and_filters_respect_tenant_isolation` — kategori tenant lain tidak ikut di stats/level_counts.
  - Update `test_index_renders_categories_with_pagination`: default 8 (`has('categories.data', 8)`, `per_page` 8, `last_page` 3 dari 20) + assert `->has('stats')->has('level_counts')->where('filters.per_page', 8)`.
- [ ] **Step 2: Jalankan, pastikan FAIL** — `php artisan test --compact tests/Feature/CategoryTest.php`
- [ ] **Step 3: Implementasi `index()`**:
  - Whitelist konstanta private: `ALLOWED_PER_PAGE = [8, 16, 32]`, `USAGE_FILTERS = ['used', 'unused']`, `SORTS = ['name','-name','code','-code']`; `level` divalidasi `ClassificationLevel::try_from`, asing → `''`.
  - Muat peta klasifikasi sekali: `$this->buildClassificationMaps()` mengembalikan `groups`, `categoriesById`, `clustersById`, `subClustersById`, `node_ids_by_group` (map `level => [ids]` in-memory: cluster→category→group, subcluster→cluster→category→group).
  - Query dasar: `Category::query()` + `when(search)` (name/code like — existing), `when(level)`, `when(group)` (satu `where(function)` orWhere per level dari peta; group tak dikenal → diabaikan; hasil `whereRaw('1=0')` hanya bila group valid tanpa node), `when(status)` (`whereHas('items')`/`whereDoesntHave('items')`).
  - `level_counts`: query clone dengan predikat search+group+status, `->selectRaw('classification_type, count(*) aggregate')->groupBy('classification_type')` + `all` = `count()`; kunci `GROUP/CATEGORY/CLUSTER/SUBCLUSTER` (kategori null classification hanya masuk `all`).
  - `stats` dari query penuh tanpa filter (pola ItemController L226): `count()`, `whereNotNull('classification_type')->whereNotNull('classification_id')->count()`, `whereHas('items')->count()`, `whereDoesntHave('items')->count()`, `Item::query()->whereNotNull('category_id')->count()`.
  - Paginasi: `->withCount('items')->orderBy(...)->paginate($perPage)->withQueryString()`; `through(fn (Category $c) => $this->serialize($c, $maps))` — `serialize()` menerima peta dan membangun `chain` in-memory (group→category→cluster→subcluster sesuai chainFor lama; tetap pakai kolom `code`), **tanpa** memanggil `Category::chainFor()` per baris.
  - Props Inertia: existing dipertahankan + `stats`, `level_counts`; `filters` ditambah `level`, `group`, `status`, `per_page` (tipe int).
  - `store()`/`update()` tidak berubah perilakunya (tetap `chainFor` validasi + `buildCode`); hanya `index` pakai peta.
- [ ] **Step 4: Jalankan test sampai PASS** + `vendor/bin/pint --dirty --format agent`.
- [ ] **Step 5: Regresi** — `php artisan test --compact tests/Feature/CategoryTest.php tests/Feature/ItemTest.php tests/Feature/ItemCategoryLocationGateTest.php` (test `test_index_serializes_the_classification_chain` existing harus tetap lulus tanpa mengubah bentuk chain).
- [ ] **Step 6: Commit** — `git add -A && git commit -m "feat(categories): stats, level_counts, filter level/group/status dan anti-N+1 chain untuk Master Kategori"`

---

### Task 2: Frontend — tulis ulang `categories/Index.tsx` + komponen mengikuti frame FigCraft 28080/28590

**Files:**
- Create: `resources/js/pages/categories/components/{types,category-tokens,category-summary-cards,category-filters,category-badges,category-table,category-mobile-cards,category-pagination,category-dialogs}.{ts,tsx}`
- Rewrite: `resources/js/pages/categories/Index.tsx`

**Interfaces:**
- Consumes: kontrak props Task 1; `usePageHeader` dari `@/components/page-header-context`; `useCan` dari `@/hooks/use-can`; Wayfinder `@/routes/tenant/categories` (`index,store,update,destroy,destroyBulk,generate`) dan `@/routes/tenant/items` (`index` untuk tautan usage); helper yang bisa dipakai ulang dari `items/components/` (`buildPageWindow`, `numId`, `summaryTones`, `compactHitArea`, `GROUP_TONE_ORDER`, `buildGroupTones`, tile/chip classes — impor langsung, jangan salin bila sudah diekspor).
- Produces: halaman `/categories` FigCraft-compliant; layout tetap `AppSidebarLayout` via `.layout` breadcrumbs `Kategori` (tidak berubah).

**Steps:**

- [ ] **Step 1: `types.ts`** — sesuai kontrak Task 1 (`CategoryRecord` + `item_count`, `CatalogStats`, `LevelCounts`, `Filters` lengkap, `PageProps` dengan `flash.generate_summary` existing).
- [ ] **Step 2: `category-tokens.ts`** — `LEVEL_LABELS` (GROUP→'Golongan', CATEGORY→'Kategori', CLUSTER→'Cluster', SUBCLUSTER→'Sub Cluster'), `SORT_OPTIONS` dengan dash `–` (label: 'Terbaru', 'Nama (A–Z)', 'Nama (Z–A)', 'Kode (A–Z)', 'Kode (Z–A)'), `STATUS_OPTIONS` ('Semua status', 'Dipakai item', 'Belum dipakai'), `PER_PAGE_OPTIONS = [8,16,32]`, `CATEGORY_PARTIAL_PROPS`.
- [ ] **Step 3: Komponen presentasi** (pola 1:1 dengan `items/components/`):
  - `CategorySummaryCards`: 4 kartu `grid-cols-2 lg:grid-cols-4`, tone teal (Total Kategori), indigo (Terhubung Klasifikasi), sky (Dipakai Item), amber (Belum Dipakai); meta `%` dari total; ikon Lucide (`Tags`, `Network`, `Package`, `Inbox`); `section aria-label="Ringkasan master kategori"`.
  - `CategoryLevelPills`: 'Semua (N)' + per level dari `level_counts`, `role="group" aria-label="Filter level klasifikasi"`, aktif `bg-fc-primary text-white dark:text-fc-canvas`, pill `h-6` + `compactHitArea`.
  - `CategoryDesktopFilterBar` (hidden `<lg` → `hidden lg:flex`): search input (shortcut `/`, debounce 350ms, tombol clear, `aria-label`), select Golongan, select Status, select Urutan, select Baris/halaman, tombol "Reset Filter" hanya aktif bila ada filter.
  - `CategoryMobileFilterPanel`: mengikuti pola `ItemMobileFilterPanel` (kontrol lanjutan di balik tombol Filter + badge jumlah filter aktif; footer rentang "Menampilkan 1–8 dari N kategori").
  - `CategoryGroupTile` + `buildGroupTones(groups)` deterministik dari urutan `groups` tenant (sky/teal/violet/amber…); badge level netral (`bg-fc-track text-fc-ink-muted` + ikon); `CategoryUsageLink`: `item_count > 0` → `<a href={indexItems({ tenant, query: { category: id } }).url}>N</a>` (mono tabular-nums) else teks muted `0` non-link dengan title "Belum dipakai item".
  - `CategoryTable` (desktop `hidden lg:block`, `overflow-x-auto`, `<caption class="sr-only">`): kolom checkbox, Kode (mono `text-fc-indigo-ink`), Kategori (tile+nama `font-jakarta`), Jalur Klasifikasi (rantai ` › ` + `title` lengkap; fallback "Tanpa klasifikasi"), Level (badge), Item (usage), Dibuat (`formatDate` id-ID), Aksi (Ubah/Hapus pill 44px hit-area).
  - `CategoryMobileCards` (`lg:hidden`): kartu per kategori (checkbox 44px, tile, kode+badge level, nama `line-clamp-2`+`title`, jalur, footer usage + aksi), terpilih `border-fc-primary/50`.
  - `CategoryPagination`: impor `buildPageWindow` dari items; desktop = rentang + select per_page + nav window dengan ellipsis + `aria-current="page"`; mobile ringkas.
  - `CategoryDialogs`: (a) Form Tambah/Edit `sm:max-w-2xl` opaque `bg-card`: callout netral `bg-fc-panel border-fc-border`, 4 select cascade (Golongan wajib, Kategori/Cluster/SubCluster disabled berjenjang), preview kode otomatis mono, error inline `role="alert"` + `aria-invalid` + `aria-describedby`; (b) Hapus: menyebut nama + "N item akan kehilangan kategori" bila `item_count > 0`; (c) Hapus Terpilih: jumlah kategori + total item terdampak; (d) Buat dari Klasifikasi: dialog konfirmasi yang memanggil `generate` (flash `generate_summary` existing ditampilkan via toast).
- [ ] **Step 4: `Index.tsx`** — orkestrasi mengikuti `items/Index.tsx`:
  - `useCan('asset.category.create|edit|delete')`; state filter lokal disinkronkan dari prop `filters` via pola `prevFilters` useEffect; `reload()` = `router.get(indexRoute({tenant}).url, params, { preserveState: true, preserveScroll: true, replace: true, only: CATEGORY_PARTIAL_PROPS })`; `selected: Set<string>` dibersihkan saat `filters`/halaman berubah (bandingkan serialized filters) dan setelah mutasi sukses.
  - `usePageHeader({ title: 'Master Kategori', subtitle: 'Kelola kategori item berdasarkan struktur klasifikasi aset.', action: canCreate ? { label: 'Tambah Kategori', onClick: openCreate } : null })` — tanpa `tag` (tidak mengarang FR-xx).
  - Blok judul mobile `lg:hidden` (`h1` `font-jakarta text-[18px]`): judul + subjudul; kanan: tombol ikon `Sparkles` 44×44 `aria-label="Buat dari Klasifikasi"` + primary "Tambah".
  - Struktur konten: intro → `CategorySummaryCards` → panel katalog `rounded-[10px] border border-fc-border bg-fc-panel p-6` (header: tile ikon + "Katalog Kategori Item" + deskripsi + tombol outline "Buat dari Klasifikasi" desktop → level pills → filter bar → table/cards → pagination) → bulk bar `sticky bottom-20 md:bottom-4` (hanya saat `selected.size > 0 && canDelete`, jumlah kategori + total item terdampak, Batal + Hapus Terpilih).
  - Loading: indikator `role="status" aria-live="polite"` "Memuat data..." non-blocking + `aria-busy` di area hasil; HAPUS `VibrantBackground`, `glass-*`, `backdrop-blur`, ACCENTS gradient, `hover-lift`.
  - Empty state jujur: "Belum ada kategori" + CTA "Tambah Kategori" (jika boleh create) / "Tidak ada kategori yang cocok" + "Reset Filter".
  - Toast sukses/error Bahasa Indonesia existing dipertahankan; copy tombol "Buat dari Klasifikasi" (bukan "Generate").
- [ ] **Step 5: Verifikasi statis** — `npm run types:check && npm run lint:check && npm run build`.
- [ ] **Step 6: Smoke visual** (browser `composer run dev`/build): light+dark, lebar 1440 & 390; cek satu `h1` per viewport, shortcut `/`, pill level mengubah hasil server-side, usage link ke `/items?category=…`, bulk selection hilang saat ganti filter, dialog form cascade + preview kode, target 44px, tanpa blur/gradient.
- [ ] **Step 7: Commit** — `git commit -m "feat(categories): redesign Master Kategori mengikuti FigCraft frame 28080/28590"`

---

### Task 3: Verifikasi akhir & cleanup

- [ ] `php artisan test --compact` (suite penuh) — semua lulus.
- [ ] `vendor/bin/pint --dirty --format agent` — tidak ada diff.
- [ ] `npm run types:check && npm run lint:check` — bersih.
- [ ] `graphify update .` — graf diperbarui; verifikasi `GRAPH_REPORT.md` ter-generate ulang (hook post-commit atau manual) dan laporkan ke user bila gagal.
- [ ] Konfirmasi `git status` tidak menyisakan file scratch baru di repo; jangan commit `opti-asset.figcraft` bila tidak berubah oleh tugas ini (file graf desain di-update user 15:09 — biarkan apa adanya).

## Execution

Implement Task 1 → Task 2 → Task 3 berurutan; setiap task berakhir dengan commit. Test index Task 1 menjadi bukti kontrak props yang dipakai Task 2. Setelah selesai jalankan `graphify update .` sesuai AGENTS.md.
