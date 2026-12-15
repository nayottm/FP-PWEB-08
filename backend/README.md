# SIKAP Backend

REST API untuk SIKAP: login, mitra, pendaftaran KP, aksi koordinator, logbook, nilai, dan dashboard.
Bagian A (Abhista) membuat database, fondasi server, mitra, dan dashboard. Bagian B (Nayottama) membuat login, pendaftaran, aksi, dan logbook.

| Hal | Isi |
|---|---|
| Teknologi | Node.js 20.19+ (ESM), Express 5, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL (Neon), JWT, bcryptjs |
| Alamat | `http://localhost:3000` |
| Daftar endpoint | [`../docs/KONTRAK-API.md`](../docs/KONTRAK-API.md) |
| Arsitektur dan aturan | [`../docs/ARSITEKTUR.md`](../docs/ARSITEKTUR.md) |

## Prasyarat

| Alat | Untuk |
|---|---|
| Node.js 20.19+, 22.12+, atau 24+ (syarat Prisma 7) | Menjalankan server |
| Database PostgreSQL di Neon | Penyimpanan data (connection string tanpa `-pooler` + `?sslmode=require`) |
| Thunder Client / Postman (opsional) | Mencoba endpoint |

## Menjalankan pertama kali

Semua perintah dijalankan di folder `backend`.

```bash
cp .env.example .env          # isi DATABASE_URL Neon (tanpa "-pooler") & ganti JWT_SECRET
npm install
npm run db:generate           # membuat Prisma Client
npm run db:deploy             # menerapkan 2 migrasi ke database Neon
npm run db:seed               # mengisi data contoh (aman diulang)
npm run dev                   # server + restart otomatis saat file berubah
```

Cek: <http://localhost:3000/health> menjawab `{"status":"ok"}`.

### Isi `.env`

