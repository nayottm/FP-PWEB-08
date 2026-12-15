# Arsitektur SIKAP

Gambaran teknis sistem: bagian apa saja yang ada, bagaimana data mengalir, dan aturan mana yang dijaga di lapisan mana.
Untuk daftar endpoint lengkap lihat [`KONTRAK-API.md`](KONTRAK-API.md). Untuk cara pakai lihat [`PANDUAN-PENGGUNA.md`](PANDUAN-PENGGUNA.md).

## Gambaran sistem

```mermaid
flowchart LR
    B["Browser<br/>React SPA (Vite)"] -- "JSON + Bearer token" --> E["Express 5<br/>REST API :3000"]
    E -- "Prisma Client" --> D[("PostgreSQL 16<br/>Docker :5432")]
    B -. "VITE_USE_MOCK=true" .-> M["Mock API<br/>src/mock (tanpa server)"]
```

| Lapisan | Teknologi | Folder | Pemegang |
|---|---|---|---|
| Tampilan | React 19, React Router 8, Tailwind 4, TypeScript | `frontend/` | C (pendaftaran), D (login, dashboard, mitra, logbook) |
| API | Node.js (ESM), Express 5, JWT, bcryptjs | `backend/src/` | A (fondasi, mitra, dashboard), B (pendaftaran, aksi, logbook) |
| Data | Prisma 7 + adapter `pg`, PostgreSQL 16 | `backend/prisma/` | A |

Analogi singkat: frontend itu loket, backend itu petugas yang memeriksa aturan, database itu lemari arsip yang punya kunci sendiri. Walau petugas lalai, lemari tetap menolak arsip yang salah.

## Alur satu permintaan

Contoh: koordinator menekan **Terima di PT Nusantara Digital**.

```mermaid
sequenceDiagram
    participant U as Koordinator
    participant F as PendaftaranDetailPage
    participant A as api()
    participant R as pendaftaran.routes.js
    participant S as aksi.service.js
    participant DB as PostgreSQL
    U->>F: klik tombol, konfirmasi
    F->>A: POST /pendaftaran/17/terima { mitraId: 1 }
    A->>R: fetch + Authorization: Bearer token
    R->>R: authenticate (cek token) + authorize("KOORDINATOR")
    R->>S: terima(id, body, user)
    S->>DB: BEGIN
    S->>DB: UPDATE status DIVERIFIKASI→DITERIMA WHERE status = DIVERIFIKASI
    S->>DB: UPDATE sisaKuota - 1 WHERE sisaKuota > 0
    S->>DB: pilihan diterima → DITERIMA, sisanya → GUGUR
    S->>DB: INSERT LogAktivitas
    S->>DB: COMMIT (atau ROLLBACK bila satu langkah gagal)
    S-->>F: detail terbaru (200) atau { message, errors } (409)
    F-->>U: tampilan diperbarui / pesan "Kuota penuh"
```

## Backend

### Susunan folder

```
backend/src/
  server.js          menyalakan server (membuka port)
  app.js             merangkai Express: CORS, JSON 100 KB, routes, 404, error handler
  config.js          membaca .env
  routes/            daftar endpoint + penjaga peran, memanggil validator lalu service
  validators/        memeriksa isian, melempar 400 dengan errors per field
  services/          aturan bisnis dan query Prisma
  middleware/        auth.js (token + peran), error.js (format error seragam)
  lib/               transisi.js, filters.js, httpError.js, jwt.js, parse.js, prisma.js
```

Urutan dalam satu endpoint selalu sama: **cek token → cek peran → validasi isian → service → jawab**. Service tidak pernah membaca `req`, jadi bisa dites tanpa HTTP.

### Mesin status (`lib/transisi.js`)

Semua perpindahan status didefinisikan di satu tabel `TRANSISI`: `[dari, ke, peran yang boleh]`. Fungsi `assertTransition(dari, ke, role)` dipanggil sebelum setiap aksi:
- dari status final atau pasangan tidak ada → `409`
- peran tidak ada di daftar → `403`

