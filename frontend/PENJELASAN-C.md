# Penjelasan Bagian C — Frontend Alur Pendaftaran

Catatan belajar untuk Anargya: apa isi tiap file, bagaimana data mengalir, dan jawaban untuk pertanyaan yang mungkin ditanya dosen.
Nomor baris berlaku per 2026-12-15; kalau file berubah, cari nama fungsinya.

## 1. Fungsi tiap file

| File | Fungsinya |
|---|---|
| `src/pages/pendaftaran/PendaftaranListPage.tsx` | Halaman `/pendaftaran`. Membaca cari/filter/sort/halaman dari URL, mengambil `GET /pendaftaran`, menampilkan tabel. Klik baris → halaman detail. |
| `src/pages/pendaftaran/listQuery.ts` | Fungsi kecil tanpa tampilan: ubah URL ↔ objek query (`parseListQuery`, `toSearchParams`), ganti filter (`gantiFilter`, selalu kembali ke halaman 1), ganti sort (`gantiSort`, klik kolom yang sama = balik arah). |
| `src/pages/pendaftaran/PendaftaranFormPage.tsx` | Halaman `/pendaftaran/baru` dan `/pendaftaran/:id/ubah`. Mahasiswa memilih 1–3 mitra, bisa menaikkan urutan, lalu kirim `POST` (baru) atau `PUT` (ubah). |
| `src/pages/pendaftaran/formPilihan.ts` | Logika formulir tanpa tampilan: cek isian (`cekBaris`), susun body API (`keBody`, prioritas = urutan baris), tukar urutan (`naikkan`). Kunci error sama dengan backend (`pilihan.0.mitraId`). |
| `src/pages/pendaftaran/PendaftaranDetailPage.tsx` | Halaman `/pendaftaran/:id`. Ringkasan, pilihan mitra, tombol aksi sesuai peran & status, form Mulai KP, riwayat aktivitas, dan panel logbook milik D. |
| `src/pages/pendaftaran/aksi.ts` | (dibuat sebelumnya) `getAksi()` memutuskan tombol mana yang tampil. Hanya tampilan; backend tetap penentu akhir. |
| `src/lib/tanggal.ts` | Format tanggal Indonesia di zona WIB (`1 Okt 2026`, `1 Okt 2026, 10.00`) dan tanggal hari ini untuk default form Mulai. |
| `src/components/ErrorAlert.tsx` | (diubah sedikit) Tambah prop opsional `saran` untuk mengganti kalimat petunjuk bawaan. |
| `src/mock/*` | (diubah sedikit) Nama aksi log disamakan dengan backend asli: `TOLAK_BERKAS`, `TOLAK_SEMUA`, `BATALKAN`. |
| `*.test.ts(x)` | Tes otomatis. `halamanPendaftaran.test.tsx` menguji tiga halaman lewat router asli + backend tiruan. |
| `docs/bukti-c/*.png` | Screenshot bukti skenario 1 dan uji backend asli. |

## 2. Alur data: koordinator menekan "Terima di PT Nusantara Digital"

```
Klik tombol "Terima di PT Nusantara Digital"           (PendaftaranDetailPage.tsx ±baris 365)
  → ConfirmButton menampilkan "Ya / Batal"             (components/ConfirmButton.tsx)
  → Ya → jalankan(pesan, () => api('/pendaftaran/18/terima', { method:'POST', body:{ mitraId:1 } }))
                                                        (PendaftaranDetailPage.tsx baris 38)
  → api() menambah header Authorization: Bearer <token> (lib/api.ts)
  → Backend: routes/pendaftaran.routes.js → hanya KOORDINATOR
  → services/aksi.service.js terima():
       cek status boleh berubah (assertTransition) → 409 kalau tidak
       prisma.$transaction:
         1. status DIVERIFIKASI → DITERIMA (UPDATE bersyarat; kalau sudah berubah → 409)
         2. sisaKuota - 1 hanya kalau > 0 (kalau 0 → 409 "Kuota penuh", semua dibatalkan)
         3. pilihan ini → DITERIMA, 4. pilihan lain → GUGUR, 6. tulis LogAktivitas
  → Respons: detail terbaru
  → jalankan() menampilkan pesan hijau lalu reload() → useFetch mengambil ulang GET /pendaftaran/18
  → Layar: badge "Diterima", pilihan lain "Gugur", sisa kuota turun, baris baru di Riwayat aktivitas
```

Kalau gagal (misalnya 409 karena koordinator lain sudah menekan lebih dulu), `jalankan()` menampilkan `ErrorAlert` dan **tetap memuat ulang**, jadi layar selalu sama dengan isi database.

## 3. Pertanyaan yang mungkin ditanya dosen

