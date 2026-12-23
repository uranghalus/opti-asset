# Master Item Redesign (FigCraft / DESIGN.md v4) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `resources/js/pages/items/Index.tsx` total — layout, typography, warna, ringkasan populasi, tabel, panel editor persisten — mengikuti frame FigCraft `16851`/`17829` dan bagian "Data Aset & Detail Aset — FigCraft (v4.2)" di `DESIGN.md`, dengan perluasan backend kecil (`brand` + `useful_life_years` + relasi assets + stats).

**Architecture:** Satu halaman React (`items/Index.tsx`) + pemanggilan Wayfinder yang sudah ada. Backend: migrasi kecil pada `items`, `withCount('assets')` di `ItemController@index`, stats jujur di controller. Sidebar/shell/arsitektur lain tidak menyentuh. Tidak ada field palsu — setiap angka/kolom diambil dari tabel nyata.

**Tech Stack:** Laravel + Inertia v3 + React 19 + Tailwind v4 (token `fc-*`), shadcn/ui, lucide-react, Wayfinder.

**Spec:** Rencana desain sesi (approved user 2026-12-21): "Perluas backend" + "Panel editor persisten kanan". Sumber visual: frame FigCraft `16851` (desktop 1280×1037) & `17829` (mobile 390×996) pada `opti-asset.figcraft` + `DESIGN.md`.

## Global Constraints

- Copy Bahasa Indonesia; semua label/aria-label Bahasa Indonesia.
- Semua warna via token `fc-*` (`bg-fc-panel`, `bg-fc-track`, `border-fc-border`, `text-fc-ink`, `text-fc-ink-muted`, `text-fc-primary`, `bg-fc-primary`, `-tint`/`-ink` per hue) — **tanpa hex literal di komponen**.
- Tipografi: judul `Plus Jakarta Sans` (`font-jakarta`), body/meta `Inter` (`font-sans`), kode/umur-populasi `Noto Sans Mono` tabular-nums (`font-mono` + `tabular-nums`).
- Radius kartu 10px (`rounded-[10px]`), border 1px `fc-border`, `shadow-fc` (`0 1px 0 rgba(0,0,0,.04)`) — satu-satunya elevasi.
- Status/tipe bukan dekorasi; no glassmorphism; no hover-lift; motion 150–200ms feedback-only.
- Tidak ada data contoh/statis; empty state jujur; segmen/umur nol disembunyikan, tidak dipalsukan.
- Empty states + toast Bahasa Indonesia; hapus via dialog konfirmasi; batch-assign tetap fungsional.
- Touch targets ≥ 44px; status lock 5 warna tidak dipakai untuk dekorasi.
- Dark mode parity (semua warna `fc-*` sudah punya varian gelap; pastikan teks di atas tint memakai varian `-ink`).

## Review Focus

- **Stats vs data paginasi:** kartu ringkasan HARUS menghitung **semua** items tenant (bukan hanya halaman) — `Item::count()`, bukan `items.total` per halaman. Test harus memverifikasi stats tidak berubah saat filter/pagination berubah.
- **Validasi `useful_life_years` / `brand`:** integer 0–100 nullable, brand string ≤255 nullable. Test kirim nilai invalid (mis. 101, string) → 422.
- **Edit panel:** klik baris tidak boleh menutup dialog atau reset state yang tidak relevan; Reset harus mengembalikan form ke nilai item asli sebelum edit. Test: klik kanan baris A → edit → Reset → form berisi A, bukan B.
- **Bulk assign:** `batchCategory` tidak boleh menghapus seleksi sebelum sukses; toast menampilkan jumlah item yang sebenarnya diterima.
- **Mobile ↔ desktop:** workspace dua kolom di ≥ `lg`; kartu bertumpuk di < `lg`; dialog mobile tetap fungsional. Tidak ada markup terduplikasi yang menyimpang dari field.

---

### Task 1: Backend migration — `brand` + `useful_life_years` + relasi assets + stats

**Files:**
- Create: `database/migrations/2026_12_21_120000_add_brand_and_useful_life_years_to_items_table.php`
- Modify: `app/Models/Item.rs` → `app/Models/Item.php`
- Modify: `database/factories/ItemFactory.php`
- Modify: `app/Http/Requests/StoreItemRequest.php`, `app/Http/Requests/UpdateItemRequest.php`
- Modify: `app/Http/Controllers/ItemController.php`
- Test: `tests/Feature/ItemTest.php`

**Interfaces:**
- Consumes: `Tenant::current()` (global scope sudah aktif), `Item` (existing)
- Produces:
  - `Image new Item::assets(): HasMany<Asset>` (`hasMany(Asset::class, 'item_id')`)
  - `Item::query()->withCount('assets')->...` → `items.data[]` setiap item memiliki `assets_count: int`
  - `items` payload: `pagination` (existing), `stats: { total:int, categories_used:int, assets_linked:int, unused:int }`
  - Request validation: `'brand' => ['nullable', 'string', 'max:255']`, `'useful_life_years' => ['nullable', 'integer', 'min:0', 'max:100']`