| Variabel | Contoh | Fungsi |
|---|---|---|
| `DATABASE_URL` | `postgresql://USER:PASSWORD@HOST.neon.tech/neondb?sslmode=require` | Alamat database Neon (tanpa `-pooler`) |
| `JWT_SECRET` | teks acak panjang | Kunci tanda tangan token. Jangan di-commit |
| `JWT_EXPIRES_IN` | `8h` | Lama token berlaku |
| `PORT` | `3000` | Port server |
| `CORS_ORIGIN` | `http://localhost:5173` | Alamat frontend. Pisahkan dengan koma bila lebih dari satu |

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server dengan `node --watch` |
| `npm start` | Server tanpa restart otomatis |
| `npm run db:generate` | Membuat ulang Prisma Client setelah `schema.prisma` berubah |
| `npm run db:migrate` | Menerapkan migrasi (dan membuat migrasi baru bila skema berubah) |
| `npm run db:deploy` | Menerapkan migrasi tanpa membuat yang baru (server/CI) |
| `npm run db:seed` | Mengosongkan lalu mengisi ulang data contoh |
| `npm run db:reset` | Menghapus database, migrasi ulang, lalu seed |
| `npm run token -- <email>` | Membuat token untuk akun seed tanpa login |
| `npm test` | 30 tes integrasi. **Menjalankan seed**, jadi data diisi ulang. Lihat catatan di [Pengujian](#pengujian) |

## Struktur folder

```
backend/
  prisma.config.ts            alamat database, folder migrasi, perintah seed (gaya Prisma 7)
  prisma/
    schema.prisma             6 tabel + 4 enum
    migrations/
      20261213000000_init/          tabel, relasi, unique
      20261213000100_guard_aturan/  CHECK, partial unique index, trigger log
    seed.js                   14 akun, 6 mitra, 25 pendaftaran, logbook, log aktivitas
  scripts/make-token.js       token untuk uji manual
  src/
    server.js                 membuka port
    app.js                    CORS, JSON 100 KB, routes, 404, error handler
    config.js                 membaca .env
    routes/                   auth, dosen, mitra, dashboard, pendaftaran, logbook
    validators/               mitra.js, pendaftaran.js (400 + errors per field)
    services/                 auth, mitra, dashboard, pendaftaran, aksi, logbook
    middleware/               auth.js (authenticate, authorize), error.js (format error)
    lib/
      transisi.js             tabel perpindahan status + assertTransition
      filters.js              filter mitra yang dipakai bersama dashboard dan daftar pendaftaran
      httpError.js            HttpError + badRequest/unauthorized/forbidden/notFound/conflict
      jwt.js, parse.js, prisma.js
  tests/
    api.test.js               13 tes bagian A
    pendaftaran.test.js       17 tes bagian B
  docs/erd.png, erd.dot       diagram relasi tabel
```

### Pembagian file

| Bagian | File |
|---|---|
| A | `prisma/*`, `src/app.js`, `src/server.js`, `src/config.js`, `src/middleware/*`, `src/lib/{filters,httpError,jwt,parse,prisma}.js`, mitra, dashboard, `tests/api.test.js` |
| B | `src/lib/transisi.js`, auth, dosen, pendaftaran, aksi, logbook (routes, validators, services), `tests/pendaftaran.test.js` |

## Database

![ERD](docs/erd.png)

Penjelasan tiap tabel dan daftar aturan yang dijaga database ada di [`../docs/ARSITEKTUR.md`](../docs/ARSITEKTUR.md#pertahanan-di-database).
Singkatnya: migrasi kedua (`guard_aturan`) membuat database sendiri menolak kuota minus, pendaftaran ganda, diterima di dua mitra, nilai sebelum selesai, dan perubahan riwayat aktivitas, walau kode backend punya bug.

Mengubah skema:
1. Ubah `prisma/schema.prisma`.
2. `npm run db:migrate -- --name nama_perubahan` (membuat folder migrasi baru).
3. Commit folder migrasi itu. Jangan mengedit migrasi yang sudah di-commit.

## Data seed

Password semua akun: `password`.

| Peran | Akun |
|---|---|
| Koordinator | Rina Wulandari, `koordinator@sikap.test` |
| Dosen | Agus Prasetyo (`agus@`), Sari Dewi (`sari@`), Bambang Hartono (`bambang@`) |
| Mahasiswa | Budi, Citra, Dimas, Eka, Fajar, Gita, Hendra, Indah, Joko, Kartika (`namadepan@sikap.test`, NRP 5027259001 sampai 010) |

| Mitra | Bidang | Kota | Kuota |
|---|---|---|---|
| PT Nusantara Digital | Pengembangan Web | Surabaya | 5 |
| CV Kode Kreatif | Aplikasi Mobile | Malang | 3 |
| PT Data Samudra | Data Engineering | Jakarta | **0** (uji kuota penuh) |
| Lintas Awan | Cloud & DevOps | Bandung | 4 |
| Garuda Siber Nusantara | Keamanan Siber | Surabaya | **1** (uji kursi terakhir) |
| PT Arek Teknologi | Pengembangan Web | Sidoarjo | 3 |

25 pendaftaran mencakup semua status. Yang aktif (satu per mahasiswa) disiapkan untuk skenario uji:

| Mahasiswa | Kondisi | Untuk |
|---|---|---|
| Budi | Diverifikasi, pilihan Nusantara Digital + Lintas Awan | Skenario 1 dan 5: terima di mitra A, pilihan lain gugur |
| Citra | Diverifikasi, pilihan pertama Data Samudra (kuota 0) | Skenario 2: terima → 409 "Kuota penuh" |
| Dimas | Diverifikasi, pilihan Garuda Siber (kuota 1) | Kursi terakhir dan uji balapan (R3) |
| Eka | Berjalan, dosen Sari, 3 logbook (minggu 2 revisi) | Kirim ulang revisi, pemeriksaan dosen |
| Fajar, Gita | Diajukan | Ubah, batalkan, verifikasi, tolak berkas |
| Hendra | Diterima di CV Kode Kreatif | Mulai KP, batalkan penempatan |
| Indah | Berjalan, dosen Agus, 5 logbook disetujui, terakhir 11 hari lalu | Skenario 4: nilai → 409; muncul di "logbook tertinggal" |
| Joko, Kartika | Sudah Selesai (nilai 85 dan 90) | Riwayat dan dashboard |

Seed memeriksa dirinya sendiri sebelum menulis: harus tepat 25 pendaftaran, dan status akhir tiap aksi harus sama dengan status awal aksi berikutnya.

## Pengujian

```bash
npm test
```

Tes memakai database dari `.env` dan menjalankan seed di awal. Jangan jalankan di database berisi data penting.

> **Catatan (dicek 15 Des 2026):** `node --test` menjalankan kedua file tes **bersamaan** di satu database. `api.test.js` mengubah mitra 4 dan 5, jadi 5 tes di `pendaftaran.test.js` (skenario 1, 3, 5, R3, CRUD mahasiswa) bisa gagal dengan 409. Masing-masing file lulus penuh bila dijalankan berurutan:
>
> ```bash
> node --test --test-concurrency=1 tests/api.test.js         # 13 lulus
> node --test --test-concurrency=1 tests/pendaftaran.test.js # 17 lulus
> ```
>
> Perbaikan permanen (keputusan A/B): ubah skrip `test` menjadi `node --test --test-concurrency=1 tests/*.test.js`.

| File | Isi |
|---|---|
| `tests/api.test.js` (13) | 401/403 dan format error, mitra CRUD dan validasi, kuota tidak salah hitung saat bersamaan, dashboard, skenario 6, penolakan oleh database |
| `tests/pendaftaran.test.js` (17) | Login, tabel transisi, daftar dan detail per peran, skenario 1 sampai 5, R3 balapan "terima", CRUD mahasiswa, tolak, mulai, logbook, selesai |

Uji manual: `npm run token -- koordinator@sikap.test`, tempel di Thunder Client sebagai Bearer Token, lalu coba endpoint di [`KONTRAK-API.md`](../docs/KONTRAK-API.md).

## Menambah endpoint baru

1. Catat dulu di `docs/KONTRAK-API.md` (method, path, peran, body, jawaban, error).
2. Validator di `src/validators/`: lempar `badRequest('Isian belum benar', { field: 'pesan' })`.
3. Service di `src/services/`: cek aturan dari data tersimpan. Perubahan beberapa baris di dalam `prisma.$transaction`; perubahan status lewat `ubahStatus()` dan `assertTransition()`.
4. Route di `src/routes/`: `authenticate`, `authorize('PERAN')`, validator, service.
5. Tes di `tests/`.

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| `Can't reach database server` (`P1001`) | Koneksi internet bermasalah atau `DATABASE_URL` Neon salah | Cek internet, pastikan `DATABASE_URL` di `.env` benar dan berakhiran `?sslmode=require` |
| `@prisma/client did not initialize yet` | Prisma Client belum dibuat | `npm run db:generate` |
| Frontend kena error CORS | Alamat frontend tidak ada di `CORS_ORIGIN` | Tambahkan, pisahkan dengan koma, restart server |
| Semua request 401 setelah ganti `.env` | `JWT_SECRET` berubah, token lama tidak berlaku | Login ulang |
| `prisma migrate` / `seed` gagal di Neon | Connection string masih memakai `-pooler` | Di Neon Console matikan *Pooled connection* (pakai URL tanpa `-pooler`) |
| `npm test` mengubah data yang sedang didemokan | Tes menjalankan seed | Jalankan `npm run db:seed` lagi sebelum demo |
