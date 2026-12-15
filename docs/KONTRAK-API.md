# Kontrak API SIKAP

Semua endpoint backend di satu tempat: siapa boleh memanggil, isi yang dikirim, jawaban yang diterima, dan error yang mungkin muncul.
Frontend dan backend memakai nama field yang sama persis dengan dokumen ini.

Kode sumber: `backend/src/routes/*.routes.js` (daftar endpoint), `backend/src/validators/*` (aturan isian), `backend/src/services/*` (aturan bisnis).

## Aturan umum

| Hal | Aturan |
|---|---|
| Alamat dasar | `http://localhost:3000` (ubah lewat `PORT` di `backend/.env`) |
| Format | JSON. Kirim header `Content-Type: application/json`. Body maksimal 100 KB |
| Login | Semua endpoint selain `/health` dan `/auth/login` butuh header `Authorization: Bearer <token>` |
| Token | JWT berisi `{ sub: idUser, role }`, berlaku 8 jam (`JWT_EXPIRES_IN`) |
| Tanggal | ISO 8601 (`2026-12-15T04:39:09.000Z`). Input tanggal mulai KP memakai `YYYY-MM-DD` |
| Respons aksi | Setiap aksi pada pendaftaran mengembalikan **detail pendaftaran terbaru**, jadi frontend tidak perlu mengambil ulang |

### Format error (sama untuk semua endpoint)

```json
{
  "message": "Isian belum benar",
  "errors": { "kuota": "Kuota harus bilangan bulat 0 sampai 1000" }
}
```

| Status | Arti | Contoh |
|---|---|---|
| 400 | Isian salah. `errors` berisi pesan per field | `kota` kosong, `limit` lebih dari 50 |
| 401 | Belum login, token salah, atau token kedaluwarsa | Tanpa header `Authorization` |
| 403 | Sudah login, tapi peran atau kepemilikan tidak cocok | Mahasiswa memanggil `POST /mitra` |
| 404 | Data atau endpoint tidak ada | `GET /mitra/999` |
| 409 | Melanggar aturan bisnis | Kuota penuh, status sudah berubah, logbook minggu sama |
| 413 | Body terlalu besar | Lebih dari 100 KB |
| 500 | Bug server. Pesan umum, detail hanya di log server | |

Untuk field di dalam daftar, kuncinya memakai posisi, misalnya `errors["pilihan.1.mitraId"]`. Frontend memakai kunci ini untuk menaruh pesan tepat di baris formulir yang salah.

## Peran dan hak akses

| Endpoint | Mahasiswa | Koordinator | Dosen |
|---|---|---|---|
| `POST /auth/login` | ✓ | ✓ | ✓ |
| `GET /mitra`, `/mitra/options`, `/mitra/:id` | ✓ | ✓ | ✓ |
| `POST/PUT/DELETE /mitra` | — | ✓ | — |
| `GET /dosen/options` | — | ✓ | — |
| `GET /dashboard/ringkasan` | — | ✓ | — |
| `GET /pendaftaran`, `/pendaftaran/:id` | hanya miliknya | semua | hanya bimbingannya |
| `POST/PUT/DELETE /pendaftaran` | ✓ (pemilik) | — | — |
| Aksi koordinator (`verifikasi`, `tolak`, `terima`, `tolak-mitra`, `mulai`, `batalkan-penempatan`) | — | ✓ | — |
| `POST /pendaftaran/:id/logbook` | ✓ (pemilik) | — | — |
| `PATCH /logbook/:id`, `POST /pendaftaran/:id/selesai` | — | — | ✓ (pembimbing) |

Menyembunyikan tombol di frontend hanya untuk kenyamanan. Backend tetap memeriksa peran (403) dan status (409) di setiap permintaan.

---

## Umum

### `GET /health`
Publik. Mengecek server hidup.
Jawaban `200`: `{ "status": "ok" }`

### `POST /auth/login`
Publik.

| Body | Aturan |
|---|---|
| `email` | wajib, teks |
| `password` | wajib, teks |

