# Progress & Checklist FP Pemrograman Web — SIKAP

> Sumber: brief resmi (*Penugasan Proyek Akhir Pemrograman Web*) + brief kasus SIKAP.
> Tugas diberikan **akhir minggu 14** · Demo di **localhost** pada **minggu 16** · Kelompok 4 orang.
> Centang `[x]` setiap item yang selesai. Kode di kurung siku = penanggung jawab usulan (A/B/C/D, lihat brief kasus §12).

## Peta nilai (100 poin)

| Kriteria | Poin | Jenis | Dibuktikan lewat |
|---|---|---|---|
| Analisis masalah & kebutuhan pengguna | 25 | Kelompok | README: masalah, pengguna, hasil wawancara, tujuan |
| Pemodelan & rancangan solusi | 30 | Kelompok | Alur status, ERD, skema, aturan bisnis, desain API |
| Implementasi & pengujian | 20 | Kelompok | Aplikasi jalan + bukti 3 jenis skenario uji |
| Pemahaman kode | 25 | **Individu** | Tanya jawab saat demo — tiap anggota harus paham transaksi utama |

## Jadwal ringkas

| Waktu | Target |
|---|---|
| Akhir minggu 14 | Fase 0–1: kelompok, repo, wawancara, rancangan final |
| Awal minggu 15 | Fase 2–3 dasar: skema, migrasi, seed, API dasar. Frontend mulai pakai data asli |
| Akhir minggu 15 | Fase 3–5: transaksi & aturan bisnis selesai, semua halaman tersambung, dashboard |
| Awal minggu 16 | Fase 6–8: uji semua skenario, rekam bukti, README, latihan demo |
| Minggu 16 | **Demo** |

---

## Fase 0 — Persiapan tim
- [ ] Konfirmasi anggota kelompok (4 orang) dan bagi peran A/B/C/D
- [ ] Buat 2 repo GitHub: `sikap-backend` dan `sikap-frontend`, tambahkan semua anggota sebagai kolaborator
- [ ] Sepakati aturan kerja: branch per fitur, pull request, siapa yang me-review
- [ ] Siapkan database: PostgreSQL di Neon, bagikan cara isi `DATABASE_URL` (jangan commit `.env`)
- [ ] Tiap anggota bisa clone, install, dan menjalankan kedua repo di laptopnya sendiri

## Fase 1 — Analisis masalah *(25 poin)*
- [ ] Wawancara singkat **2–3 kakak tingkat** yang pernah KP
- [ ] (Bila bisa) wawancara **koordinator KP**
- [ ] Catat kutipan yang mendukung/membantah 3 masalah: diterima ganda, rekap manual, monitoring buta
- [ ] Revisi rumusan masalah bila hasil wawancara berbeda
- [ ] Tulis bagian analisis README: pengguna & peran, masalah + kutipan, tujuan / bukan tujuan / anti-tujuan

## Fase 2 — Database *(ketentuan 2)* [A]
- [x] Draf desain skema, ERD, migrasi, dan rencana seed (dokumen `database-sikap.pdf`)
- [ ] Review draf bersama tim, sepakati nama kolom & enum
- [ ] `npx prisma init`, tulis `prisma/schema.prisma` (6 tabel + 4 enum)
- [ ] Migrasi `init`
- [ ] Migrasi `guard_aturan` (CHECK kuota ≥ 0, prioritas 1–3, satu pendaftaran aktif, satu pilihan diterima)
- [ ] `prisma/seed.js`: 1 koordinator, 3 dosen, 10 mahasiswa, 6 mitra (termasuk kuota 1 dan kuota 0), 25 pendaftaran di semua status
- [ ] Seed mengisi `PilihanMitra`, `Logbook`, dan `LogAktivitas` yang konsisten dengan status
- [ ] `npx prisma db seed` bisa dijalankan berulang tanpa error
- [ ] Query cek konsistensi `sisaKuota` mengembalikan hasil kosong
- [ ] Ekspor gambar ERD ke README backend

## Fase 3 — Backend Express *(ketentuan 3 & 4)*
**Fondasi** [A/B]
- [ ] Setup Express, CORS, `express.json()`, struktur folder (routes / controllers / services)
- [ ] Middleware error dengan format seragam `{ message, errors: { field: pesan } }` → 400 / 403 / 404 / 409
- [ ] `POST /auth/login` → JWT berisi role; middleware `auth` dan `requireRole(...)`

