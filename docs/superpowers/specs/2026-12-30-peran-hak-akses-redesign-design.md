# Desain: Matriks Peran & Hak Akses di Tab 2 Halaman Karyawan & Pengguna

Tanggal: 2026-12-30
Status: jawaban builder-check sudah masuk; menunggu persetujuan pemilik project
Pendekatan terpilih: **pindahkan halaman peran ke tab "2. Matriks 7 Peran & Hak Akses (FR-11.5)" halaman Karyawan & Pengguna; `/roles` dihapus; peran tetap global (di luar multi-tenant)**

## Maksud dan alasan

Permintaan pemilik project (30 Des 2026): halaman peran (`/roles`, menu sidebar "Peran")
dipindah ke bagian tab **"2. Matriks 7 Peran & Hak Akses (FR-11.5)"** pada halaman
**"Direktori Karyawan & Konfigurasi Pengguna"** (`/{tenant}/employees`,
`resources/js/pages/Employees/Index.tsx`) — tab yang sekarang `disabled` dengan
title "Matriks peran belum tersedia". Peran juga harus tetap **di luar multi-tenant**:
Role/Permission bersifat global (dipakai lintas tenant, tidak punya `tenant_id`, route
tulisnya sudah di luar prefix `{tenant}`).

Keputusan pemilik project saat klarifikasi (30 Des 2026):

- Halaman `/roles` (menu sidebar "Peran") **dihapus** — tab 2 jadi satu-satunya pintu masuk matriks peran.
- Isi tab 2 = **halaman peran penuh** versi FigCraft 31132 / 31687: kartu ringkasan RBAC,
  daftar peran kiri, matriks izin, dialog tambah/ubah/hapus peran.
- Tab hanya untuk pemegang `role.view` (tab disabled untuk yang tidak punya).

## Tujuan

1. Tab 2 halaman Karyawan menjadi matriks RBAC: pilih peran -> lihat/ubah izin per modul ->
   simpan lewat endpoint `roles.permissions.sync` yang sudah ada.
2. Migrasi visual penuh ke bahasa visual FigCraft (token `fc-*`, `shadow-fc`, `font-jakarta`,
   `tabular-nums`) — tanpa glassmorphism/gradient dekoratif.
3. Statistik RBAC dari server (total peran, modul terlindungi, total izin, akun terikat).
4. Filter modul pada matriks, kontrol massal (Pilih Semua / Kosongkan / Mode Baca Saja).
5. Mempertahankan semua aksi existing: tambah peran, ubah nama, hapus (per peran & terpilih),
   pencarian peran (klien), sortir nama; tanpa paginasi (semua peran dimuat sekali).
6. Menghapus `/roles` + item sidebar "Peran"; tidak ada dead link / route yatim.

## Non-goals dan anti-goals

- **Tidak menyentuh** tata letak/konten `resources/js/pages/permissions/Index.tsx` selain
  satu tombol "Kelola Peran" -> diarahkan ke `/{tenant}/employees?tab=matrix` (lihat
  Keputusan 16). Katalog izin tetap menu terpisah, tidak digabung, tidak di-redesign.
- **Tidak mengubah** `database/seeders/RolePermissionSeeder.php` (daftar peran standar tetap
  `administrator`, `manager`, `staff-asset`, `akunting`, dll. — bukan 7 nama FigCraft).
- **Tidak menambah** permission baru (`approve`/`export`) ke katalog; kolom aksi dibentuk dari
  aksi yang benar-benar ada di katalog (`view`, `create`, `edit`, `delete`, `grant`, `revoke`,
  `manage`, `switch` -> label Indonesia).
- **Tidak menambah** `tenant_id` ke tabel roles/permissions (peran global — di luar multi-tenant).
- Anti-goal: glassmorphism, `backdrop-blur`, gradient dekoratif, hover-lift, pill-shaped CTA,
  angka statistik palsu, tautan/aksi mati.

## Keputusan desain (calls — silakan dikoreksi saat review)

1. **Lokasi**: tab kedua halaman `/{tenant}/employees` (`Employees/Index.tsx`), tepat di bawah
   tab "1. Data Karyawan & Relasi Akun". Tab 2 saat ini `disabled` -> diaktifkan.