- [ ] **Step 1: Write the failing migration test**

```php
// tests/Feature/ItemTest.php
public function test_items_have_brand_and_useful_life_years(): void
{
    $item = Item::factory()->create(['brand' => "Apple · 18GB/512GB", 'useful_life_years' => 4]);

    $this->actingAs($this->user)->get(route('tenant.items.index', ['tenant' => $this->tenant->code]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('stats')
            ->where('stats.total', 1)
            ->where('stats.unused', 1)
            ->where('stats.assets_linked', 0));
}
```

- [ ] **Step 2: Run test — expected FAIL**
  Run: `php artisan test --compact tests/Feature/ItemTest.php --filter=test_items_have_brand_and_useful_life_years`
  Expected: FAIL (no `brand` column / no `stats` key)

- [ ] **Step 3: Add columns + extend model**

Migration: `$table->string('brand')->nullable(); $table->unsignedSmallInteger('useful_life_years')->nullable();`

`Item.php`: fillable `['code','name','brand','category_id','department_id','useful_life_years','description']`, docblock `@property string|null $brand` / `@property int|null $useful_life_years`, dan `assets()` (HasMany).

`ItemFactory`: `'brand' => fake()->optional()->words(2, true) . ' · ' . fake()->numerify('##GB/###GB')`? — tidak: factory HARUS deterministik/sederhana, gunakan `'brand' => fake()->optional(0.7)->words(2, true)`, `'useful_life_years' => fake()->optional()->numberBetween(1, 15)`.

- [ ] **Step 4: Wire controller**

`ItemController@index` — tambah `->withCount('assets')` ke query paginasi; tambah `$stats` yang dihitung SECARA GLOBAL (bukan per halaman):

```php
$stats = [
    'total' => Item::query()->count(),
    'categories_used' => Item::query()->whereNotNull('category_id')->distinct()->count('category_id'),
    'assets_linked' => Asset::query()->whereNotNull('item_id')->count(),
    'unused' => Item::query()->whereDoesntHave('assets')->count(),
];
```

Sertakan `'stats' => $stats` di `Inertia::render(...)`. Jangan mengubah `items.data` (asset_count sudah via withCount).

- [ ] **Step 5: Validation requests**

Tambahkan baris validasi `brand` dan `useful_life_years` ke kedua requests (sisi store & update). Tambah test:

```php
public function test_store_rejects_invalid_useful_life_years(): void
{
    $this->actingAs($this->user)->post(route(...), ['name' => 'Baru', 'code' => 'ITM-XL', 'useful_life_years' => 101])
        ->assertSessionHasErrors('useful_life_years');
}

public function test_index_exposes_assets_count_per_item(): void
{
    Item::factory()->count(2)->create()->each(fn ($i) => Asset::factory()->count(3)->create(['item_id' => $i->id]));
    // GET index → where items.data.0.assets_count == 3
}
```

- [ ] **Step 6: Run tests + Pint**

Run: `php artisan test --compact tests/Feature/ItemTest.php` → semua PASS. `vendor/bin/pint --dirty --format agent`.

- [ ] **Step 7: Commit**

```bash
git add database/migrations/2026_12_21_120000_* app/Models/Item.php database/factories/ItemFactory.php app/Http/Requests/StoreItemRequest.php app/Http/Requests/UpdateItemRequest.php app/Http/Controllers/ItemController.php tests/Feature/ItemTest.php
git commit -m "feat(items): tambah brand, useful_life_years, assets_count & stats"
```

---

### Task 2: Rewrite items/Index.tsx — FigCraft v4 layout + dialogs + panel editor

**Files:**
- Rewrite: `resources/js/pages/items/Index.tsx` (~1268 baris → pendekatan terstruktur; tetap satu file karena data-flow kompleks, tapi disusun ulang)
- Modify (hanya minor): `resources/js/pages/items/` — no new components unless file grows; keep single file per repo pattern (`asset-transfers/Index.tsx` single big file is established)

**Interfaces:**
- Consumes (dari Task 1): `items.data[]` (dengan `assets_count`), `items.total/from/to/last_page/links`, `stats: { total, categories_used, assets_linked, unused }`, `categories`, `departments`, `filters`
- Produces: halaman lengkap `items/Index.tsx` — tidak mengubah props/payload backend

- [ ] **Step 1: Kontrak UI (spec step)**

Struktur JSX target (desktop ≥ `lg`, mobile < `lg` via `hidden lg:*`):

1. **Intro** — flex justify-between: [icon tile + h1 "Master Item" + p deskripsi] + [Button indigo `Tambah Item`].
2. **Summary strip** — grid `grid-cols-2 xl:grid-cols-4`, 4 kartu (radius `[10px]`, border, `bg-tint`, `shadow-fc`):
   - Total Item (teal, `Package`) — value `stats.total` (fmt `id-ID`)
   - Klasifikasi Terhubung (indigo, `FolderTree`) — value `stats.categories_used`
   - Unit Terkait (sky, `Boxes`) — value `stats.assets_linked` + unit "Unit"
   - Belum Dipakai (violet, `Unplug`) — value `stats.unused` + unit "Item"
   - Tiap kartu punya tooltip Info 28px (aria-label Bahasa Indonesia).