Jawaban `200`:
```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": 1, "nama": "Rina Wulandari", "email": "koordinator@sikap.test", "role": "KOORDINATOR", "nrpNip": "198001012005012001" }
}
```
Error: `400` field kosong, `401` "Email atau password salah" (pesan sama untuk email tidak terdaftar dan password salah, supaya orang tidak bisa menebak email mana yang ada).

### `GET /dosen/options`
Koordinator. Isi pilihan dosen pembimbing di aksi "Mulai KP".
Jawaban `200`: `[{ "id": 2, "nama": "Agus Prasetyo", "nrpNip": "197805102006041002" }]`

---

## Mitra

Bentuk satu mitra: `{ id, nama, bidang, kota, kuota, sisaKuota }`.
`kuota` = jumlah kursi total, `sisaKuota` = kursi yang masih kosong. Jumlah terisi = `kuota - sisaKuota`.

### `GET /mitra?q=&bidang=`
Semua peran. `q` mencari di nama, bidang, dan kota. `bidang` mencocokkan bidang persis.
Jawaban `200`: daftar mitra (tanpa pagination, jumlahnya kecil).

### `GET /mitra/options?tersedia=true`
Semua peran. Versi ringkas untuk dropdown: `[{ id, nama, bidang, kota, sisaKuota }]` (tanpa `kuota`).
Dengan `tersedia=true`, hanya mitra yang `sisaKuota > 0`.

### `GET /mitra/:id`
Semua peran. Error `404` bila tidak ada.

### `POST /mitra`
Koordinator. Jawaban `201` berisi mitra baru dengan `sisaKuota = kuota`.

| Body | Aturan |
|---|---|
| `nama` | wajib, maksimal 120 karakter |
| `bidang` | wajib, maksimal 80 karakter |
| `kota` | wajib, maksimal 80 karakter |
| `kuota` | wajib, bilangan bulat 0 sampai 1000 |

### `PUT /mitra/:id`
Koordinator. Body sama dengan `POST`. `sisaKuota` dihitung ulang dari kuota baru.
Error `409` bila kuota baru lebih kecil dari jumlah mahasiswa yang sudah diterima (`errors.kuota = "Minimal N"`).

### `DELETE /mitra/:id`
Koordinator. Jawaban `204` tanpa isi.
Error `409` "Mitra sudah dipakai pendaftaran, tidak bisa dihapus" bila mitra pernah dipilih atau menerima mahasiswa.

---

## Dashboard

### `GET /dashboard/ringkasan?mitraId=&bidang=`
Koordinator. Semua angka dihitung database atas seluruh data, dalam satu transaksi `RepeatableRead` (semua angka diambil dari "foto" data yang sama).

```json
{
  "waktu": "2026-12-15T04:39:09.000Z",
  "total": 25,
  "perStatus": { "DIAJUKAN": 6, "DIVERIFIKASI": 6, "DITERIMA": 4, "BERJALAN": 3, "SELESAI": 2, "DITOLAK": 2, "DIBATALKAN": 2 },
  "kuotaMitra": [{ "id": 1, "nama": "PT Nusantara Digital", "bidang": "Pengembangan Web", "kuota": 5, "sisaKuota": 3 }],
  "logbookTertinggal": [
    { "pendaftaranId": 8, "mahasiswa": { "id": 12, "nama": "Indah Permata", "nrpNip": "5027259008" },
      "mitra": { "id": 1, "nama": "PT Nusantara Digital" }, "terakhir": "2026-12-04T...", "hari": 11 }
  ],
  "aktivitasTerbaru": [{ "id": 90, "aksi": "TERIMA", "statusDari": "DIVERIFIKASI", "statusKe": "DITERIMA", "keterangan": "...", "createdAt": "...", "user": { "id": 1, "nama": "Rina Wulandari", "role": "KOORDINATOR" }, "mahasiswa": { "id": 5, "nama": "Budi Santoso", "nrpNip": "5027259001" } }]
}
```

- `logbookTertinggal`: pendaftaran `BERJALAN` yang logbook terakhirnya (atau tanggal mulai, bila belum ada logbook) lebih dari 7 hari lalu. Urut dari yang paling lama.
- `aktivitasTerbaru`: 10 aktivitas terakhir.
- Filter `mitraId`/`bidang` memakai fungsi yang sama dengan `GET /pendaftaran` (`backend/src/lib/filters.js`), jadi angka dashboard selalu sama dengan jumlah baris tabel pendaftaran yang difilter sama (skenario 6).