**CRUD Mitra & dropdown** [A]
- [ ] `GET/POST/PUT/DELETE /mitra` dengan validasi input
- [ ] Hapus mitra yang sudah dipakai pendaftaran → 409
- [ ] `GET /mitra/options` untuk dropdown

**Pendaftaran** [B]
- [ ] `GET /pendaftaran` dengan **pencarian** (nama/NRP), **filter** (status, mitra), **sort**, **pagination** → `{ data, total, page, totalPages }`
- [ ] `GET /pendaftaran/:id` beserta pilihan, logbook, riwayat log
- [ ] `POST`, `PUT`, `DELETE /pendaftaran/:id` oleh mahasiswa (hanya saat DIAJUKAN)
- [ ] `POST /:id/verifikasi`, `/:id/tolak`
- [ ] `POST /:id/terima {mitraId}`, `/:id/tolak-mitra` (semua pilihan ditolak → pendaftaran DITOLAK)
- [ ] `POST /:id/mulai` (tetapkan dosen + tanggal), `/:id/batalkan-penempatan`
- [ ] `POST /:id/logbook`, `PATCH /logbook/:id`
- [ ] `POST /:id/selesai {nilai}`

**Aturan bisnis** [B]
- [ ] **R1** — satu fungsi `assertTransition(dari, ke, role)` dipakai semua aksi; pelanggaran → 409
- [ ] **R2** — cek batas dari data tersimpan: sisa kuota > 0, maks. 3 pilihan, satu pendaftaran belum final, ≥ 8 logbook DISETUJUI untuk SELESAI
- [ ] **R3** — cegah ganda/bertentangan: terima ulang ditolak, pilihan lain GUGUR, logbook minggu sama ditolak, `updateMany` bersyarat + cek `count === 1`
- [ ] **Transaksi "Terima di Mitra X"** dalam `prisma.$transaction` (6 langkah termasuk tulis LogAktivitas)
- [ ] **Transaksi "Batalkan penempatan"**: DIBATALKAN, `sisaKuota` +1, log
- [ ] Setiap perubahan status menulis `LogAktivitas`
- [ ] Uji gagal di tengah transaksi → tidak ada perubahan yang tersisa (rollback)

**Dashboard API** [A]
- [ ] `GET /dashboard/ringkasan?mitraId=&bidang=` — semua angka dihitung di database (`groupBy`/`count`/`aggregate`), bukan dari data per halaman

## Fase 4 — Frontend React *(ketentuan 5)*
**Fondasi** [D]
- [x] Vite + React + React Router + Tailwind *(dikerjakan C)*
- [x] Helper `api()` berbasis Fetch: kirim JWT, ubah error API jadi objek yang mudah ditampilkan *(C)*
- [ ] Simpan sesi login, route yang dilindungi per peran, tombol logout *(sebagian: sesi, `RequireRole`, dan logout sudah dibuat C; tinggal halaman login D)*
- [x] Komponen reusable: `StatusBadge`, `DataTable`, `Pagination`, `ConfirmButton`, `ErrorAlert` *(C)*

**Halaman**
- [ ] `/login` [D]
- [x] `/pendaftaran` — tabel dengan kotak cari, filter status/mitra, sort kolom, pagination (state disinkronkan ke query URL) [C]
- [x] `/pendaftaran/:id` — detail, tombol aksi sesuai status & peran, timeline log, logbook [C]
- [x] `/pendaftaran/baru` — formulir mahasiswa, dropdown mitra dari `/mitra/options` [C] *(juga `/pendaftaran/:id/ubah`)*
- [ ] `/mitra`, `/mitra/:id/edit` — CRUD mitra [D]
- [ ] Form logbook (mahasiswa) dan setujui/revisi + beri nilai (dosen) [D]

**Wajib di setiap halaman**
- [ ] Status memuat (skeleton/spinner)
- [ ] Kondisi kosong (mis. "Belum ada pendaftaran")
- [ ] Pesan error & validasi dari API (di samping field atau banner)
- [ ] Memakai komponen + props, `useState`, `useEffect`, Fetch API

