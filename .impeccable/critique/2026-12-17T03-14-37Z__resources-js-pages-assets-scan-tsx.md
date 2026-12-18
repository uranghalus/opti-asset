---
target: assets/scan
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:D:\\Laravel Project\\opti-asset\\resources\\js\\pages\\assets\\Scan.tsx"
target_fingerprint: "sha256:e2f199e1eeeed7d42067563de18c9a49b650ddd175299d523ab8d4855f5df1e9"
target_path: "D:\\Laravel Project\\opti-asset\\resources\\js\\pages\\assets\\Scan.tsx"
timestamp: 2026-12-17T03-14-37Z
slug: resources-js-pages-assets-scan-tsx
---
# Kritik Desain — Halaman Scan Station (`resources/js/pages/assets/Scan.tsx`)

**Target:** `resources/js/pages/assets/Scan.tsx` (1.117 baris) · rute `{tenant}/assets/scan` → `AssetController@scan`
**Mode:** Operate — penyelesaian tugas di atas ekspresi.
**Bahasa UI:** Bahasa Indonesia.

---

## Skor Kesehatan Desain

| # | Heuristik | Skor | Isu utama |
|---|-----------|------|-----------|
| 1 | Visibilitas status sistem | 3 | Spinner + chip kamera + chip "Cocok · 0,3 dtk" bagus; tapi panel hasil tak punya state busy saat lookup, state lampu hanya visual (tanpa `aria-pressed`, :701-714), dan batas 20 riwayat terpotong diam-diam (:241) |
| 2 | Kesesuaian sistem ↔ dunia nyata | 3 | Kosakata domain kuat (opname, PIC, Klasifikasi, tag fisik); dirusak oleh "Fokus Otomatis" (:592, bukan status kamera), "Lokasi Aktif Sesi" (:524 — menampilkan lokasi unit **terakhir dipindai**, bukan lokasi sesi), dan "Uji Cepat" yang terdengar seperti tooling QA (:773) |
| 3 | Kontrol & kebebasan user | 2 | Tidak ada undo untuk PATCH kondisi; kamera auto-stop setiap decode (:280-283) memaksa tap "Mulai Kamera" per unit; tidak ada cara menutup sesi atau membuang mis-scan dari riwayat |
| 4 | Konsistensi & standar | 2 | Jumlah `sessionScans.length` tampil **tiga kali** (:472, :481, :1048); empat geometri badge berbeda dalam satu halaman; pil melanggar aturan "pill CTA banned" sementara badge lain soft rectangle; `<a>` membungkus `<button>` di 2 aksi |
| 5 | Pencegahan error | 2 | Aksi yang menulis ke DB (kondisi → PATCH) duduk di chip 22px tanpa konfirmasi dan tanpa undo (:926-960); kode di luar departemen mengembalikan "Aset tidak ditemukan." (AssetController.php:746-751); batch auto-verify mengejutkan (:244-249) |
| 6 | Pengenalan daripada recall | 2 | Kartu hasil & kode cepat membantu; tapi predikat "Butuh Tindak Lanjut"/"Cocok & Terverifikasi"/"Lokasi Aktif Sesi" tidak pernah dinyatakan — user harus menyimpulkannya |
| 7 | Fleksibilitas & efisiensi | 3 | Wedge scanner + kamera + manual = tiga jalur input, focus kembali setelah verifikasi (:193); tapi tak ada shortcut keyboard, kode cepat dibatasi 3 (`slice(0,3)`, :429), restart kamera per pindai membunuh throughput batch |
| 8 | Estetika & desain minimalis | 3 | Disiplin: token saja, satu `shadow-fc`, radius 10/13, empty state jujur; dikurangi gradien radial dekoratif di stage pemindai (:597-599) dan counter rangkap tiga |
| 9 | Kenali/diagnosa/pulih dari error | 2 | Banner merah ada dan error kamera menawarkan fallback (:289-291); tapi not-found tak didiagnosis (scope departemen), tak ada retry, dan lookup **sukses** di mode Identifikasi sama sekali senyap bagi screen reader (toast hanya di batch, :246) |
| 10 | Bantuan & dokumentasi | 1 | Satu paragraf helper + satu catatan izin inline. Nol tooltip, nol tombol Info, nol pintu bantuan — di halaman yang seluruh isinya metrik non-obvious. Ini adalah permintaan eksplisit user sekaligus lubang terbesar halaman |
| **Total** | | **23/40** | **Acceptable (57,5 %)** |