---

## Pendaftaran

### Status dan siapa yang mengubahnya

```mermaid
stateDiagram-v2
    [*] --> DIAJUKAN: mahasiswa mendaftar
    DIAJUKAN --> DIAJUKAN: mahasiswa ubah pilihan
    DIAJUKAN --> DIBATALKAN: mahasiswa batalkan
    DIAJUKAN --> DIVERIFIKASI: koordinator verifikasi
    DIAJUKAN --> DITOLAK: koordinator tolak berkas
    DIVERIFIKASI --> DIVERIFIKASI: koordinator tolak satu mitra
    DIVERIFIKASI --> DITERIMA: koordinator terima di satu mitra
    DIVERIFIKASI --> DITOLAK: semua mitra menolak
    DITERIMA --> BERJALAN: koordinator mulai KP
    DITERIMA --> DIBATALKAN: koordinator batalkan penempatan
    BERJALAN --> BERJALAN: logbook dan pemeriksaan
    BERJALAN --> SELESAI: dosen beri nilai
    SELESAI --> [*]
    DITOLAK --> [*]
    DIBATALKAN --> [*]
```

Tabel lengkapnya ada di `backend/src/lib/transisi.js`. Aturan penolakan:
- Status final (`SELESAI`, `DITOLAK`, `DIBATALKAN`) atau perpindahan yang tidak ada di tabel → `409`.
- Perpindahan ada, tapi peran salah → `403`.
- Status berubah di tengah jalan (dua orang menekan tombol bersamaan) → `409` "Status pendaftaran sudah berubah ... Muat ulang halaman."

### `GET /pendaftaran`
Semua peran, otomatis difilter per peran.

| Query | Isi | Bawaan |
|---|---|---|
| `q` | cari nama atau NRP mahasiswa | |
| `status` | salah satu status di atas | |
| `mitraId` | pendaftaran yang memilih atau diterima di mitra ini | |
| `sort` | `createdAt`, `nama`, `nrp`, `status` | `createdAt` |
| `order` | `asc`, `desc` | `desc` |
| `page` | mulai dari 1 | 1 |
| `limit` | maksimal 50 | 10 |

Jawaban `200`:
```json
{
  "data": [{ "id": 17, "status": "DIVERIFIKASI", "createdAt": "...", "mahasiswa": { "id": 5, "nama": "Budi Santoso", "nrpNip": "5027259001" }, "mitraDiterima": null, "jumlahPilihan": 2 }],
  "total": 25, "page": 1, "totalPages": 3
}
```

### `GET /pendaftaran/:id`
Detail lengkap: `id, status, createdAt, mahasiswa, mitraDiterima, dosen, tglMulai, nilaiAkhir`, `pilihan[]` (urut prioritas, berisi `mitra` lengkap dengan `sisaKuota`), `logbook[]` (urut minggu), dan `log[]` (riwayat aktivitas, terbaru dulu).
Error `403` bila bukan miliknya / bukan bimbingannya, `404` bila tidak ada.

### `POST /pendaftaran`
Mahasiswa. Jawaban `201` berisi detail.

```json
{ "pilihan": [ { "mitraId": 1, "posisi": "Frontend" }, { "mitraId": 4 } ] }
```

| Aturan | Error |
|---|---|
| 1 sampai 3 pilihan | `400` `errors.pilihan` |
| Mitra tidak boleh dobel, mitra harus ada | `400` `errors["pilihan.N.mitraId"]` |
| `prioritas` opsional (bawaan = urutan baris), 1 sampai 3, tidak boleh dobel | `400` |
| `posisi` opsional, maksimal 100 karakter | `400` |
| Masih punya pendaftaran aktif (belum final) | `409` "Kamu masih punya pendaftaran yang belum selesai (#id, STATUS)" |

### `PUT /pendaftaran/:id`
Mahasiswa pemilik, hanya saat `DIAJUKAN`. Body sama dengan `POST`, pilihan lama diganti seluruhnya. Log: `UBAH`.