| Pertanyaan | Jawaban singkat |
|---|---|
| Kenapa filter dan halaman disimpan di URL? | Supaya bisa di-refresh, di-bookmark, dan dibagikan tanpa kehilangan posisi. Tombol Back browser juga jalan. |
| Kenapa ganti filter kembali ke halaman 1? | Hasil filter bisa lebih sedikit; kalau tetap di halaman 3, tabel bisa kosong padahal datanya ada. |
| Kenapa cari dikirim saat Enter, bukan tiap huruf? | Hemat request ke server. Satu kata = satu request. |
| Tombol disembunyikan di frontend, berarti aman? | Tidak. Itu hanya kenyamanan. Backend tetap mengecek peran (403) dan status (409). Contoh nyata: Budi mendaftar dua kali → backend menolak 409. |
| Bagaimana kalau dua koordinator menekan Terima bersamaan? | Backend memakai UPDATE bersyarat dalam transaksi; klik kedua dapat 409. Frontend menampilkan pesannya lalu memuat ulang. |
| Kenapa ada validasi di browser kalau backend juga memvalidasi? | Supaya mahasiswa langsung tahu salahnya tanpa menunggu server. Pesan dan nama field dibuat sama dengan backend, jadi tampilnya di tempat yang sama. |
| Bagaimana prioritas pilihan ditentukan? | Dari urutan baris. `keBody()` memberi prioritas 1, 2, 3 sesuai urutan; tombol "Naikkan" menukar urutan. |
| Kenapa mitra yang kuotanya penuh masih bisa dipilih mahasiswa? | Kuota bisa kembali (penempatan dibatalkan). Mahasiswa diberi peringatan, tapi koordinator tidak bisa menekan Terima selama kuota 0 (tombol nonaktif + alasan). |
| Kenapa tanggal pakai zona Asia/Jakarta? | Server menyimpan UTC. Tanpa zona, pendaftaran jam 06.00 WIB bisa tampil sebagai tanggal kemarin. |
| Apa itu mock? | Backend tiruan di `src/mock/` dengan bentuk data yang sama. Dipakai saat backend belum siap dan saat tes otomatis. Dimatikan dengan `VITE_USE_MOCK=false`. |
| Komponen apa yang dipakai ulang? | `DataTable`, `Pagination`, `StatusBadge`, `ConfirmButton`, `ErrorAlert`. Tidak ada library tambahan. |

## 4. Kalau mau mengubah X, buka Y

| Mau mengubah | Buka |
|---|---|
| Batas maksimal pilihan mitra (3) | `src/pages/pendaftaran/formPilihan.ts` baris 8 (`MAKS_PILIHAN`). Backend juga punya batas sendiri. |
| Pesan validasi formulir | `formPilihan.ts` fungsi `cekBaris` (baris 33) |
| Kolom tabel daftar pendaftaran | `PendaftaranListPage.tsx` baris 39 (`const kolom`) |
| Teks saat tabel kosong | `PendaftaranListPage.tsx` baris 199 (`teksKosong`) |
| Siapa boleh memfilter per mitra | `PendaftaranListPage.tsx` baris 32 (`bisaFilterMitra`) |
| Tombol apa muncul di status apa | `src/pages/pendaftaran/aksi.ts` baris 16 (`getAksi`) |
| Kalimat konfirmasi tombol aksi | `PendaftaranDetailPage.tsx` fungsi `PanelAksi` (baris 130) dan baris ±365 (Terima/Tolak mitra) |
| Form Mulai KP (dosen, tanggal) | `PendaftaranDetailPage.tsx` fungsi `FormMulai` (baris 227) |
| Kapan panel logbook tampil | `PendaftaranDetailPage.tsx` baris 59 (`tampilLogbook`) |
| Teks di riwayat aktivitas | `components/warnaStatus.ts` baris 24 (`LABEL_AKSI`, dipakai juga oleh dashboard) |
| Format tanggal | `src/lib/tanggal.ts` |
| Kalimat petunjuk di kotak error | `src/components/ErrorAlert.tsx` baris 5 (`petunjuk`) |

## 5. Cara mencoba sendiri

```bash
# Dengan data tiruan (tanpa backend)
cd frontend && npm install && npm run dev          # .env: VITE_USE_MOCK=true

# Dengan backend asli
cd backend && docker compose up -d                 # PostgreSQL di port 5432
cp .env.example .env                               # isi JWT_SECRET sendiri
npm install && npx prisma generate && npx prisma migrate deploy && npx prisma db seed
npm run dev                                        # http://localhost:3000
cd ../frontend                                     # .env: VITE_USE_MOCK=false, VITE_API_URL=http://localhost:3000
npm run dev
```

Akun contoh: `koordinator@sikap.test`, `budi@sikap.test`, `agus@sikap.test` (password `password`, hanya data seed).

Tes otomatis: `cd frontend && npm test` (atau `npx vitest run`), lalu `npx tsc -b`, `npm run lint`, `npm run build`.