2. **State tab via query** `?tab=matrix` (pola sama dengan halaman Lokasi: `?tab=units`):
   `tab: 'data' | 'matrix'` di `filters`. Default `'data'`. Partial reload
   `only: ['roleMatrix','permissionGroups','roleStats','filters']` saat pindah tab.
3. **Gerbang akses**: tab 2 hanya untuk pemegang `role.view` — `useCan().can('role.view')`
   (super-admin bypass). Yang tidak punya: tab tetap `disabled` + `aria-disabled="true"` +
   title "Anda tidak punya akses matriks peran". Server: `EmployeeController@index` hanya
   mengirim prop matriks bila `tab=matrix` **dan** user lolos `Gate::authorize('role.view')`.
   User tanpa `role.view` yang membuka `?tab=matrix` langsung: **fallback ke tab data**
   (render tab 1, prop matriks tidak dikirim) — bukan 403.
4. **Judul tab** tetap "2. Matriks 7 Peran & Hak Akses (FR-11.5)" (frame 30587) — teks tab
   existing dipertahankan. Tab 1 "1. Data Karyawan & Relasi Akun".
5. **Isi tab 2 = halaman peran penuh** (frame 31132 desktop / 31687 mobile):
   - `RoleSummaryCards` — 4 kartu (Total Peran, Modul Terlindungi, Izin Aktif (Peran Ini),
     Akun Terikat) desktop; 2 kartu (Total Peran, Izin Aktif) mobile.
   - Kiri: panel **Daftar Peran** (cari peran, badge Sistem/Kustom, deskripsi, "N Akun
     terikat", "N / M izin", kartu terpilih `fc-primary` + `fc-primary-tint`).
   - Kanan: header peran terpilih + tombol "Simpan Hak Akses", toolbar matriks (filter modul,
     Pilih Semua, Mode Baca Saja, Kosongkan), tabel matriks 6 kolom aksi, footer
     "N dari M izin aktif untuk peran {nama}" + link "Lihat Karyawan dengan Peran Ini".
   - Dialog tambah / ubah nama / hapus peran (dari `roles/Index.tsx` lama, dipindah).
   - Mobile: 2 kartu KPI, horizontal role selector pills, kartu info peran terpilih, kartu
     per-modul berisi checkbox aksi.
6. **Peran tetap global (di luar multi-tenant)**: `roles`, `permissions`, `model_has_roles`
   tidak punya `tenant_id`; jangan tambah scope tenant ke query peran. Route tulis tetap di
   luar prefix `{tenant}` (`roles.store`, `roles.update`, `roles.destroy`,
   `roles.permissions.sync` — sudah begitu sekarang). Route baca `roles.index` dihapus.
   Halaman tab berada di route `{tenant}` — data peran tetap dibaca global (tanpa filter tenant).
7. **Penghapusan `/roles`**: hapus route `roles.index` (GET `/roles`) dari `routes/web.php`,
   hapus `resources/js/pages/roles/Index.tsx` (setelah komponen dipindah), hapus item sidebar
   "Peran" (`resources/js/data/sidebar.ts`). Route aksi tulis (store/update/destroy/
   permissions.sync) TETAP ada karena dipakai tab 2.
8. **Prop matriks baru di `EmployeeController@index` — pakai kunci `roleMatrix`** (BUKAN `roles`).
   Prop `roles` yang sudah ada (id+name) tetap seperti sekarang untuk filter & dialog tab 1 —
   jangan diubah/bentuknya beda. Saat `tab=matrix` + lolos `role.view`, tambah:
   - `roleMatrix`: daftar peran lengkap `Role::query()->with('permissions:id,name')
     ->withCount('users')->orderBy('name')->get()` — **tanpa paginasi** (semua peran dimuat
     sekali, daftar kartu scroll). Cari peran di klien; sortir nama; tidak ada sort/pagina
     server.
   - `permissionGroups`: bentuk sama dengan `RoleController@permissionGroups()`.
   - `roleStats`: `total_roles`, `protected_modules`, `total_permissions`, `linked_accounts`.
   - `filters.matrix_role`: nama peran terpilih lewat `?matrix_role=<nama>` (parameter
     TERPISAH dari `filters.role` milik tab 1 — tab 1 `?role=<nama>` tetap filter karyawan
     `whereHas('roles')`). Nilai tak dikenal -> peran pertama.
9. **Definisi `roleStats`** (semua dihitung server dari DB):
   - `total_roles` = `Role::query()->count()` (semua peran, termasuk sistem).
   - `protected_modules` = jumlah grup permission (distinct prefix nama permission sebelum titik).
   - `total_permissions` = `Permission::query()->count()`.
   - `linked_accounts` = `User::query()->whereHas('roles')->count()`.
10. **Kode bersama**: pindahkan helper `permissionGroups()`/stats dari `RoleController` ke satu
    service kecil (mis. `App\Services\RoleMatrixData`) dipakai `EmployeeController@index` agar
    tidak duplikasi; `RoleController@index` boleh dihapus bila tak terpakai (cek test).
11. **Simpan Hak Akses** -> `PUT /roles/{role}/permissions` (`roles.permissions.sync`, existing)
    dengan daftar nama permission terpilih; `preserveScroll`, `onSuccess` toast; tombol
    disabled bila tidak ada perubahan atau tidak punya `role.edit`.
12. **Badge Sistem/Kustom**: nama di `RolePermissionSeeder::ROLE_PERMISSIONS` (+ `super-admin`,
    `guest`) -> "Sistem"; selain itu "Kustom". Tanpa kolom DB baru.
13. **Deskripsi peran**: `ROLE_HINTS` existing di `roles/Index.tsx` (dipindah ke komponen tab);
    fallback "Peran kustom untuk kebutuhan akses spesifik."
14. **Matriks izin dinamis dari `permissionGroups`**: baris = grup izin; kolom aksi = aksi yang
    benar-benar ada di katalog (`view`->Lihat, `create`->Tambah, `edit`->Ubah, `delete`->Hapus,
    `grant`/`revoke`->Setujui, `manage`->Kelola, `switch`->Ganti — label final saat implementasi).
    Aksi yang tidak ada di grup -> sel kosong.
15. **Token warna**: hanya utility `fc-*` + `summaryTones` dari `figma-tokens.ts`; `shadow-fc`;
    tanpa hex literal baru.
16. **Tombol "Kelola Peran" di `resources/js/pages/permissions/Index.tsx`** (sekarang
    `router.get(rolesIndex().url)` ke `/roles`): arahkan ke `/{tenant}/employees?tab=matrix`
    (ganti target; import `rolesIndex` dibuang, route helper di-regenerate). Halaman permissions
    hanya disentuh seperlunya (1 tombol), tidak di-redesign.
17. **Mode Baca Saja** (kontrol massal toolbar matriks) = **toggle kunci checkbox**: saat aktif
    semua checkbox matriks dinonaktifkan (read-only) sampai dimatikan lagi; bukan aksi simpan.
18. **`role.view` tanpa `role.edit`**: seluruh matriks read-only — semua checkbox & kontrol
    massal disabled, tombol "Simpan Hak Akses" disabled, tampil banner baca saja.
19. **Aksesibilitas**: satu `h1` per viewport, semua ikon-only button ber-`aria-label` Bahasa
    Indonesia, checkbox ber-`aria-label`, tabel `<caption class="sr-only">`, hit target >=44px,
    `aria-busy` saat reload, live region `role="status"` `aria-live="polite"`.

## Struktur tab 2 (desktop >=lg, frame 31132)

1. `RoleSummaryCards` — 4 kartu (231x82, radius 10, padding 16, ikon 22px).
2. Grid 2 kolom `grid-cols-[313px_minmax(0,1fr)]`:
   - **Kiri — Daftar Peran** (`bg-fc-panel border border-fc-border rounded-[10px] p-4`):
     header + count, input cari, daftar kartu peran (scroll area).
   - **Kanan — Matriks Izin peran terpilih**:
     - Header peran: nama (16px semibold), badge Sistem/Kustom, deskripsi, tombol
       "Simpan Hak Akses" (primary).
     - Toolbar: input filter modul + 3 tombol (Pilih Semua, Mode Baca Saja, Kosongkan).
     - Tabel matriks: header `MODUL APLIKASI | LIHAT | TAMBAH | UBAH | HAPUS | SETUJUI | EKSPOR`
       (hanya aksi yang ada), baris per grup izin dengan checkbox tiap aksi.
     - Footer: teks ringkasan + link "Lihat Karyawan dengan Peran Ini".

## Struktur tab 2 (mobile <lg, frame 31687)

1. 2 kartu KPI (Total Peran, Izin Aktif).
2. Horizontal role selector pills (scroll-x).
3. Kartu info peran terpilih: nama, deskripsi, badge Sistem, tombol "Baca Saja" + "Simpan Hak Akses".
4. Daftar kartu per modul (`Article` 358x108): judul modul + 6 label checkbox aksi (2 kolom).

## Berkas yang disentuh

- `app/Http/Controllers/Org/EmployeeController.php` — prop `roleMatrix`, `permissionGroups`,
  `roleStats`, `filters.matrix_role`, `filters.tab` (hanya `tab=matrix` + `role.view`).
- `app/Services/RoleMatrixData.php` (baru, bila refactor) — stats + permissionGroups bersama.
- `app/Http/Controllers/RoleController.php` — hapus `index` (bila tak terpakai); aksi tulis tetap.
- `routes/web.php` — hapus `Route::get('/roles', ...)->name('roles.index')`; aksi tulis tetap.
- `resources/js/pages/Employees/Index.tsx` — aktifkan tab 2; state `tab`, partial reload.
- `resources/js/pages/Employees/components/role-*.tsx` (baru) — `role-summary-cards.tsx`,
  `role-list.tsx`, `role-permission-matrix.tsx`, `role-mobile-cards.tsx`,
  `role-selector-pills.tsx`, `role-dialogs.tsx`, `role-tokens.ts`, `role-types.ts`.
- `resources/js/pages/roles/Index.tsx` — **hapus** (isi dipindah ke komponen tab).
- `resources/js/data/sidebar.ts` — hapus item "Peran".
- `resources/js/pages/permissions/Index.tsx` — tombol "Kelola Peran" diarahkan ke
  `/{tenant}/employees?tab=matrix` (hapus import `rolesIndex`).
- `tests/Feature/RolePermissionTest.php` — sesuaikan (route `roles.index` hilang -> tes pindah
  ke `EmployeeTest`/`RolePermissionTest` lewat `tenant.employees.index?tab=matrix`).

## Test verifikasi

- `EmployeeController@index` dengan `tab=matrix` + user `role.view` -> prop `roleMatrix`,
  `permissionGroups`, `roleStats`, `filters.matrix_role` ada dan benar.
- Tanpa `role.view` + `tab=matrix` -> fallback tab data (prop matriks tidak dikirim); tab disabled di UI.
- `GET /roles` -> 404 (route dihapus).
- `roles.permissions.sync` tetap jalan; `roles.store/update/destroy` tetap jalan.
- `npm run types:check`, `npx eslint`, `npx prettier --check` untuk berkas baru.

## Catatan builder-check

### 2026-12-30 (jawaban pemilik project)

1. **Prop `roles` bentrok**: `EmployeeController@index` sudah mengirim `roles` (id+name) untuk
   filter & dialog tab 1, selalu, tanpa gate. Keputusan: **prop matriks pakai kunci baru
   `roleMatrix`**; `roles` tab 1 tetap apa adanya.
2. **Tombol "Kelola Peran"** di `permissions/Index.tsx` (`router.get(rolesIndex().url)`) akan
   mati bila route `/roles` dihapus. Keputusan: **arahkan ke `/{tenant}/employees?tab=matrix`**.
3. **Filter `role` bentrok**: tab 1 sudah memakai `?role=<nama>`. Keputusan: **param terpisah
   `?matrix_role=<nama>`** (`filters.matrix_role`); `filters.role` tetap milik tab 1.
4. **Definisi `roleStats`**: seperti usul — `total_roles` = Role::count() (semua peran),
   `protected_modules` = jumlah grup permission, `total_permissions` = Permission::count(),
   `linked_accounts` = `User::whereHas('roles')->count()`.
5. **Cari/sort/paginasi peran**: **tanpa paginasi** — semua peran dimuat sekali; cari peran di
   klien; sortir nama; tanpa sort/pagina server.
6. **User tanpa `role.view` membuka `?tab=matrix`**: **fallback ke tab data** (tanpa prop
   matriks), bukan 403.
7. **Mode Baca Saja** = toggle kunci checkbox (semua checkbox disabled sampai dimatikan lagi).
8. **`role.view` tanpa `role.edit`**: seluruh matriks read-only (checkbox & kontrol massal
   disabled, tombol Simpan disabled, banner baca saja).

(menunggu persetujuan akhir pemilik project)