---

## Vonis Spesifisitas Desain

**Assessment LLM (tak ter-anchor):** Ditujukan secara fungsi, dipinjam secara kulit — dan makna bocor tepat di titik yang paling butuh penjelasan (~65 % authored).

Momen yang benar-benar produk ini: mesin USB-wedge dengan guard 80 ms antar-ketukan dan pengecualian input field (Scan.tsx:301-343) — ini pola pikir opname perangkat keras, bukan CRUD admin generik; metrik bertingkat sesi yang predikatnya diturunkan dari alur kerja persis ini (`condition !== 'Baik' || status === 'RPR'`, :418-423); PATCH kondisi inline di dalam kartu identifikasi bersama penjelasan izin (:910-917); pratinjau tag fisik yang mengajari *ke mana kamera harus diarahkan* (:635-660); "Ketik Kode" sebagai jalur fallback perangkat keras yang disengaja.

Momen yang bisa ditukar dengan produk lain: strip 4 kartu KPI adalah pola population-summary dashboard FigCraft generik yang dipindahkan utuh; segmented mode switcher dan kerangka kartu seksi bersifat stok. Lebih parah, karena kartu ini **tanpa tooltip**, makna khusus produknya — predikat tindak lanjut, fakta bahwa "Verifikasi" hanya selevel sesi dan tak pernah menyentuh server — tak terlihat. Sibling `asset-population-summary.tsx` sudah menyelesaikan ini dengan tombol Info + tooltip; Scan.tsx tidak mengadopsi polanya. Perbaiki tooltip dan vonis ini naik menjadi "authored".

**Bukti deterministik (detector):** `.agents\skills\impeccable/scripts/impeccable.cmd detect --json resources/js/pages/assets/Scan.tsx` → exit 0, **2 temuan advisory**, keduanya rule `design-system-font-size`:
- `Scan.tsx:444` — `text-[…] class: 22px is off the DESIGN.md type ramp` (h1 halaman)
- `Scan.tsx:533` — `text-[…] class: 22px is off the DESIGN.md type ramp` (nilai KPI)
Keduanya benar: 22px tidak ada di ramp mana pun di DESIGN.md; satu-satunya kemunculan "22px" adalah `height: "22px"` pada blok "Kartu & kontrol", bukan ukuran font. Nol false positive. Catatan cakupan: detector **tidak** menandai 18 kemunculan `text-[11px]` walau prosa DESIGN.md menyatakan "Minimum 12px, nothing below it" — karena blok token YAML mendefinisikan `fc-label` 11px dan `fc-micro` 10px. Itu kontradiksi internal DESIGN.md, bukan false positive.