## Fase 5 — Dashboard monitoring *(ketentuan 6)* [D]
- [ ] Kartu jumlah pendaftaran per status
- [ ] Grafik batang kuota terisi vs sisa per mitra
- [ ] Daftar mahasiswa logbook tertinggal (BERJALAN, tidak kirim logbook > 7 hari)
- [ ] 10 aktivitas terakhir
- [ ] Filter mitra / bidang
- [ ] Auto-refresh tiap 10 detik (`setInterval` di `useEffect`, dibersihkan saat unmount) + label "diperbarui hh:mm:ss"

## Fase 6 — Pengujian & bukti [B untuk API, C/D untuk UI]
Rekam bukti (screenshot / GIF / log request) untuk setiap skenario:
- [ ] **1. Positif** — Budi pilih A & B, diverifikasi, diterima di A lewat **antarmuka** → DITERIMA, sisa kuota A −1, pilihan B GUGUR, log tercatat, data tersimpan setelah refresh
- [ ] **2. Negatif (kuota)** — terima Citra di mitra kuota 0 → 409 "Kuota penuh", tidak ada data berubah
- [ ] **3. Negatif (ganda)** — kirim ulang "terima" Budi / terima Budi di B → 409, kuota A & B tetap
- [ ] **4. Negatif (status)** — dosen beri nilai saat logbook baru 5 → 409 "Minimal 8 logbook disetujui"
- [ ] **5. Pembatalan** — batalkan penempatan Budi → DIBATALKAN, sisa kuota A +1
- [ ] **6. Dashboard sesuai data** — filter per mitra, cocokkan angka dashboard dengan total hasil filter di **semua halaman** daftar → sama persis
- [ ] (Bonus) dua klik "terima" bersamaan → hanya satu berhasil

## Fase 7 — README & pengumpulan [D, semua menyumbang]
- [ ] Analisis singkat (dari Fase 1)
- [ ] Alur status + tabel aksi per status
- [ ] ERD
- [ ] Cara menjalankan: prasyarat, `.env.example` (Neon), migrate deploy, seed, run backend & frontend, akun demo
- [ ] Kontribusi setiap anggota (selaras dengan riwayat commit)
- [ ] Tangkapan layar semua halaman utama
- [ ] Bukti 6 skenario uji
- [ ] `.env` tidak ter-commit; `.env.example` ada di kedua repo
- [ ] Clone bersih → ikuti README → aplikasi jalan (uji oleh anggota yang belum pernah setup)
- [ ] Kumpulkan tautan repo **frontend** dan **backend**

## Fase 8 — Persiapan demo & pemahaman kode *(25 poin individu)*
- [ ] Skrip demo: login per peran → daftar → verifikasi → terima → mulai → logbook → selesai → dashboard
- [ ] Reset data dengan seed sebelum demo
- [ ] **Setiap anggota** bisa menjelaskan transaksi "Terima di Mitra X" langkah demi langkah dan kenapa dua klik bersamaan hanya berhasil sekali
- [ ] Setiap anggota bisa menjelaskan bagian yang ia kerjakan + alur request dari tombol di React sampai query Prisma
- [ ] Latihan tanya jawab: kenapa tabel penghubung, kenapa polling, kenapa 409, bagaimana pagination dihitung
- [ ] Gladi demo di localhost minimal satu kali

---

## Audit akhir — ketentuan minimum brief resmi
- [ ] **1. Proses bisnis** — pengguna, masalah, hasil; ≥ 4 status + 1 percabangan; aksi per status
- [ ] **2. Database** — PostgreSQL + Prisma, ≥ 4 tabel, induk–detail, many-to-many lewat tabel penghubung, ERD, migrasi, seed
- [ ] **3. Aturan bisnis & transaksi** — batasi status, cek batas dari data tersimpan, cegah ganda; transaksi multi-record + log, rollback saat gagal
- [ ] **4. API Express** — CRUD, daftar utama dengan cari + filter + sort + pagination, dropdown dari backend
- [ ] **5. Frontend React** — Router + Tailwind; daftar, detail (param URL), formulir, dashboard; loading, kosong, error/validasi
- [ ] **6. Dashboard** — ringkasan per status/kategori, auto-refresh
- [ ] **Pengumpulan** — link repo, README lengkap, bukti skenario (alur berhasil, positif & negatif, dashboard sesuai data)
