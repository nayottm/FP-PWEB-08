# Status Frontend — Bagian C (Anargya)

> Diperbarui 2026-12-15 · branch `fe/halaman-pendaftaran-c` · pembagian peran mengikuti [PEMBAGIAN-TUGAS.md](../PEMBAGIAN-TUGAS.md).
> Cara menjalankan: `cd frontend`, salin `.env.example` jadi `.env`, `npm install`, `npm run dev`.
> `VITE_USE_MOCK=true` memakai data contoh di `src/mock/`; `false` memakai backend asli di `VITE_API_URL`.
> Penjelasan tiap file, alur data, dan persiapan tanya-jawab ada di [PENJELASAN-C.md](PENJELASAN-C.md).

## Sudah jadi (178 tes lulus, typecheck, lint, dan build bersih)

| Bagian | File utama | Keterangan |
|---|---|---|
| Fondasi | `src/main.tsx`, `src/routes.tsx`, `src/paths.ts`, `src/index.css` | Vite + React + TypeScript + React Router + Tailwind |
| Helper `api()` | `src/lib/api.ts`, `src/lib/api-error.ts` | Satu pintu ke backend: kirim JWT, error API diubah jadi `ApiError { status, message, errors }` |
| Sesi login | `src/lib/auth-storage.ts`, `src/auth/AuthContext.tsx`, `src/auth/RequireRole.tsx` | Sesi di localStorage key `sikap.auth`. `RequireRole` menjaga route per peran |
| Mock API | `src/mock/` | Data contoh berbentuk sama dengan kontrak API |
| Ambil data | `src/lib/useFetch.ts`, `src/pages/pendaftaran/listQuery.ts` | `useFetch` membatalkan request lama. `listQuery` membaca/menulis cari, filter, sort, halaman di URL |
| Komponen reusable | `src/components/` | `StatusBadge`, `DataTable`, `Pagination`, `ConfirmButton`, `ErrorAlert` |
| Aturan tombol aksi | `src/pages/pendaftaran/aksi.ts` | `getAksi(pendaftaran, user)` menentukan tombol yang muncul |
| **Daftar pendaftaran** | `PendaftaranListPage.tsx` | Cari nama/NRP, filter status & mitra, sort 4 kolom, pagination; semua di URL |
| **Formulir daftar/ubah** | `PendaftaranFormPage.tsx`, `formPilihan.ts` | 1–3 mitra dari `/mitra/options`, urutan = prioritas, cek di browser + pesan error per field dari API |
| **Detail** | `PendaftaranDetailPage.tsx` | Ringkasan, pilihan mitra (Terima/Tolak per baris), tombol aksi per peran & status, form Mulai KP, riwayat aktivitas, `LogbookPanel` milik D |
| Format tanggal | `src/lib/tanggal.ts` | Tanggal Indonesia zona WIB, tanggal hari ini untuk form Mulai |

## Checklist tugas C

- [x] **`/pendaftaran`**: tabel + cari + filter status/mitra + sort kolom + pagination, state di URL. Tombol "Daftar KP baru" hanya untuk mahasiswa.
- [x] **`/pendaftaran/:id`**: info, pilihan mitra, tombol aksi dari `getAksi`, form "Mulai" (dosen + tanggal), timeline log, `LogbookPanel` (D) saat Berjalan/Selesai.
- [x] **`/pendaftaran/baru` dan `/pendaftaran/:id/ubah`**: maks. 3 pilihan, dropdown dari `/mitra/options`, pesan error dari API.
- [x] **Sambung ke backend asli** (`VITE_USE_MOCK=false`): diuji 2026-12-15, lihat tabel di bawah.
- [x] **Bukti skenario 1 lewat antarmuka**: screenshot di [`docs/bukti-c/`](docs/bukti-c/).
- [x] Bagian C di README.

## Bukti skenario 1 (mock) — Budi daftar Mitra A & B → diverifikasi → diterima di A

| Langkah | Screenshot |
|---|---|
| 1. Budi memilih PT Nusantara Digital (utama) + CV Kode Kreatif | [1-budi-isi-formulir.png](docs/bukti-c/1-budi-isi-formulir.png) |
| 2. Tersimpan, status Diajukan, tombol Ubah/Batalkan | [2-budi-detail-diajukan.png](docs/bukti-c/2-budi-detail-diajukan.png) |
| 3. Koordinator melihat Budi di daftar | [3-koordinator-daftar.png](docs/bukti-c/3-koordinator-daftar.png) |
| 4. Verifikasi → Terima di PT Nusantara Digital, sisa kuota 3 → 2 | [4-koordinator-terima-di-a.png](docs/bukti-c/4-koordinator-terima-di-a.png) |
| 5. CV Kode Kreatif otomatis Gugur, riwayat tercatat | [5-pilihan-gugur-dan-riwayat.png](docs/bukti-c/5-pilihan-gugur-dan-riwayat.png) |

## Uji dengan backend asli (Express + PostgreSQL hasil seed)

| Uji | Hasil |
|---|---|
| Login budi → daftar pendaftaran miliknya | 3 baris (Diverifikasi, Dibatalkan, Ditolak) |
| Budi mendaftar lagi padahal masih punya pendaftaran aktif | Ditolak 409: "Kamu masih punya pendaftaran yang belum selesai (#18, DIVERIFIKASI)" |
| Koordinator: Terima #18 di PT Nusantara Digital → Mulai KP (Agus Prasetyo) | Status Berjalan, panel logbook tampil — [6-backend-asli-mulai-kp.png](docs/bukti-c/6-backend-asli-mulai-kp.png) |
| Filter `status=DIAJUKAN`, sort nama naik/turun | 2 baris, urutan berbalik saat judul kolom diklik |
| Fajar: Ubah pilihan, naikkan pilihan 2 → simpan | Urutan prioritas tertukar, riwayat "Mengubah pilihan mitra" |
| Koordinator: Tolak berkas Gita dengan alasan | Status Ditolak, alasan tampil di riwayat, tombol aksi hilang |

## Catatan untuk anggota lain

| Ke | Catatan |
|---|---|
| **B** | Nama aksi di `LogAktivitas` dipetakan ke teks di `components/warnaStatus.ts` (`LABEL_AKSI`). Kalau menambah aksi baru, tambahkan juga di sana; kalau lupa, kodenya tampil apa adanya |
| **D** | `LogbookPanel` dipasang di detail saat status Berjalan/Selesai, dengan `onBerubah={reload}` |
| **Semua** | `ErrorAlert` punya prop baru opsional `saran` untuk mengganti teks petunjuk bawaan. Pemakaian lama tidak berubah |