### `DELETE /pendaftaran/:id`
Mahasiswa pemilik, hanya saat `DIAJUKAN`. Body opsional `{ "keterangan": "..." }`. Data tidak dihapus, status menjadi `DIBATALKAN`. Log: `BATALKAN`.

### Aksi koordinator

| Endpoint | Body | Status | Log |
|---|---|---|---|
| `POST /pendaftaran/:id/verifikasi` | | `DIAJUKAN` → `DIVERIFIKASI` | `VERIFIKASI` |
| `POST /pendaftaran/:id/tolak` | `{ keterangan? }` maks 500 | `DIAJUKAN` → `DITOLAK` | `TOLAK_BERKAS` |
| `POST /pendaftaran/:id/terima` | `{ mitraId }` | `DIVERIFIKASI` → `DITERIMA` | `TERIMA` |
| `POST /pendaftaran/:id/tolak-mitra` | `{ mitraId, keterangan? }` | tetap `DIVERIFIKASI`, atau `DITOLAK` bila semua pilihan ditolak | `TOLAK_MITRA` / `TOLAK_SEMUA` |
| `POST /pendaftaran/:id/mulai` | `{ dosenId, tglMulai: "YYYY-MM-DD" }` | `DITERIMA` → `BERJALAN` | `MULAI` |
| `POST /pendaftaran/:id/batalkan-penempatan` | `{ keterangan? }` | `DITERIMA` → `DIBATALKAN`, `sisaKuota` +1 | `BATALKAN_PENEMPATAN` |

**Terima** berjalan dalam satu transaksi. Bila satu langkah gagal, semuanya dibatalkan:
1. Status `DIVERIFIKASI` → `DITERIMA`, isi `mitraDiterimaId`.
2. Kurangi `sisaKuota` mitra itu, **hanya bila masih di atas 0**. Gagal → `409` "Kuota penuh".
3. Pilihan yang diterima menjadi `DITERIMA`, pilihan lain yang masih menunggu menjadi `GUGUR`.
4. Catat `LogAktivitas`.

Error khusus: `400` bila `mitraId` bukan pilihan pendaftaran ini; `409` "Pilihan mitra ini sudah diproses" bila pilihan sudah tidak menunggu; `400` `errors.dosenId` bila dosen tidak ditemukan.

---

## Logbook dan nilai

Bentuk satu logbook: `{ id, mingguKe, kegiatan, status, catatanDosen, createdAt }`, status `MENUNGGU`, `DISETUJUI`, atau `REVISI`.

### `POST /pendaftaran/:id/logbook`
Mahasiswa pemilik, saat `BERJALAN`.

| Body | Aturan |
|---|---|
| `mingguKe` | bilangan bulat 1 sampai 52 |
| `kegiatan` | wajib, maksimal 2000 karakter |

- Minggu baru → `201`.
- Minggu yang sama sudah ada → `409` "Logbook minggu ke-N sudah dikirim".
- Kecuali logbook minggu itu berstatus `REVISI`: isinya diganti, status kembali `MENUNGGU`, jawaban `200`.

### `PATCH /logbook/:id`
Dosen pembimbing mahasiswa itu. Hanya logbook yang `MENUNGGU`.

```json
{ "status": "REVISI", "catatanDosen": "Tambahkan hasil yang dicapai" }
```
`catatanDosen` wajib bila `REVISI`, maksimal 1000 karakter. Logbook yang sudah diperiksa → `409`.

### `POST /pendaftaran/:id/selesai`
Dosen pembimbing, saat `BERJALAN`. Body `{ "nilai": 85 }`, bilangan 0 sampai 100.
Butuh minimal **8 logbook `DISETUJUI`**. Kurang → `409` "Minimal 8 logbook disetujui (baru N)". Berhasil → status `SELESAI`, log `SELESAI`.

---

## Mencoba di Thunder Client / Postman

1. `POST http://localhost:3000/auth/login` dengan body `{ "email": "koordinator@sikap.test", "password": "password" }`.
2. Salin `token` dari jawaban.
3. Di request lain, tab **Auth**, pilih **Bearer**, tempel token.

Jalan pintas tanpa login: `cd backend && npm run token -- koordinator@sikap.test`.
