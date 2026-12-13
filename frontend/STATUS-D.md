# Status Frontend — Bagian D (Khalifa)

> Diperbarui 2026-12-10 · belum di-commit · berjalan di atas mock (`VITE_USE_MOCK=true`).
> Gaya: tata letak ala Anduril (angka besar + label kecil kapital, garis tipis 1px, bagian bernomor 01/02/03), **warna tetap tema "Tinta Stempel"**.

## Sudah jadi (149 tes lulus, lint dan build bersih)

| Halaman / bagian | File | Isi |
|---|---|---|
| `/login` | `src/pages/LoginPage.tsx` | Form email + password → `POST /auth/login` → `login()` dari `useAuth` → koordinator ke `/dashboard`, lainnya ke `/pendaftaran`. Error "Email atau password salah" tampil di `ErrorAlert`. Pemilih akun contoh C tetap ada di bawah form selama mock aktif. Password semua akun mock: `password` |
| `/dashboard` | `src/pages/dashboard/DashboardPage.tsx` | Kartu jumlah per status + total, grafik batang kuota terisi vs sisa (div biasa), logbook tertinggal (BERJALAN, > 7 hari), 10 aktivitas terakhir, filter mitra/bidang (opsi dari `/mitra/options`), auto-refresh 10 detik (`setInterval` + cleanup) dengan label "diperbarui hh:mm:ss" |
| `/mitra` | `src/pages/mitra/MitraListPage.tsx` | Daftar + cari + hapus (`ConfirmButton`). Hapus mitra yang dipakai → 409 tampil |
| `/mitra/baru`, `/mitra/:id/edit` | `src/pages/mitra/MitraFormPage.tsx` | Satu formulir untuk tambah dan ubah. Pesan error per field dari API (`errors.nama`, `errors.kuota`, …) |
| Logbook + nilai | `src/pages/logbook/LogbookPanel.tsx` | Mahasiswa pemilik: isi logbook mingguan. Dosen pembimbing: setujui / minta revisi (wajib catatan) + beri nilai akhir. **Belum dipasang**, lihat bawah |
| Mock | `src/mock/mockMitra.ts`, `mockDashboard.ts`, `mockLogbook.ts` | Endpoint tiruan dengan aturan yang sama dengan brief. Tes: `src/mock/mockD.test.ts` |

Perubahan kecil di file C (bisa dicek dengan `git diff`): `routes.tsx` (placeholder D diganti halaman asli + `/mitra/baru`), `paths.ts` (`mitraBaru`, `mitraEditPath`), `types/api.ts` (tipe Mitra, Dashboard, Logbook), `mock/mockApi.ts` (rute baru), `mock/db.ts` + `mock/data/mitra.json` (kolom `kuota`).

## Untuk C: pasang logbook di halaman detail

```tsx
import { LogbookPanel } from '../logbook/LogbookPanel'
// di PendaftaranDetailPage, setelah data detail dimuat:
{(data.status === 'BERJALAN' || data.status === 'SELESAI') && <LogbookPanel detail={data} onBerubah={reload} />}
```

## Usulan kontrak API (perlu disepakati A/B)

| Endpoint | Body / query | Jawaban yang dipakai frontend |
|---|---|---|
| `GET /mitra?q=` (A) | — | `Mitra[]` = `{ id, nama, bidang, kota, kuota, sisaKuota }` (tanpa pagination) |
| `GET /mitra/:id`, `POST /mitra`, `PUT /mitra/:id` (A) | `{ nama, bidang, kota, kuota }` | `Mitra`. 400 dengan `errors` per field. PUT: kuota < jumlah yang sudah diterima → 409 |
| `DELETE /mitra/:id` (A) | — | 409 bila mitra dipakai pendaftaran |
| `GET /dashboard/ringkasan?mitraId=&bidang=` (A) | — | `{ waktu, total, perStatus, kuotaMitra[], logbookTertinggal[], aktivitasTerbaru[] }`, lihat `DashboardRingkasan` di `types/api.ts` |
| `POST /pendaftaran/:id/logbook` (B) | `{ mingguKe, kegiatan }` | detail terbaru. Minggu sama → 409, kecuali logbook itu berstatus REVISI (dikirim ulang → MENUNGGU) |
| `PATCH /logbook/:id` (B) | `{ status: 'DISETUJUI' \| 'REVISI', catatanDosen? }` | detail terbaru. REVISI wajib catatan |
| `POST /pendaftaran/:id/selesai` (B) | `{ nilai }` | detail terbaru. < 8 logbook DISETUJUI → 409 "Minimal 8 logbook disetujui" |

**Penting untuk skenario 6:** filter `mitraId` di dashboard harus berarti sama dengan filter `mitraId` di `GET /pendaftaran` (mock: mitra ada di salah satu pilihan). Kalau B memilih arti lain, A harus ikut.

## Belum dikerjakan
- [ ] C memasang `LogbookPanel` di halaman detail.
- [ ] Menu logbook di sidebar (`menu.ts`, baris `// D:`): tidak perlu bila logbook cukup dari halaman detail.
- [ ] Sambung ke backend asli begitu endpoint A/B siap (`VITE_USE_MOCK=false`).
- [ ] README gabungan + bukti skenario 6 (screenshot dashboard terfilter vs total di `/pendaftaran` dengan filter sama).

## Peta belajar (untuk tanya jawab demo)
Urutan membaca: `LoginPage` (form + `useState` + `api()` + `login()`), lalu `MitraFormPage` (form yang sama + error per field), `MitraListPage` (`useFetch` + `DataTable` + `ConfirmButton`), `DashboardPage` (polling + cleanup), `LogbookPanel` (tampilan per peran).
Pertanyaan yang pasti muncul:
1. Kenapa angka dashboard dari backend, bukan dihitung dari tabel? (anti-tujuan brief: tabel hanya satu halaman)
2. Apa yang terjadi kalau `return () => clearInterval(timer)` dihapus? (timer menumpuk setiap dashboard dibuka)
3. Kenapa `e.preventDefault()` di setiap `onSubmit`? (browser akan reload halaman dan state React hilang)
4. Kenapa tombol nilai tidak dinonaktifkan saat logbook < 8? (aturan sebenarnya di backend; skenario 4 butuh bukti 409)
