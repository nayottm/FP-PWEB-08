# FP-PWEB-08 SISTEM INFORMASI KERJA PRAKTIK

### Anggota:
| Nama | NRP |
|---|---|
| Abhista Athallah Dyfan | 5027251006 |
| Ahmad Nayottama Juliansyah | 5027251045 |
| Anargya Shafa Setyadi Putra | 5027251081 |
| Khalifa Suryadinata | 5027251104 |

---

## Pembagian bagian

| Kode | Anggota | Bagian | Dokumentasi |
|---|---|---|---|
| **A** | Abhista Athallah Dyfan | Database dan API data (mitra, dashboard) | [Bagian A di bawah](#bagian-a--database-dan-api-data) · [`backend/README.md`](backend/README.md) |
| **B** | Ahmad Nayottama Juliansyah | API pendaftaran, aturan bisnis, transaksi | [Bagian B di bawah](#bagian-b--api-pendaftaran-aturan-bisnis-transaksi) · [`docs/KONTRAK-API.md`](docs/KONTRAK-API.md) |
| **C** | Anargya Shafa Setyadi Putra | Frontend alur pendaftaran | [Bagian C di bawah](#bagian-c--frontend-alur-pendaftaran) · [`frontend/STATUS-C.md`](frontend/STATUS-C.md) |
| **D** | Khalifa Suryadinata | Frontend dashboard, logbook, mitra, login | [Bagian D di bawah](#bagian-d--frontend-dashboard-logbook-mitra-login) · [`frontend/STATUS-D.md`](frontend/STATUS-D.md) |

Rincian tugas: [`PEMBAGIAN-TUGAS.md`](PEMBAGIAN-TUGAS.md) · Checklist: [`PROGRESS.md`](PROGRESS.md)

---

## Tentang SIKAP

SIKAP mencatat kerja praktik (KP) mahasiswa dari awal sampai akhir: mahasiswa mendaftar ke 1–3 mitra, koordinator memeriksa dan menempatkan, dosen pembimbing memeriksa logbook mingguan lalu memberi nilai.

```mermaid
flowchart LR
  A[Mahasiswa daftar] --> B[Diajukan]
  B -->|koordinator verifikasi| C[Diverifikasi]
  C -->|terima di satu mitra| D[Diterima]
  D -->|mulai KP + dosen| E[Berjalan]
  E -->|8 logbook disetujui + nilai| F[Selesai]
  B -->|tolak berkas| X[Ditolak]
  B -->|mahasiswa batal| Y[Dibatalkan]
  D -->|batalkan penempatan| Y
```

## Menjalankan aplikasi lengkap

**Prasyarat:** Node.js 20.19+ / 22.12+ / 24+, database PostgreSQL di Neon, Git.

```bash
# 1. Backend (terminal pertama)
cd backend
cp .env.example .env          # isi DATABASE_URL Neon (tanpa "-pooler") & ganti JWT_SECRET
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev                   # http://localhost:3000

# 2. Frontend (terminal kedua)
cd frontend
npm install
cp .env.example .env          # lalu ubah VITE_USE_MOCK=false agar memakai backend asli
npm run dev                   # http://localhost:5173
```

Mau mencoba tampilan tanpa backend? Pakai `VITE_USE_MOCK=true`; detailnya di [`frontend/README.md`](frontend/README.md).

### Akun demo (dari seed)

Password semua akun: `password`.

| Peran | Email | Untuk mencoba |
|---|---|---|
| Koordinator | `koordinator@sikap.test` | Dashboard, verifikasi, terima/tolak, mulai KP, kelola mitra |
| Dosen | `agus@sikap.test`, `sari@sikap.test` | Periksa logbook, beri nilai |
| Mahasiswa | `budi@sikap.test` sampai `kartika@sikap.test` | Daftar, ubah, batalkan, kirim logbook |

Mahasiswa mana cocok untuk skenario mana ada di [`backend/README.md`](backend/README.md#data-seed).

### Peta dokumentasi

| Dokumen | Untuk siapa | Isi |
|---|---|---|
| [`docs/PANDUAN-PENGGUNA.md`](docs/PANDUAN-PENGGUNA.md) | Pengguna, penguji | Cara memakai aplikasi per peran, dengan screenshot |
| [`docs/ARSITEKTUR.md`](docs/ARSITEKTUR.md) | Pengembang, dosen | Lapisan sistem, alur "Terima", status, penanganan balapan klik, keamanan |
| [`docs/KONTRAK-API.md`](docs/KONTRAK-API.md) | Pengembang FE/BE | Semua endpoint, body, respons, kode error |
| [`backend/README.md`](backend/README.md) | Pengembang backend | Instalasi, `.env`, seed, tes, troubleshooting |
| [`frontend/README.md`](frontend/README.md) | Pengembang frontend | Mode mock/asli, struktur folder, cara mengubah tampilan |
| [`frontend/PENJELASAN-C.md`](frontend/PENJELASAN-C.md) | Penilai bagian C | Fungsi file, alur data, tanya-jawab |

---

## Bagian A — Database dan API Data

**Penanggung jawab:** Abhista Athallah Dyfan (5027251006)
**Teknologi:** Node.js (ESM) · Express 5 · Prisma 7 · PostgreSQL (Neon) · JWT
**Selesai bila:** semua anggota bisa menyambungkan backend ke database Neon (`migrate deploy` + `seed`) di laptopnya, dan endpoint mitra serta dashboard bisa dicoba lewat Thunder Client/Postman.
Hasilnya: kedua kondisi itu terpenuhi dan 13 tes otomatis lulus (lihat [Bukti pengujian](#bukti-pengujian)).

### Alur pengerjaan

Dikerjakan berurutan dari bawah ke atas: database dulu, lalu fondasi server, lalu endpoint, lalu pengujian.

| Tahap | Pekerjaan | File utama | Hasil |
|---|---|---|---|
| **1. Persiapan** | Folder `backend`, `package.json`, dependensi, database PostgreSQL di Neon, `.env` | `package.json`, `.env.example`, `prisma.config.ts` | Database Neon siap dipakai |
| **2. Skema** | 6 tabel + 4 enum beserta relasinya | `prisma/schema.prisma` | Model data sesuai brief §5 |
| **3. Migrasi** | `init` membuat tabel; `guard_aturan` menambah CHECK dan partial unique index | `prisma/migrations/*` | Database menolak data yang melanggar anti-tujuan, walau kode backend punya bug |
| **4. Seed** | 14 akun, 6 mitra (kuota 1 dan 0), 25 pendaftaran di semua status, logbook, log aktivitas | `prisma/seed.js` | Data siap untuk skenario uji 1–6 |
| **5. Fondasi Express** | Konfigurasi, koneksi Prisma, error seragam `{ message, errors }`, CORS, autentikasi JWT dan pembatasan peran | `src/config.js`, `src/lib/*`, `src/middleware/*`, `src/app.js`, `src/server.js` | Server jalan, `/health` menjawab `ok`, 404 berformat seragam |
| **6. Endpoint mitra** | `GET/POST/PUT/DELETE /mitra`, `GET /mitra/options` | `src/validators/mitra.js`, `src/services/mitra.service.js`, `src/routes/mitra.routes.js` | CRUD dengan validasi per field |
| **7. Endpoint dashboard** | `GET /dashboard/ringkasan?mitraId=&bidang=` | `src/services/dashboard.service.js`, `src/routes/dashboard.routes.js`, `src/lib/filters.js` | Semua angka dihitung di database |
| **8. Uji manual** | Buat token uji lalu coba endpoint di Thunder Client | `scripts/make-token.js` | Status 200, 201, 400, 401, 403, 404 sesuai harapan |
| **9. Uji otomatis** | 13 tes integrasi | `tests/api.test.js` | 13 lulus, 0 gagal |
| **10. Dokumentasi** | ERD dan README | `backend/docs/erd.png`, `backend/README.md` | Siap diserahkan |

### Cara menjalankan

```bash
cd backend
cp .env.example .env          # isi DATABASE_URL Neon (tanpa "-pooler") & ganti JWT_SECRET
npm install
npx prisma generate
npx prisma migrate deploy     # menerapkan 2 migrasi ke database Neon
npx prisma db seed            # mengisi data contoh (aman diulang)
npm run dev                   # http://localhost:3000
```

Cek: buka <http://localhost:3000/health>, harus tampil `{"status":"ok"}`.
Semua perintah `npm` dijalankan di dalam folder `backend`. Password semua akun seed: `password`.

Mencoba endpoint tanpa menunggu login milik B:

```bash
npm run token -- koordinator@sikap.test     # tempel hasilnya sebagai Bearer Token
```

### ERD

![ERD SIKAP](backend/docs/erd.png)

### Apa yang dijaga database

| Aturan | Mencegah |
|---|---|
| `CHECK kuota >= 0`, `sisaKuota >= 0`, `sisaKuota <= kuota` | Kuota minus |
| Satu pendaftaran aktif per mahasiswa (partial unique index) | Pendaftaran ganda |
| Satu pilihan `DITERIMA` per pendaftaran (partial unique index) | Diterima di dua mitra |
| `unique(pendaftaranId, prioritas)` + prioritas 1–3 | Lebih dari 3 pilihan mitra |
| `unique(pendaftaranId, mingguKe)` | Logbook minggu yang sama terkirim dua kali |
| Trigger pada `LogAktivitas` | Jejak aktivitas diubah-ubah |

### Endpoint

| Endpoint | Peran | Fungsi |
|---|---|---|
| `GET /health` | publik | Cek server hidup |
| `GET /mitra?q=&bidang=` | semua yang login | Daftar mitra, cari di nama/bidang/kota |
| `GET /mitra/options` | semua yang login | Isi dropdown formulir (`?tersedia=true` hanya yang masih ada kuota) |
| `GET /mitra/:id` | semua yang login | Detail mitra |
| `POST /mitra` | KOORDINATOR | Tambah mitra, `sisaKuota = kuota` |
| `PUT /mitra/:id` | KOORDINATOR | Ubah mitra; kuota baru tidak boleh di bawah jumlah terisi (409) |
| `DELETE /mitra/:id` | KOORDINATOR | Hapus; mitra yang sudah dipakai pendaftaran ditolak (409) |
| `GET /dashboard/ringkasan?mitraId=&bidang=` | KOORDINATOR | Total, per status, kuota per mitra, logbook tertinggal, 10 aktivitas terakhir |

Dashboard dihitung oleh database atas seluruh data (bukan data per halaman) dalam satu transaksi `RepeatableRead`.
Filter mitra dipakai bersama dengan `GET /pendaftaran` lewat `src/lib/filters.js`, sehingga angka dashboard dan hasil filter di tabel dijamin sama (skenario 6).

### Bukti pengujian

`npm test` (menjalankan seed, jadi database dikosongkan dan diisi ulang):

```
✔ tanpa token → 401, peran salah → 403, format error seragam
✔ GET /mitra/options: semua peran, kolom ringkas, mitra penuh ikut
✔ GET /mitra: cari q, filter bidang, detail, 404
✔ POST /mitra: validasi per field (400) lalu sukses (201, sisaKuota = kuota)
✔ PUT /mitra/:id: kuota tidak boleh di bawah yang terisi; sisaKuota ikut menyesuaikan
✔ PUT bersamaan dengan "terima": sisaKuota tidak pernah salah hitung (UPDATE atomik)
✔ DELETE /mitra/:id: dipakai → 409, belum dipakai → 204, lalu 404
✔ dashboard tanpa filter: angka dari database
✔ logbook tertinggal: Indah (logbook terakhir 11 hari lalu) ada, Eka (2 hari lalu) tidak
✔ skenario 6: dashboard dengan filter = jumlah hasil filter yang sama di tabel pendaftaran
✔ dashboard: parameter salah → 400
✔ database menolak data yang melanggar anti-tujuan (CHECK / partial unique)
✔ errorHandler menerjemahkan penolakan database menjadi 409, bukan 500
ℹ tests 13   ℹ pass 13   ℹ fail 0
```

Uji manual di Thunder Client:

| Request | Token | Hasil |
|---|---|---|
| `GET /mitra` | tanpa | 401 |
| `GET /mitra`, `/mitra/options`, `/dashboard/ringkasan` | koordinator | 200 (6 mitra; `total` = 25) |
| `GET /mitra/999` | koordinator | 404 |
| `POST /mitra` dengan field `kota` kosong | koordinator | 400, `errors.kota = "Kota wajib diisi"` |
| `POST /mitra` dengan body benar | koordinator | 201, `sisaKuota` = `kuota` |
| `POST /mitra` | budi (mahasiswa) | 403 |

### Dokumentasi lengkap

Struktur folder, penjelasan tiap migrasi, data seed untuk setiap skenario, tabel pembuatan langkah demi langkah,
daftar masalah yang pernah muncul, dan catatan untuk anggota B ada di [`backend/README.md`](backend/README.md).

---

<!-- Bagian berikut diisi anggota lain -->

## Bagian B — API Pendaftaran, Aturan Bisnis, Transaksi

**Penanggung jawab:** Ahmad Nayottama Juliansyah (5027251045)
**Teknologi:** Express 5 · Prisma 7 (`$transaction`, update bersyarat) · JWT · bcryptjs

> Bagian ini disusun dari kode yang ada di repo. Mohon dicek ulang oleh B.

### Yang dibuat

| Endpoint | Peran | File |
|---|---|---|
| `POST /auth/login` | publik | `src/services/auth.service.js` |
| `GET/POST /pendaftaran`, `GET/PUT/DELETE /pendaftaran/:id` | sesuai peran | `src/services/pendaftaran.service.js`, `src/validators/pendaftaran.js` |
| `POST /pendaftaran/:id/verifikasi`, `tolak`, `terima`, `tolak-mitra`, `mulai`, `batalkan-penempatan` | KOORDINATOR | `src/services/aksi.service.js` |
| `POST /pendaftaran/:id/logbook`, `PATCH /logbook/:id`, `POST /pendaftaran/:id/selesai` | MAHASISWA / DOSEN | `src/services/logbook.service.js` |
| `GET /dosen/options` | KOORDINATOR | `src/routes/dosen.routes.js` |

Bentuk body dan respons tiap endpoint: [`docs/KONTRAK-API.md`](docs/KONTRAK-API.md).

### Tiga aturan bisnis

| Aturan | Arti | Cara dijaga |
|---|---|---|
| **R1** Alur status | Status hanya boleh pindah lewat jalur yang sah, oleh peran yang sah | `assertTransition(dari, ke, peran)` di `src/lib/transisi.js`: salah jalur 409, salah peran 403 |
| **R2** Batas dari data tersimpan | Kuota > 0, maksimal 3 pilihan, satu pendaftaran aktif, minimal 8 logbook disetujui sebelum nilai | Dicek dari database di dalam transaksi, bukan dari isi request |
| **R3** Tidak ada aksi ganda | Dua klik bersamaan tidak boleh sama-sama berhasil | `updateMany` dengan syarat status/kuota di `where`, lalu cek `count`; 0 baris berarti 409 |

### Transaksi "Terima"

Semua langkah di satu `prisma.$transaction`. Satu langkah gagal, semuanya dibatalkan.

1. Ubah status `DIVERIFIKASI` ke `DITERIMA` hanya bila status masih `DIVERIFIKASI` (R3).
2. Kurangi `sisaKuota` mitra hanya bila `sisaKuota > 0`; kalau 0 baris, 409 "Kuota penuh" (R2).
3. Pilihan yang diterima menjadi `DITERIMA`, pilihan lain yang masih `MENUNGGU` menjadi `GUGUR`.
4. Tulis `LogAktivitas`.

Diagram urutannya ada di [`docs/ARSITEKTUR.md`](docs/ARSITEKTUR.md).

### Bukti skenario

`tests/pendaftaran.test.js`, 17 tes, semua lulus saat dijalankan berurutan (lihat catatan di [`backend/README.md`](backend/README.md#pengujian)):

| Skenario | Nama tes |
|---|---|
| 1 Budi diterima di Mitra A | `skenario 1 (positif): Budi diterima di Mitra A → DITERIMA, kuota A −1, pilihan B GUGUR, log tercatat` |
| 2 Kuota 0 | `skenario 2 (negatif, kuota): terima Citra di mitra kuota 0 → 409 "Kuota penuh"` |
| 3 Terima ganda | `skenario 3 (negatif, ganda): terima ulang Budi / terima di B → 409` |
| 4 Nilai saat logbook baru 5 | `skenario 4 (negatif, status): dosen memberi nilai saat logbook baru 5 → 409` |
| 5 Batalkan penempatan | `skenario 5 (pembatalan): batalkan penempatan Budi → DIBATALKAN, kuota A +1` |
| R3 Klik bersamaan | `R3: dua klik "terima" bersamaan → hanya satu berhasil, kuota berkurang tepat 1` |

Skenario 6 (dashboard) diuji di `tests/api.test.js` milik A.

## Bagian C — Frontend Alur Pendaftaran

**Penanggung jawab:** Anargya Shafa Setyadi Putra (5027251081)
**Teknologi:** React 19 · React Router · Tailwind CSS 4 · TypeScript · Vitest

### Yang dibuat

| Halaman | Isi |
|---|---|
| `/pendaftaran` | Tabel pendaftaran: cari nama/NRP (Enter), filter status dan mitra, sort kolom, pagination. Semua state tersimpan di query URL, jadi bisa di-refresh dan dibagikan. Mahasiswa hanya melihat pendaftarannya sendiri (diatur backend). |
| `/pendaftaran/baru`, `/pendaftaran/:id/ubah` | Formulir mahasiswa: 1–3 pilihan mitra dari `/mitra/options`, posisi opsional, tombol naikkan urutan (prioritas = urutan baris). Validasi di browser memakai pesan dan kunci field yang sama dengan backend; error 400/409 dari API tampil di samping field atau sebagai banner. |
| `/pendaftaran/:id` | Ringkasan, pilihan mitra (sisa kuota, status per pilihan), tombol aksi sesuai peran + status (ubah, batalkan, verifikasi, tolak berkas dengan alasan, terima/tolak per mitra, batalkan penempatan, mulai KP), riwayat aktivitas dari `LogAktivitas`, dan panel logbook (komponen D) saat KP berjalan/selesai. |

Ketiga halaman punya kondisi **memuat**, **kosong**, dan **error**. Komponen yang dipakai ulang: `DataTable`, `Pagination`, `StatusBadge`, `ConfirmButton`, `ErrorAlert`. Tombol yang disembunyikan hanya kenyamanan; backend tetap menolak dengan 403/409.

### Bukti skenario 1 (data tiruan)

| Langkah | Screenshot |
|---|---|
| Budi mengisi formulir dengan 2 pilihan | [1-budi-isi-formulir](frontend/docs/bukti-c/1-budi-isi-formulir.png) |
| Detail pendaftaran Budi, status Diajukan | [2-budi-detail-diajukan](frontend/docs/bukti-c/2-budi-detail-diajukan.png) |
| Koordinator melihat daftar pendaftaran | [3-koordinator-daftar](frontend/docs/bukti-c/3-koordinator-daftar.png) |
| Koordinator memverifikasi lalu menerima di PT Nusantara Digital (sisa kuota 3 → 2) | [4-koordinator-terima-di-a](frontend/docs/bukti-c/4-koordinator-terima-di-a.png) |
| Pilihan lain menjadi Gugur, riwayat aktivitas tercatat | [5-pilihan-gugur-dan-riwayat](frontend/docs/bukti-c/5-pilihan-gugur-dan-riwayat.png) |
| Backend asli: terima lalu Mulai KP dengan dosen pembimbing, panel logbook muncul | [6-backend-asli-mulai-kp](frontend/docs/bukti-c/6-backend-asli-mulai-kp.png) |

### Uji dengan backend asli (`VITE_USE_MOCK=false`)

| Uji | Hasil |
|---|---|
| Budi mendaftar lagi saat masih punya pendaftaran berjalan | 409, pesan tampil di formulir |
| Koordinator: filter Diajukan, sort nama naik/turun | Sesuai, URL ikut berubah |
| Fajar mengubah urutan pilihan | Urutan tertukar, riwayat "Mengubah pilihan mitra" |
| Koordinator menolak berkas Gita dengan alasan | Status Ditolak, alasan tampil di riwayat, tombol aksi hilang |
| Terima #18 di PT Nusantara Digital, lalu Mulai KP | Status Berjalan, panel logbook tampil |

### Tes otomatis

`cd frontend && npx vitest run` → 178 tes lulus, termasuk `halamanPendaftaran.test.tsx` (9 tes alur tiga halaman lewat router asli). `npx tsc -b`, `npm run lint`, dan `npm run build` bersih.

Penjelasan file, alur data tombol "Terima", dan tanya-jawab ada di [`frontend/PENJELASAN-C.md`](frontend/PENJELASAN-C.md); status rinci di [`frontend/STATUS-C.md`](frontend/STATUS-C.md).

## Bagian D — Frontend Dashboard, Logbook, Mitra, Login

**Penanggung jawab:** Khalifa Suryadinata (5027251104)
**Teknologi:** React 19 · React Router · Tailwind CSS 4 · TypeScript · Vitest

> Bagian ini disusun dari kode yang ada di repo. Mohon dicek ulang oleh D.

### Yang dibuat

| Halaman | File | Isi |
|---|---|---|
| `/login` | `src/pages/LoginPage.tsx` | Masuk dengan email dan password; token disimpan di `localStorage` (`sikap.auth`). Koordinator diarahkan ke `/dashboard` |
| `/dashboard` | `src/pages/dashboard/DashboardPage.tsx` | Total, jumlah per status, kuota per mitra, logbook tertinggal, 10 aktivitas terakhir. Filter mitra dan bidang. Diperbarui otomatis tiap 10 detik |
| `/mitra`, `/mitra/baru`, `/mitra/:id/edit` | `src/pages/mitra/MitraListPage.tsx`, `MitraFormPage.tsx` | Cari dan filter mitra, tambah, ubah, hapus (khusus koordinator); error 400/409 tampil di samping field |
| Panel logbook di detail pendaftaran | `src/pages/logbook/LogbookPanel.tsx` | Mahasiswa mengirim logbook mingguan dan mengirim ulang yang direvisi; dosen menyetujui/meminta revisi lalu memberi nilai |

### Tampilan

| Halaman | Screenshot |
|---|---|
| Login | [login](docs/gambar/login.png) |
| Dashboard koordinator | [koordinator-dashboard](docs/gambar/koordinator-dashboard.png) |
| Daftar mitra | [koordinator-mitra](docs/gambar/koordinator-mitra.png) |
| Logbook mahasiswa | [mahasiswa-logbook](docs/gambar/mahasiswa-logbook.png) |
| Dosen memeriksa logbook dan memberi nilai | [dosen-logbook-nilai](docs/gambar/dosen-logbook-nilai.png) |

Screenshot diambil dengan data tiruan (`VITE_USE_MOCK=true`).

### Tes otomatis

| File | Jumlah | Isi |
|---|---|---|
| `src/mock/mockD.test.ts` | 15 | Aturan mock untuk dashboard, mitra, dan logbook mengikuti backend |
| `src/pages/logbook/LogbookPanel.test.tsx` | 3 | Tampilan panel logbook per peran |

Skenario 6 (angka dashboard dengan filter = jumlah di tabel pendaftaran) dibuktikan di backend, `tests/api.test.js`.
Status rinci: [`frontend/STATUS-D.md`](frontend/STATUS-D.md).