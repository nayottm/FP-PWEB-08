# Status Frontend — Bagian C (Anargya)

> Diperbarui 2026-12-09 · branch `fe/pendaftaran-c` · pembagian peran mengikuti [PEMBAGIAN-TUGAS.md](../PEMBAGIAN-TUGAS.md).
> Cara menjalankan: `cd frontend`, salin `.env.example` jadi `.env`, `npm install`, `npm run dev`.
> Selama backend belum siap, `VITE_USE_MOCK=true` memakai data contoh di `src/mock/`.

## Sudah jadi (131 tes lulus, lint dan build bersih)

| Bagian | File utama | Keterangan |
|---|---|---|
| Fondasi | `src/main.tsx`, `src/routes.tsx`, `src/paths.ts`, `src/index.css` | Vite + React + TypeScript + React Router + Tailwind. Semua halaman terdaftar di satu file `routes.tsx` |
| Helper `api()` | `src/lib/api.ts`, `src/lib/api-error.ts` | Satu pintu ke backend: kirim JWT, error API diubah jadi `ApiError { status, message, errors }` |
| Sesi login | `src/lib/auth-storage.ts`, `src/auth/AuthContext.tsx`, `src/auth/RequireRole.tsx` | Sesi disimpan di localStorage key `sikap.auth`. `RequireRole` menjaga route per peran |
| Mock API | `src/mock/` | Data contoh berbentuk sama dengan kontrak API. Pemilih akun contoh tampil di `/login` selama mock aktif |
| Ambil data | `src/lib/useFetch.ts`, `src/pages/pendaftaran/listQuery.ts` | `useFetch` membatalkan request lama. `listQuery` membaca/menulis cari, filter, sort, halaman di URL |
| Tema + app shell | `src/components/AppLayout.tsx`, `src/components/shell/` | Tema "Tinta Stempel", sidebar dengan menu per peran, nama pengguna, tombol logout |
| Komponen reusable | `src/components/` | `StatusBadge`, `DataTable`, `Pagination`, `ConfirmButton`, `ErrorAlert` |
| Aturan tombol aksi | `src/pages/pendaftaran/aksi.ts` | `getAksi(status, peran)` menentukan tombol yang muncul. Kuota 0 → tombol Terima nonaktif + alasan |

## Belum dikerjakan (masih tugas C)

Halamannya sudah terdaftar di router, tapi isinya baru judul (placeholder).

- [ ] **`/pendaftaran`** (`PendaftaranListPage.tsx`): tabel + kotak cari + filter status/mitra + sort kolom + pagination, state disimpan di URL. Tombol "Daftar KP" hanya untuk mahasiswa.
- [ ] **`/pendaftaran/:id`** (`PendaftaranDetailPage.tsx`): info, tabel pilihan mitra, tombol aksi dari `getAksi`, form "Mulai" (pilih dosen + tanggal), timeline log aktivitas, slot logbook untuk D.
- [ ] **`/pendaftaran/baru` dan `/pendaftaran/:id/ubah`** (`PendaftaranFormPage.tsx`): maks. 3 pilihan mitra, dropdown dari `/mitra/options`, pesan error dari API.
- [ ] **Sambung ke backend asli**: ubah `VITE_USE_MOCK=false` begitu endpoint B siap.
- [ ] **Bukti skenario 1 lewat antarmuka**: Budi daftar Mitra A & B → diverifikasi → diterima di A. Screenshot tiap langkah.
- [ ] Bagian C di README (D yang menyatukan).

Setiap halaman wajib punya status memuat, kondisi kosong, dan pesan error/validasi.

## Lanjutan ke anggota lain

| Ke | Yang perlu dilakukan | Titik sambung di kode |
|---|---|---|
| **D (Khalifa)** | Halaman `/login` asli (ganti placeholder), dashboard, CRUD mitra, logbook | `src/routes.tsx` bagian "Bagian D". Sesi pakai `useAuth()` dan key `sikap.auth`. Menu logbook ditambah di `src/components/shell/menu.ts` (baris bertanda `// D:`). **Layout dan `RequireRole` sudah ada, jangan dibuat ulang** |
| **B (Nayottama)** | Endpoint login dan pendaftaran yang dipakai halaman C | Bentuk data yang diharapkan ada di `src/types/api.ts` |
| **A (Abhista)** | `GET /mitra/options` untuk dropdown formulir, enum dan nama kolom di schema | `src/types/api.ts`, `src/mock/data/` |
| **A (review)** | Review pull request ini (review silang A ↔ C) | — |

## Perlu disepakati kelompok sebelum halaman C diselesaikan

1. **B:** respons login berbentuk `{ token, user }`?
2. **B:** bentuk baris `GET /pendaftaran`, kolom yang bisa di-sort, jumlah per halaman, dan arti filter `mitraId`.
3. **B:** `DELETE` = batal lunak? Body untuk `tolak-mitra` dan `mulai`? Aksi mengembalikan data detail terbaru?
4. **A/B:** nilai enum `Role` dan `StatusLogbook`, tipe ID (angka atau teks).
5. **A/B:** perlu endpoint baru `GET /dosen/options` supaya koordinator bisa memilih dosen di aksi "Mulai".
6. **A:** arti kolom `posisi` di tabel `PilihanMitra`.
7. **Kelompok:** boleh melamar ke mitra yang kuotanya 0?
8. **Info:** ada route tambahan `/pendaftaran/:id/ubah` (hanya frontend).
