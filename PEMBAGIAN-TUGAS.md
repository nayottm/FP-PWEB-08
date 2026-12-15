# Pembagian Tugas — FP-PWEB-08 (SIKAP)

> Peran ditetapkan sesuai urutan nama di README. Kalau ada yang lebih nyaman di bagian lain, silakan tukar peran sebelum mulai coding.
> Huruf A/B/C/D sama dengan kode penanggung jawab di [PROGRESS.md](PROGRESS.md).

## Ringkasan

| Kode | Nama | NRP | Fokus | Repo utama |
|---|---|---|---|---|
| **A** | Abhista Athallah Dyfan | 5027251006 | Database & API data (mitra, dashboard) | `sikap-backend` |
| **B** | Ahmad Nayottama Juliansyah | 5027251045 | API pendaftaran, aturan bisnis, transaksi | `sikap-backend` |
| **C** | Anargya Shafa Setyadi Putra | 5027251081 | Frontend alur pendaftaran | `sikap-frontend` |
| **D** | Khalifa Suryadinata | 5027251104 | Frontend dashboard, logbook, mitra, login + README | `sikap-frontend` |

---

## A — Abhista Athallah Dyfan · Database & API data

**Database (ketentuan 2 — Neon PostgreSQL)**
- Setup database PostgreSQL di Neon dan konfigurasi `DATABASE_URL` (`.env.example`)
- `schema.prisma`: 6 tabel (User, Mitra, Pendaftaran, PilihanMitra, Logbook, LogAktivitas) + 4 enum
- Migrasi `init` dan `guard_aturan` (CHECK kuota, partial unique index) ke Neon
- `seed.js`: 14 akun, 6 mitra (termasuk kuota 1 dan 0), 25 pendaftaran di semua status, logbook dan log aktivitas yang konsisten
- Gambar ERD untuk README

**Backend**
- Setup awal Express: struktur folder, CORS, koneksi Prisma ke Neon, middleware error seragam `{ message, errors }`
- `GET/POST/PUT/DELETE /mitra`, `GET /mitra/options`
- `GET /dashboard/ringkasan?mitraId=&bidang=`: semua angka dari query agregat database

**Selesai bila:** semua anggota bisa menyambungkan `.env` ke Neon lalu menjalankan `migrate deploy` + `seed`, dan endpoint mitra & dashboard bisa dicoba lewat Postman/Thunder Client.

## B — Ahmad Nayottama Juliansyah · Pendaftaran, aturan bisnis, transaksi

**Backend (ketentuan 3 & 4)**
- `POST /auth/login` (JWT berisi role), middleware `auth` dan `requireRole`
- `GET /pendaftaran` dengan cari, filter, sort, pagination → `{ data, total, page, totalPages }`
- `GET /pendaftaran/:id`, `POST/PUT/DELETE /pendaftaran`
- Aksi status: verifikasi, tolak, terima, tolak-mitra, mulai, batalkan-penempatan, logbook, selesai
- `assertTransition(dari, ke, role)` (R1), cek batas dari data tersimpan (R2), cegah aksi ganda (R3)
- Transaksi **"Terima di Mitra X"** dan **"Batalkan penempatan"** dalam `prisma.$transaction`

**Pengujian**
- Koleksi request API untuk skenario 1–5 (positif dan negatif), simpan hasilnya sebagai bukti

**Selesai bila:** semua skenario negatif menghasilkan 409 tanpa ada data yang berubah, dan dua klik "terima" bersamaan hanya berhasil sekali.

## C — Anargya Shafa Setyadi Putra · Frontend alur pendaftaran

**Fondasi frontend**
- Setup Vite + React + React Router + Tailwind
- Helper `api()` berbasis Fetch (kirim JWT, ubah error API jadi objek)
- Komponen reusable: `StatusBadge`, `DataTable`, `Pagination`, `ConfirmButton`, `ErrorAlert`

**Halaman**
- `/pendaftaran`: kotak cari, filter status/mitra, sort kolom, pagination
- `/pendaftaran/:id`: detail, tombol aksi sesuai status dan peran, timeline log aktivitas
- `/pendaftaran/baru`: formulir mahasiswa, dropdown dari `/mitra/options`

**Pengujian**
- Bukti skenario 1 (alur berhasil) **lewat antarmuka**, dari daftar sampai diterima

**Selesai bila:** setiap halaman punya status memuat, kondisi kosong, dan pesan error/validasi dari API.

## D — Khalifa Suryadinata · Dashboard, logbook, mitra, login, README

**Halaman**
- `/login`, simpan sesi, route terlindungi per peran, logout
- `/dashboard`: kartu per status, grafik kuota per mitra, logbook tertinggal, 10 aktivitas terakhir, filter, auto-refresh 10 detik + label "diperbarui hh:mm:ss"
- `/mitra`, `/mitra/:id/edit`: CRUD mitra
- Form logbook (mahasiswa) dan setujui/revisi + beri nilai (dosen), dipasang di halaman detail milik C

**Dokumentasi**
- Koordinator README: menyatukan tulisan semua anggota, tangkapan layar, cara menjalankan
- Bukti skenario 6 (dashboard sesuai data di semua halaman)

**Selesai bila:** dashboard memperbarui diri sendiri dan angkanya sama dengan total hasil filter di halaman daftar.

---

## Tugas bersama (semua anggota)

| Tugas | Pembagian |
|---|---|
| **Wawancara (analisis masalah, 25 poin)** | A dan B: masing-masing 1 kakak tingkat · C: 1 kakak tingkat · D: koordinator KP (bila bisa). Semua menulis kutipan ke satu dokumen bersama |
| **Tulisan README** | Tiap orang menulis bagian yang ia kerjakan; D yang menyatukan |
| **Review pull request** | Silang: A ↔ C, B ↔ D. Backend me-review frontend dan sebaliknya, supaya semua paham kedua sisi |
| **Pemahaman transaksi utama** | B menjelaskan transaksi "Terima di Mitra X" ke tim sebelum minggu 16. **Setiap orang** harus bisa menjelaskannya sendiri saat demo |
| **Gladi demo** | Semua, minimal sekali di localhost sebelum hari demo |

## Urutan kerja dan ketergantungan

1. **Hari pertama, bersama:** sepakati kontrak API (nama endpoint, bentuk request/response, kode error) supaya frontend bisa mulai tanpa menunggu backend jadi.
2. **A lebih dulu:** database Neon + schema + seed dibutuhkan B untuk endpoint, dan dibutuhkan C/D untuk data asli.
3. **C dan D** sambil menunggu bisa memakai data contoh (mock) yang bentuknya sama dengan kontrak API, lalu mengganti ke API asli awal minggu 15.
4. **B** mengerjakan endpoint daftar dan detail lebih dulu (dipakai C), baru aksi status dan transaksi.

| Waktu | A | B | C | D |
|---|---|---|---|---|
| Akhir minggu 14 | Wawancara · schema · migrasi | Wawancara · login · kontrak API | Wawancara · setup FE · komponen | Wawancara · login page · layout |
| Awal minggu 15 | Seed · CRUD mitra | Daftar + detail pendaftaran | Halaman daftar + detail | CRUD mitra · halaman login tersambung |
| Akhir minggu 15 | API dashboard | Aksi status · transaksi · R1–R3 | Tombol aksi · formulir | Dashboard · logbook |
| Awal minggu 16 | ERD + bantu uji | Uji skenario API | Uji alur lewat UI | README · uji dashboard |
| Minggu 16 | **Demo bersama** | | | |