**Bukti browser:** Halaman dirender di `http://localhost:8000/tenant-a/assets/scan` (HTTP 200) pada viewport 1351×585, 390×844, dan 1440×900 plus tema gelap. Nol error React, nol hydration error, nol uncaught exception. Copy 100 % Bahasa Indonesia — nol string UI bahasa Inggris. Setiap tombol punya teks terlihat; tidak ada kontrol hanya-ikon. `.bg-fc-canvas`/`bg-fc-panel`/`bg-fc-track`/`text-fc-ink`/`text-fc-indigo-ink`/`text-fc-green-ink`/`text-fc-red-deep`/`text-fc-teal-ink` semuanya resolve ke nilai gelap saat `class="dark"` di `<html>` — paritas dark mode nyata, bukan afterthought. Kontras `text-white` di atas `bg-fc-primary` (#4F46E5) = 6,29:1 dan di atas `bg-fc-teal-ink` (#0F766E) = 5,47:1 — keduanya lolos AA.

**Overlay visual:** tidak ada. Injeksi dilewati karena `http://localhost:5173/detect.js` mengembalikan 404 (juga untuk 4 varian path). Preflight mutasi berhasil (`document.title` dan `<script>` injection terbukti bekerja); injeksi dilewati sesuai aturan. Tidak ada klaim overlay yang terlihat oleh user.

---

## Kesan Keseluruhan

Tulang punggung dan rekayasanya bagus dan spesifik produk — mesin wedge scanner, gerbang izin, empty state jujur, tiga jalur input, paritas dark mode yang benar-benar berfungsi. Yang menahannya di "Acceptable" adalah lapisan komunikasi: halaman ini menghitung empat hal yang bermakna dan tidak menjelaskan satu pun. Di halaman operasional tempat kesalahan scan merusak catatan nyata, "tidak dijelaskan" terbaca sebagai "tidak dipercaya". Peluang terbesar: satu lapisan tooltip (permintaan eksplisit user) plus label aksesibel pada kontrol utama akan memindahkan halaman ini ke "Good".

---

## Yang Sudah Berjalan

1. **Mesin wedge scanner** (:301-343): ambang 80 ms antar-ketukan, buffer diakhiri Enter, pengecualian contenteditable/input, dan ambang minimal 3 karakter. Ini rekayasa opname yang sadar perangkat keras — UI aset generik tidak punya ini, dan seluruh alur kerja Alex bergantung padanya.
2. **Pembaruan kondisi inline dengan transparansi izin** (:910-917): catatan "(memerlukan izin edit aset)" menjelaskan kontrol yang dinonaktifkan alih-alih meninggalkan chip mati; pembaruan tetap di dalam kartu identifikasi sehingga loop verifikasi tidak memutus konteks.
3. **Empty state jujur dan tiga jalur input**: "Belum ada unit teridentifikasi" (:1031), "Belum ada pemindaian pada sesi ini." (:1054), saran fallback pada error kamera (:289-291) — tanpa baris mock, tanpa tautan mati; kegagalan scan selalu punya jalur manual.

---

## Isu Prioritas

### 1. [P1] Nol tooltip — seluruh lapisan komunikasi hilang
**Apa:** Empat kartu KPI, mode switcher, chip "Cocok · dtk", chip kondisi 22px, tombol Verifikasi, "Catat Mutasi", "Detail Unit", dan baris Riwayat Scan tidak punya tooltip atau tombol Info sama sekali. Inventaris lengkap ada di bagian Inventaris Tooltip.
**Mengapa penting:** Ini permintaan eksplisit user, sekaligus penyebab skor heuristik #10 = 1. Predikat "Butuh Tindak Lanjut" (`condition !== 'Baik' || status === 'RPR'`) dan sifat "verifikasi hanya di sesi ini, belum tersimpan ke server" tidak diketahui user — user akan mengira Verifikasi menulis ke database. Di tool opname, itu adalah salah pahami yang merusak kepercayaan.
**Fix:** Adopsi pola yang sudah ada — `TooltipProvider` global sudah terpasang di `app.tsx`; tombol Info 28×28 sesuai DESIGN.md; salin copy dari inventaris. Pola rujukan sudah terimplementasi di `asset-population-summary.tsx`.
**Perintah:** `$impeccable polish`

### 2. [P1] Touch target di bawah lantai pada kontrol yang menulis ke database
**Apa:** Chip kondisi 22px melakukan PATCH server; diukur di browser 39×22 / 88×22 / 80×22. Mode switcher "Identifikasi"/"Batch" hanya 18px tinggi (87×18 / 57×18) — lebih buruk dari perkiraan sumber. Kode cepat 102×22. Kontrol kamera 32px.
**Mengapa penting:** Kontrol yang mengubah data permanen justru yang paling kecil dan paling rapat ketuknya — resep misclick di lapangan. Melanggar WCAG 2.5.8 dan aturan 44px desain sistem (FigCraft mengizinkan minimum 36px).
**Fix:** Chip kondisi → tinggi visual 32px dengan hit area ≥44px (padding vertikal atau sliver pembungkus); mode switcher → ≥36px; kontrol kamera → ≥36px, ideal 44px.
**Perintah:** `$impeccable adapt`

### 3. [P1] Perubahan kondisi tanpa konfirmasi dan tanpa undo
**Apa:** Satu klik pada chip 22px menulis "Rusak Berat" ke data aset; satu-satunya umpan balik adalah toast (:384) yang tidak bisa ditindaklanjuti.
**Mengapa penting:** Di tool yang seluruh tujuannya adalah catatan tepercaya, momen paling berisiko justru yang paling tidak terlindungi. Satu misclick merusak catatan riil.
**Fix:** Langkah konfirmasi untuk penurunan kondisi (Baik → Rusak Ringan/Berat) via popover kecil "Ubah kondisi menjadi Rusak Berat?", atau toast dengan aksi "Urungkan" yang memutar kondisi sebelumnya.
**Perintah:** `$impeccable harden`

### 4. [P1] Tumpukan aksesibilitas: input tanpa label, `<a>` membungkus `<button>`, tanpa `aria-live`
**Apa:** (a) Input kode manual tidak punya label terprogram — label visualnya sebuah `<p>` tidak terasosiasi (:729-731) dan nama aksesibel hanya berasal dari placeholder, yang hilang saat user mengetik. (b) `Catat Mutasi` dan `Detail Unit` adalah `<a>` yang membungkus `<button>` — HTML tak valid, dua stop fokus dan dua jalur aktivasi per aksi; `document.querySelectorAll('a button')` mengembalikan tepat 2. (c) Lookup sukses di mode Identifikasi tidak mengumumkan apa pun bagi screen reader — tidak ada `aria-live` dan tidak ada perpindahan fokus (toast hanya ada di mode Batch, :246). Nol `aria-label` di seluruh berkas.
**Mengapa penting:** Kontrol utama halaman tidak punya nama yang bertahan; user screen reader tidak pernah tahu pencarian berhasil.
**Fix:** `<label htmlFor="manual-scan-code" className="sr-only">Kode aset</label>`; ganti `<Link><Button/></Link>` menjadi `<Button asChild>` atau langsung `<Link className="...">`; tambahkan `aria-live="polite"` pada wadah panel hasil; beri `aria-pressed` + `aria-label` pada tombol Lampu.
**Perintah:** `$impeccable harden`

### 5. [P2] Dua metrik keliru label, counter dirender tiga kali, label KPI terpotong di mobile
**Apa:** "Lokasi Aktif Sesi" (:524) merender lokasi unit terakhir dipindai — tidak ada konsep lokasi-sesi di halaman ini; jumlah scan sesi tampil tiga kali (:472, :481, :1048); keempat label KPI dipotong ellipsis di 390px (diukur `clientWidth` 85 vs `scrollWidth` 122 untuk "Cocok & Terverifikasi") — melanggar aturan FigCraft v4.2 "jangan truncate".
**Mengapa penting:** Metrik yang menjanjikan sesuatu yang tidak ada secara aktif menyesatkan selama opname multi-ruang; label terpotong membuat kartu KPI tidak terbaca di perangkat yang paling membutuhkannya.
**Fix:** Ganti nama kartu menjadi "Lokasi Terakhir Dipindai"; hapus pil header (:471-473) dan badge riwayat (:1047-1049), pertahankan kartu KPI; ganti `truncate` menjadi `break-words` (2 baris diizinkan) pada label KPI.
**Perintah:** `$impeccable clarify`

---

## Persona Red Flags

**Alex (power user)** — kode cepat hanya memantulkan 3 kode unik terakhir (`slice(0,3)`, :429), jadi unit ke-7 dari sesi 20 unit tidak bisa dibuka ulang tanpa mengetik ulang; kamera berhenti setelah setiap decode (:280-283) sehingga mode Batch berbiaya satu tap "Mulai Kamera" per unit — kebalikan dari "Batch Cepat"; batas 20 riwayat senyap (:241) tanpa "muat lainnya".

**Sam (aksesibilitas)** — input tanpa label (di atas); lookup Identifikasi yang berhasil tidak mengumumkan apa pun; tombol Lampu tidak punya `aria-pressed`/`aria-label` (:701-714) sehingga on/off hanya disampaikan lewat warna; target pointer 18–22px pada mode switcher dan chip kondisi gagal WCAG 2.5.8; kapsul status "Fokus Otomatis" (:592) adalah string state tak terjelaskan.

**Casey (mobile, satu tangan)** — chip kondisi 22px dan tombol kamera 32px mustahil dijangkau satu tangan di lorong gudang; strip KPI (:477) duduk di atas pemindai pada urutan mobile yang ditumpuk; baris verifikasi/transfer/detail (h-12) adalah satu-satunya kontrol nyaman di halaman.

**Persona proyek (petugas opname, ponsel di gudang)** — dukungan lampu ada ✓, tapi tidak ada Screen Wake Lock (ponsel tidur di tengah sesi) dan tidak ada haptic saat scan; "Lokasi Aktif Sesi" aktif menyesatkan saat opname multi-ruang (ia hanya mengikuti pindai terakhir); batas 20 unit tidak bertahan pada sesi nyata 40–80 unit, dan tidak ada apa pun di layar yang mengatakan riwayat dibatasi.

---

## Observasi Minor

- `StatusBadge withIcon={false}` (:846-849) — patuh (teks ada) tapi setiap sibling memakai ikon; badge status halaman ini yang bisu.
- Aset **Dihapus (DSP)** yang terpindai diidentifikasi seperti aset lain dengan hanya badge merah — tanpa callout "unit dihapus, tetap verifikasi?".
- Enter pada tombol terfokus sementara buffer wedge ≥3 karakter ada akan menembakkan `lookup` untuk teks yang tidak diketik di mana pun (:315-324) — kasus stres kode hantu.
- Hasil yang dipulihkan dari baris riwayat tidak menampilkan latensi lookup (`setLookupMs(null)`, :1064) — chip diam-diam berubah makna antarvjalur.
- `animate-pulse` garis pemindai (:627) ternetralkan global oleh blok `prefers-reduced-motion` di `app.css`, jadi kebutuhan itu terhormat; pulse-nya sendiri tetap di luar semangat motion "feedback-only 150–200 ms".
- Stage pemindai 263px dan qrbox 260×160 berukuran wajar; `verbose: false` dan auto-stop satu-decode adalah higiene yang benar.

---

## Inventaris Tooltip (Bahasa Indonesia)

Catatan implementasi: semua trigger lewat `TooltipProvider` global yang sudah terpasang (`delayDuration={0}`); kartu KPI memakai pola tombol Info 28×28 dari DESIGN.md seperti sudah dibangun di `asset-population-summary.tsx`; `TooltipContent className="max-w-64 text-xs leading-relaxed"` mengikuti konvensi sibling.

| Elemen (label di halaman) | Butuh tooltip? | Copy tooltip (ID) | Alasan |
|---|---|---|---|
| Kartu KPI — "Dipindai Sesi Ini" | **Ya** | "Jumlah unit yang dipindai sejak halaman ini dibuka; riwayat menyimpan 20 pemindaian terakhir." | Cakupan sesi dan batas 20 yang tersembunyi tidak dinyatakan |
| Kartu KPI — "Cocok & Terverifikasi" | **Ya** | "Unit yang sudah ditandai dicek fisik pada sesi ini — verifikasi hanya di sesi ini, belum tersimpan ke data aset." | Mencegah keyakinan bahwa verifikasi persist ke server |
| Kartu KPI — "Butuh Tindak Lanjut" | **Ya** | "Unit dengan kondisi selain Baik atau berstatus Dalam Perbaikan (RPR)." | Predikat di :418-423 tak terlihat |
| Kartu KPI — "Lokasi Aktif Sesi" | **Ya** (plus rename → "Lokasi Terakhir Dipindai") | "Lokasi unit yang paling baru dipindai pada sesi ini." | Label sekarang menjanjikan konsep yang tidak ada |
| Mode switcher — "Identifikasi" | **Ya** | "Satu unit ditinjau dan diverifikasi satu per satu sebelum lanjut." | Semantik mode tak terlihat |
| Mode switcher — "Batch" | **Ya** | "Setiap pindai langsung terverifikasi otomatis untuk opname cepat." | Menjelaskan kenapa tak perlu klik verifikasi |
| Pil "N Terpindai" | **Ya, tapi lebih baik dihapus** | "Total unit yang dipindai pada sesi ini." | Duplikat verbatim kartu KPI 1 — hapus, jangan tambal |
| "Mulai Kamera" / "Berhenti" | Tidak | — | Label cukup; banner error kamera sudah menutup kegagalan izin |
| "Ketik Kode" | Tidak | — | Label menyatakan aksi; helper text :764-768 menjelaskan wedge |
| "Lampu" (torch) | **Ya** | "Nyalakan lampu kamera saat pencahayaan redup; tidak semua perangkat mendukung." | Kemampuan bervariasi per perangkat dan state on/off hanya lewat warna — tambahkan `aria-pressed` |
| Petunjuk wedge (:764-768) | Tidak | — | Sudah ada sebagai copy persisten; tooltip justru menyembunyikannya |
| Tanda kurung sudut / garis pemindai | Tidak | — | Dekoratif, `aria-hidden` |
| Label "Uji Cepat" | **Ya** | "Kode yang baru Anda pindai, untuk menguji ulang tanpa scan." | "Uji Cepat" terdengar seperti tooling QA |
| Chip "Uji Cepat" (per kode) | **Ya** | "Pindai ulang kode {kode}." | Afordansi lookup ulang tidak jelas |
| Chip kondisi — "Baik" | **Ya** | "Tandai kondisi unit sebagai Baik; perubahan langsung tersimpan ke data aset." | Target 22px yang menulis ke DB tanpa undo |
| Chip kondisi — "Rusak Ringan" | **Ya** | "Tandai unit rusak ringan; perubahan langsung tersimpan ke data aset." | Sama |
| Chip kondisi — "Rusak Berat" | **Ya** | "Tandai unit rusak berat; perubahan langsung tersimpan dan unit masuk Butuh Tindak Lanjut." | Chip paling berisiko — menautkan klik ke konsekuensi KPI |
| Badge status pada unit teridentifikasi | **Ya** | Pakai `ASSET_STATUSES[].description` yang sudah ada (mis. "Tersedia dan digunakan dalam operasional normal.") — asset-status.tsx:23 | Deskripsi sudah ada di kode dan tak terpakai di sini |
| Badge kondisi pada unit teridentifikasi | **Ya** | "Kondisi fisik terakhir yang tercatat untuk unit ini." | Badge "—"/"-" tak membawa makna |
| Chip "Cocok · 0,3 dtk" | **Ya** | "Kode cocok dengan data aset; angka menunjukkan waktu pencarian dalam detik." | Singkatan "dtk" + makna latensi |
| Baris "Status siklus: X" | Tidak | — | Mengulang badge di atasnya; hapus alih-alih di-tooltip |
| Chip status kamera ("Siaga" / "Fokus Otomatis") | Tidak (setelah rename) | — | Ganti menjadi "Kamera Aktif" / "Kamera Mati" |
| "Verifikasi & Lanjut" / "Verifikasi Batch" / "Sudah Terverifikasi" | **Ya** | "Tandai unit sudah dicek fisik pada sesi ini, lalu lanjut ke unit berikutnya." / disabled: "Unit ini sudah terverifikasi pada sesi ini." | Semantik selevel-sesi harus dinyatakan sebelum klik |
| "Catat Mutasi" | **Ya** | "Ajukan pemindahan unit ini ke lokasi atau pemegang lain." | Membuka form di tempat lain; menetapkan ekspektasi tujuan |
| "Detail Unit" | **Ya** | "Buka halaman detail lengkap aset ini." | Hasil navigasi |
| Baris Riwayat Scan | **Ya** | "Klik untuk menampilkan kembali unit ini pada panel Unit Teridentifikasi." | Baris terlihat statis tapi merupakan tombol — afordansi tak terdiscover |
| Badge "Terverifikasi" (riwayat) | **Ya** | "Sudah ditandai dicek pada sesi ini." | Menjelaskan penanda selevel-sesi |
| Badge "N Unit" (header Riwayat) | Tidak | — | Jelas sendiri |

---

## Deviasi Kesesuaian Design System

1. **Tanpa tooltip pada kartu KPI** (Scan.tsx:477-547) vs DESIGN.md (aturan kartu: "tombol Info … dengan tooltip shadcn") dan § v4.2 ("tombol info … dengan tooltip"); pola sudah terimplementasi di `asset-population-summary.tsx`.
2. **Touch target di bawah lantai:** chip 22px (:782, :947), tombol mode ~18px terukur (:453-468), kontrol kamera 32px (:670, :681, :696, :706) vs aturan 44px / minimum FigCraft 36px.
3. **h1 22px/600/tracking −0,5** (:444) vs ramp FigCraft 24px/700/−0,6; **nilai KPI 22px** (:533) vs fc-kpi-value 26/32px. Dikonfirmasi detector sebagai `design-system-font-size`.
4. **Gradien radial dekoratif** di stage pemindai (:597-599, `aria-hidden`) vs aturan No-Glass "tanpa gradien dekoratif pada chrome".
5. **Bentuk pil** (:471, :576-593, :663-715) vs "Pill-shaped CTAs are banned" — sementara badge di halaman sama berupa soft rectangle (:801, :846-849, :1089): empat geometri badge hidup berdampingan.
6. **Celah lingkup:** Scan.tsx memakai dunia token `--fc-*` tapi tidak terdaftar di lingkup v4.2 DESIGN.md (yang hanya mencakup `Browse.tsx` + `components/*`), meninggalkan halaman di antara dua sistem (44px v3 vs 36px FigCraft). DESIGN.md harus secara eksplisit mengklaim `pages/assets/Scan.tsx`.
7. **Tinggi input 36px** (:746) vs "field 44px radius 13" v4.2 — radius ✓, tinggi ✗.
8. **Celah konvensi aksesibilitas:** input tanpa nama (:735-747), tombol Lampu tanpa `aria-pressed` (:701-714), tidak ada `aria-live` untuk hasil lookup, `<a>` membungkus `<button>` (:983, :1005) — melawan konvensi aksesibilitas dan "aria-label dalam Bahasa Indonesia" di DESIGN.md.
9. **Patuh (pertahankan):** radius 10/13 di seluruh halaman, tint dengan varian teks `-ink`/`-deep` (:68-71, :484-513), satu elevasi `shadow-fc`, mono + `tabular-nums` pada setiap kode (:641, :744, :903, :1070), `dark:text-fc-canvas` pada tombol terisi teal/indigo (:681, :754, :973), lantai 11px dihormati untuk label/badge/kode saja, empty state jujur, aksi bergerbang izin dengan alasan inline, paritas dark mode nyata (terverifikasi di browser), kontras `text-white` lolos AA (6,29:1 dan 5,47:1).

---

## Pertanyaan untuk Dipertimbangkan

- Bagaimana jika setiap metrik di halaman ini wajib menjelaskan dirinya sendiri dalam satu kalimat — komposisinya jadi terlalu ramai, atau justru akhirnya layak dipercaya?
- Mode "Batch" disebut Batch Cepat tapi memerlukan satu tap kamera per unit — apa yang terjadi jika kamera benar-benar tetap menyala memindai beruntun?
- Jika verifikasi hanya selevel sesi dan hilang saat halaman ditutup, mengapa tidak ada tombol "Akhiri Sesi" yang merangkum dan mengekspor hasil opname?