3. **Workspace** — grid `xl:grid-cols-[1fr_360px]` gap-6:
   - **Kiri (daftar)** — kartu border `rounded-xl` border-fc-border bg-card p-4:
     a. Toolbar: search (ikon + kbd `/`) full-width; row select (Kategori / Departemen / Urutkan) 44px radius 13; `border-b` separator.
     b. Desktop table (`hidden lg:block`): header `KODE / NAMA / KLASIFIKASI / UMUR / POPULASI / AKSI` (11px uppercase `fc-ink-muted`), kolom checkbox (select-all state `allSelected`), row 68–84px: kode mono indigo-ink + nama 13/600 + merek meta, chip kategori + meta departemen, umur "N Tahun" / "—", pill populasi "N Unit", tombol Ubah (ghost, `size-8`) + Hapus (ghost, destructive).
     c. Mobile cards (`lg:hidden`): kartu `rounded-[10px] border` padding: badge kode+umur, nama (font-jakarta 16/600), meta merek/kategori/departemen, pill populasi + tombol Ubah/Hapus/Detail.
     d. Empty state jujur: "Belum ada item" / "Tidak ada hasil pencarian" + CTA Hapus filter / Tambah Item.
     e. Pagination footer (Sebelumnya/halaman/Selanjutnya + "Menampilkan X–Y dari Z").
   - **Kanan (panel editor)** — `hidden lg:flex flex-col sticky top-6 h-fit` `w-[360px]` kartu border + header:
     header: ikon (`Pencil`/`Plus`) + judul "Detail & Ubah Item" + badge mode (Tambah/Ubah).
     form: Kode (mono, autoFocus — hanya pada mode tambah), Nama, Merek/Tipe (`brand`), Kategori + Departemen (select), Umur Ekonomis (number, tahun), Deskripsi (input). Error inline (`aria-describedby`). Tombol bawah: `Simpan Item` (primary) + `Reset` (outline). Nama mode: `formMode: 'create' | 'edit'` + `editingItem: Item | null`.
     — Klik baris → `openEdit(item)`; klik "Tambah Item" → `resetForm()` (mode create).
     — Reset: mengembalikan form ke nilai item asli saat edit; clear saat create.
     — Submit memanggil `form.patch`/`post` dengan `only: ['items','stats','filters']` + preserveState.
4. **Bulk bar** — sticky `bottom-4` muncul saat `selected.size > 0`: "N item dipilih" + Batal + "Assign Kategori".
5. **Mobile create/edit** — Dialog (sama dengan Task 2 reuse) untuk buat/edit; mobile tidak pakai panel; `lg:hidden`.
6. **Delete Dialog** — tetap; `toast.success('Item berhasil dihapus.')`.
7. **Bulk assign Dialog** — tetap (assign kategori).

- [ ] **Step 2: Write/adjust page test**

Tidak ada halaman test unit UI; verifikasi = `npm run build` + visual smoke (preview). Tambahkan test render-level minimal via `php artisan test` (sudah ada — Task 1 tetap hijau).

- [ ] **Step 3: Implement `Index.tsx`**

Deskripsi struktur kode (pesan implementer): rewrap satu `export default function ItemsIndex()` yang mengelola seluruh state (search/sort/category/department/selected/formOpen/editing/deleting/assignOpen/form/editingItem/formMode) + konstan `ALL`, `SORT_OPTIONS`, `EMPTY_FORM`. Render bersarang: `<Intro/>`, `<SummaryStrip/>`, `<CatalogCard/>` (toolbar + table + mobile cards + empty + pagination), `<EditorPanel/>`, `<MobileCreateDialog/>`, `<DeleteDialog/>`, `<AssignDialog/>`, `<BulkBar/>`.

- [ ] **Step 4: Build + typecheck**

Run: `npm run build 2>&1 | tail -20` → sukses tanpa error TS.
Run: `php artisan test --compact tests/Feature/ItemTest.php` → hijau.

- [ ] **Step 5: Visual smoke**

Jalankan dev server (`php artisan serve` + `npm run dev` or `composer run dev`), kunjungi `/{tenant}/items`, screenshot desktop (1440) & mobile (390), bandingkan dengan frame `16851`/`17829` → fix bug visual pada satu batch. Gunakan browser tools available (browser skill) jika terpasang; kalau bukan, catat diff tersisa.

- [ ] **Step 6: Commit**

```bash
git add resources/js/pages/items/Index.tsx
git commit -m "feat(items): redesign Master Item — FigCraft layout + panel editor"
```

---

## Execution

Implement Task 1 → Task 2 berurutan; setiap task berakhir dengan commit. Setelah Task 2, jalankan `graphify update .` (AST-only) sesuai aturan AGENTS.md dan laporkan perubahan graf.
