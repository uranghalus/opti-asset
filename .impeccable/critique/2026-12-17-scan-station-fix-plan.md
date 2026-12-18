# Rencana Perbaikan — Scan Station (`resources/js/pages/assets/Scan.tsx`)

Sumber: kritik `assets/scan` 17 Des 2026 (23/40, Acceptable). Lingkup disetujui user:
**tooltip + P0/P1 sekaligus**, rename metrik + hapus duplikat, `break-words` label KPI,
plus semua temuan aman lain. **Status: SELESAI & TERVERIFIKASI.**

## Daftar tugas

- [x] 1. Import: `Info` (lucide), `Tooltip/TooltipContent/TooltipTrigger`, `ASSET_STATUSES`
- [x] 2. Konstanta copy tooltip (`SCAN_TOOLTIPS`) + `CONDITION_RANK` + `pendingCondition`
- [x] 3. Hapus pil "N Terpindai" duplikat
- [x] 4. Kartu KPI: tombol Info + tooltip (4), rename "Lokasi Aktif Sesi" → "Lokasi Terakhir Dipindai", `truncate` → `break-words` pada label, nilai 22px → 26px
- [x] 5. h1 22px → 24px/700/tracking −0,6 (temuan detector `design-system-font-size`)
- [x] 6. Mode switcher: tinggi 18px → 36px + tooltip Identifikasi/Batch + `role="group"` + `aria-label`
- [x] 7. Chip status kamera: "Fokus Otomatis" → "Kamera Aktif", "Siaga" → "Kamera Mati"
- [x] 8. Kontrol kamera 32px → 36px; "Lampu" dapat tooltip + `aria-pressed` + `aria-label`
- [x] 9. Label input kode manual: `<p>` → `<label htmlFor="manual-scan-code">`
- [x] 10. "Uji Cepat:" → "Kode Terbaru:" + tooltip label + tooltip per chip (22px → 36px)
- [x] 11. Live region `aria-live="polite"` untuk hasil lookup (mode Identifikasi)
- [x] 12. StatusBadge unit: `withIcon={false}` dihapus; tooltip status (dari `ASSET_STATUSES[].description`) + tooltip kondisi
- [x] 13. Hapus baris "Status siklus:" (mengulang badge)
- [x] 14. Chip kondisi: 22px → 36px, tooltip per kondisi, konfirmasi untuk penurunan kondisi
- [x] 15. Tombol Verifikasi: tooltip (termasuk state disabled)
- [x] 16. "Catat Mutasi" & "Detail Unit": `<Link><Button/></Link>` → `<Button asChild><Link/></Button>` + tooltip
- [x] 17. Riwayat: hapus badge "N Unit" duplikat; tooltip per baris
- [x] 18. Verifikasi: `tsc --noEmit` (0 error berkas target), detector `impeccable` bersih, browser terverifikasi

## Setelah selesai

- [x] `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` — 0 error di berkas target (50 error pre-existing di 14 berkas lain, tidak berkaitan)
- [~] `graphify update .` — **GAGAL dijalankan**: CLI `graphify` tidak tersedia di lingkungan ini (tidak di PATH, npm global, maupun `node_modules/.bin`). Hook post-commit akan memperbarui graf otomatis. **Perlu dilaporkan ke user.**
- [x] Laporkan ringkasan ke user

## Verifikasi browser (localhost:8000/tenant-a/assets/scan)

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Truncation label KPI di mobile | `clientWidth` 85 vs `scrollWidth` 122 — terpotong | `clientWidth === scrollWidth` (91/122/114/137) — `break-words`, 2 baris |
| `<a>` membungkus `<button>` | 2 (`querySelectorAll('a button')`) | **0** |
| Nama aksesibel input kode manual | hanya placeholder ("Arahkan scanner USB…") | "Input Scanner USB / Kode Manual" (label terprogram) |
| Pengumuman lookup berhasil (Identifikasi) | senyap | `aria-live` → "Aset ditemukan: AST-2026-001 — corrupti eum." |
| h1 | 22px / 600 / −0,5 | 24px / 700 / −0,6 (ramp FigCraft) |
| Chip kondisi | 22px (menulis DB tanpa konfirmasi) | 36px + `alertdialog` konfirmasi untuk penurunan kondisi |
| Mode switcher | 18px | 36px |
| Kontrol kamera | 32px | 36px |
| Kode cepat chip | 22px | 36px |
| `aria-label` di berkas | 0 | 4 (Info ×4 + Lampu kamera) |
| `aria-pressed` | 2 | 3 |
| Error console | — | **0** |
| Detector `impeccable detect` | 2 temuan advisory (22px) | **0 temuan** |
| **Dedupe riwayat + metrik** | scan kode sama 2× → `sessionScans.length` ikut naik | KPI tetap **1 Unit**, riwayat **1 baris** — `scannedTotal`/`scannedIdsRef` terpisah dari daftar tampilan |
| **Mode Batch** | kamera berhenti tiap decode → "Mulai Kamera" per unit | kamera tetap menyala + debounce 1,5 s per kode (`scanModeRef`, `lastDecodeRef`); label tombol berubah jadi "Verifikasi Batch" |
| **Pesan lookup 404** | "Aset tidak ditemukan." (menyalahkan data user) | "Kode tidak cocok dengan aset mana pun yang dapat Anda akses. Periksa kembali kode pada tag fisik, atau hubungi asset-staff bila unit berasal dari departemen lain." |
| **Pemberitahuan batas riwayat** | senyap di 20 | `HISTORY_LIMIT` 50 + notice "Menampilkan N dari M unit…" |

Screenshot: `%TEMP%\opencode\scan-fixed-desktop.png`, `scan-fixed-mobile.png`, `scan-fixed-populated.png`, `scan-fixed-batch.png`.

Catatan keputusan desain:
- Tooltip badge "Terverifikasi" di baris riwayat **tidak** dipasang karena barisnya sudah
  menjadi tombol dengan tooltip sendiri — menumpuk tooltip di dalam tooltip trigger adalah
  anti-pattern. Afordansi baris riwayat tetap tercakup.
- Pesan 404 sengaja **tidak** membedakan "aset tak ada" dari "aset di departemen lain":
  mengonfirmasi keberadaan aset di luar departemen user akan membocorkan data antar
  department. Pesan baru memberi jalan keluar tanpa mengonfirmasi apa pun.

## Jalur yang TIDAK terverifikasi (perangkat keras)

- **Kamera mode Batch** (decode beruntun tanpa stop) — lingkungan ini tidak punya
  perangkat kamera; `Mulai Kamera` gagal dengan banner error dan fallback manual berfungsi.
  Logika debounce & persistensi kamera hanya terverifikasi lewat `tsc` + pembacaan kode.
- **Batas riwayat 50 / notice truncation** — data dev hanya punya 25 aset, jadi notice
  tidak pernah terpicu. Logika kondisional terverifikasi lewat `tsc` + pembacaan kode.