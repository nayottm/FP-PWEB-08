# SIKAP Frontend

Aplikasi web SIKAP untuk mahasiswa, koordinator KP, dan dosen pembimbing.
Bagian C (Anargya) membuat alur pendaftaran; bagian D (Khalifa) membuat login, dashboard, mitra, dan logbook.

| Hal | Isi |
|---|---|
| Teknologi | Vite 8, React 19, React Router 8, Tailwind CSS 4, TypeScript, Vitest, oxlint |
| Alamat | `http://localhost:5173` |
| Cara pakai per peran | [`../docs/PANDUAN-PENGGUNA.md`](../docs/PANDUAN-PENGGUNA.md) |
| Endpoint yang dipanggil | [`../docs/KONTRAK-API.md`](../docs/KONTRAK-API.md) |
| Arsitektur | [`../docs/ARSITEKTUR.md`](../docs/ARSITEKTUR.md#frontend) |

## Menjalankan

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Ada dua mode, diatur di `.env`:

| `VITE_USE_MOCK` | Data dari | Kapan dipakai |
|---|---|---|
| `true` | `src/mock/` (tanpa server). Di halaman login muncul pemilih **Akun contoh** untuk berganti peran cepat | Mengerjakan tampilan tanpa backend |
| `false` | Backend di `VITE_API_URL` (bawaan `http://localhost:3000`) | Demo dan uji sungguhan. Jalankan backend dulu, lihat [`../backend/README.md`](../backend/README.md) |

Setelah mengubah `.env`, hentikan lalu jalankan lagi `npm run dev`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan dengan muat ulang otomatis |
| `npm test` | Semua tes Vitest (178 tes) |
| `npm run lint` | Pemeriksaan kode oxlint |
| `npm run build` | Cek tipe TypeScript lalu build ke `dist/` |
| `npm run preview` | Mencoba hasil build |

## Struktur folder

```
src/
  main.tsx              memasang AuthProvider + RouterProvider
  routes.tsx            SEMUA halaman + peran yang boleh membuka
  paths.ts              semua alamat halaman
  index.css             warna (biru ITS, kuning ITS), huruf Work Sans
  auth/                 AuthContext (useAuth), RequireRole
  lib/
    api.ts              satu pintu ke backend: token, mock, error
    api-error.ts        ApiError { status, message, errors }
    useFetch.ts         ambil data + batalkan fetch lama
    auth-storage.ts     simpan sesi di localStorage (key sikap.auth)
    navigasi.ts, tanggal.ts
  components/
    AppLayout.tsx       kerangka halaman: sidebar + header pengguna
    shell/              Sidebar, menu per peran, avatar pengguna, ikon
    brand/ItsBrand.tsx  logo ITS resmi (src/assets/logo-its.png) + motif batik Key Graphic ITS
    DataTable, Pagination, StatusBadge, ConfirmButton, ErrorAlert, tombol.ts, warnaStatus.ts
  pages/
    LoginPage.tsx                     D
    pendaftaran/                      C: daftar, formulir, detail + aksi
    dashboard/DashboardPage.tsx       D
    mitra/                            D: daftar dan formulir
    logbook/LogbookPanel.tsx          D: dipasang di halaman detail
  mock/                 backend tiruan + data contoh (users, mitra, pendaftaran)
  types/api.ts          bentuk data dari backend
```

## Halaman

| Alamat | Peran | Isi |
|---|---|---|
| `/login` | publik | Form masuk |
| `/pendaftaran` | semua | Tabel dengan cari, filter status/mitra, sort, pagination (tersimpan di URL) |
| `/pendaftaran/baru`, `/pendaftaran/:id/ubah` | mahasiswa | Formulir 1 sampai 3 pilihan mitra |
| `/pendaftaran/:id` | semua | Detail, tombol aksi sesuai peran dan status, logbook, riwayat |
| `/dashboard` | koordinator | Ringkasan angka, kuota, logbook tertinggal, aktivitas |
| `/mitra`, `/mitra/baru`, `/mitra/:id/edit` | koordinator | Kelola mitra |

## Mau mengubah sesuatu?

| Ingin mengubah | Buka |
|---|---|
| Menu samping per peran | `src/components/shell/menu.ts` |
| Halaman baru atau peran yang boleh membuka | `src/routes.tsx` + `src/paths.ts` |
| Tombol aksi mana yang muncul di detail | `src/pages/pendaftaran/aksi.ts` |
| Label dan warna status | `src/components/warnaStatus.ts` |
| Warna tema dan huruf | `src/index.css` |
| Motif batik (ukuran, posisi) | `src/components/brand/ItsBrand.tsx`, pemakaian di `Sidebar.tsx`, `AppLayout.tsx`, `LoginPage.tsx` |
| Gaya tombol | `src/components/tombol.ts` |
| Alamat backend | `.env` (`VITE_API_URL`) |
| Data contoh mode mock | `src/mock/data/*.json` |

Penjelasan rinci bagian C (fungsi tiap file, alur tombol "Terima", tanya jawab): [`PENJELASAN-C.md`](PENJELASAN-C.md). Status bagian D: [`STATUS-D.md`](STATUS-D.md).