Diagram status lengkap ada di [`KONTRAK-API.md`](KONTRAK-API.md#status-dan-siapa-yang-mengubahnya).

### Mencegah balapan (race condition)

Dua koordinator bisa menekan "Terima" pada detik yang sama. Penjaganya:

| Teknik | Di mana | Efek |
|---|---|---|
| Update bersyarat: `updateMany({ where: { id, status: dari } })`, lalu cek `count === 1` | `ubahStatus()` di `pendaftaran.service.js` | Yang kalah cepat mendapat `409` "Status sudah berubah", bukan menimpa |
| `sisaKuota: { decrement: 1 }` dengan syarat `sisaKuota > 0` | `aksi.service.js` (terima) | Kuota tidak pernah minus, kursi terakhir hanya untuk satu orang |
| `prisma.$transaction` | semua aksi multi-langkah | Gagal satu langkah = semua dibatalkan |
| Transaksi `RepeatableRead` | `dashboard.service.js` | Semua angka dashboard dari foto data yang sama |

Tes `pendaftaran.test.js` ("R3: dua klik terima bersamaan") mengirim tiga "terima" sekaligus untuk pendaftaran Dimas (dua ke mitra berkuota 1, satu ke mitra lain): tepat satu berhasil, sisanya `409`, dan kuota hanya berkurang 1.

### Pertahanan di database

Dua migrasi di `backend/prisma/migrations/`:
- `20261213000000_init`: tabel, enum, relasi, unique biasa.
- `20261213000100_guard_aturan`: aturan yang tidak bisa ditulis di `schema.prisma`.

| Aturan database | Mencegah |
|---|---|
| `CHECK kuota >= 0`, `sisaKuota >= 0`, `sisaKuota <= kuota` | Kuota minus atau melebihi total |
| `CHECK`: status `DITERIMA`/`BERJALAN`/`SELESAI` wajib punya `mitraDiterimaId` | Diterima tanpa mitra |
| `CHECK`: `BERJALAN`/`SELESAI` wajib punya `dosenId` dan `tglMulai` | KP berjalan tanpa pembimbing |
| `CHECK`: `nilaiAkhir` hanya boleh terisi saat `SELESAI` | Nilai sebelum selesai |
| `CHECK prioritas` 1 sampai 3, `mingguKe` positif | Lebih dari 3 pilihan, minggu ke-0 |
| Partial unique index: satu pendaftaran aktif per mahasiswa | Pendaftaran ganda |
| Partial unique index: satu pilihan `DITERIMA` per pendaftaran | Diterima di dua mitra |
| `unique(pendaftaranId, mitraId)`, `unique(pendaftaranId, prioritas)`, `unique(pendaftaranId, mingguKe)` | Data dobel |
| Trigger pada `LogAktivitas` | Riwayat diubah atau dihapus (hanya boleh tambah) |

Bila kode lolos tapi database menolak, `middleware/error.js` menerjemahkan penolakan itu menjadi `409`, bukan `500`.

### Model data

![ERD SIKAP](../backend/docs/erd.png)

| Tabel | Isi |
|---|---|
| `User` | Akun semua peran. `role`: `MAHASISWA`, `KOORDINATOR`, `DOSEN`. `nrpNip` unik. Password disimpan sebagai hash bcrypt |
| `Mitra` | Perusahaan tempat KP, `kuota` dan `sisaKuota` |
| `Pendaftaran` | Satu pengajuan KP: status, mitra penerima, dosen, tanggal mulai, nilai |
| `PilihanMitra` | 1 sampai 3 pilihan per pendaftaran, status `MENUNGGU`/`DITERIMA`/`DITOLAK`/`GUGUR` |
| `Logbook` | Catatan mingguan, status `MENUNGGU`/`DISETUJUI`/`REVISI` |
| `LogAktivitas` | Jejak setiap aksi: siapa, kapan, status dari dan ke, keterangan |

## Frontend

### Susunan folder

```
frontend/src/
  main.tsx, routes.tsx   pintu masuk + SEMUA halaman beserta peran yang boleh masuk
  paths.ts               semua alamat halaman di satu tempat
  auth/                  AuthContext (siapa yang login), RequireRole (penjaga halaman)
  lib/                   api() (satu pintu ke backend), useFetch, auth-storage, tanggal
  components/            komponen dipakai ulang: DataTable, Pagination, StatusBadge,
                         ConfirmButton, ErrorAlert, AppLayout, shell/ (sidebar, menu), brand/
  pages/                 pendaftaran/ (C), dashboard/, mitra/, logbook/, LoginPage (D)
  mock/                  backend tiruan + data contoh, aktif bila VITE_USE_MOCK=true
  types/api.ts           bentuk data dari backend (sama dengan KONTRAK-API)
```

### Pola yang dipakai di semua halaman

| Pola | Penjelasan |
|---|---|
| Satu pintu `api()` | Menempel token, mengubah error jadi `ApiError { status, message, errors }`. Token kedaluwarsa (401) langsung dibawa ke `/login` |
| `useFetch(path, query)` | Mengambil data, memberi `data`, `isLoading`, `error`, `reload`. Membatalkan fetch lama (`AbortController`) saat filter berubah |
| Tiga keadaan | Setiap halaman punya tampilan memuat, kosong, dan error |
| State di URL | Filter, sort, dan halaman tabel pendaftaran tersimpan di query URL, jadi bisa di-refresh dan dibagikan |
| Tombol per peran dan status | `pages/pendaftaran/aksi.ts` menentukan tombol mana yang muncul. Backend tetap pemutus akhir |
| Error per field | Kunci `errors` dari backend (`pilihan.1.mitraId`, `kuota`) dipasang di samping isian yang sama |
| Polling dashboard | `setInterval` 10 detik dengan `clearInterval` saat halaman ditutup |

### Mode mock

`VITE_USE_MOCK=true` membuat `api()` menjawab dari `src/mock/` tanpa memanggil server. Aturan mock meniru backend (kuota, status, 409), jadi frontend bisa dikerjakan dan didemokan sebelum backend jadi. Halaman tidak tahu bedanya.
Data mock (`src/mock/data/*.json`) berbeda dari data seed backend. Untuk demo resmi pakai backend asli.

## Keamanan

| Lapisan | Yang dilakukan |
|---|---|
| Password | Hash bcrypt (cost 10). Login gagal memberi pesan yang sama untuk email tidak ada dan password salah |
| Token | JWT ditandatangani `JWT_SECRET` dari `.env`, berlaku 8 jam |
| Peran | `authorize(...)` di setiap route + `assertTransition` di setiap aksi |
| Kepemilikan | Mahasiswa hanya data sendiri, dosen hanya bimbingannya (filter di query, bukan di frontend) |
| Isian | Semua body divalidasi; panjang teks dibatasi; body maksimal 100 KB |
| CORS | Hanya alamat di `CORS_ORIGIN` |
| Error | Detail error server hanya di log; pengguna menerima pesan umum |
| Rahasia | Hanya di `.env` (tidak di-commit). `.env.example` berisi contoh tanpa rahasia asli |

## Batasan yang diketahui

| Batasan | Alasan / dampak |
|---|---|
| Token disimpan di `localStorage` | Sederhana untuk demo; rentan bila ada celah XSS. Versi produksi sebaiknya cookie `httpOnly` |
| Tidak ada refresh token | Setelah 8 jam pengguna login ulang |
| Tidak ada pembatas percobaan login (rate limit) | Cukup untuk lingkup kuliah di localhost |
| Tidak ada unggah berkas | Verifikasi berkas dianggap dilakukan di luar sistem |
| Dashboard memakai polling 10 detik | Bukan real-time; cukup untuk satu koordinator |
| `npm test` di backend mengosongkan database lalu mengisi ulang seed | Jangan jalankan di database berisi data penting |
