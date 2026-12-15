import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { RequireRole } from './auth/RequireRole'
import { AppLayout } from './components/AppLayout'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MitraFormPage } from './pages/mitra/MitraFormPage'
import { MitraListPage } from './pages/mitra/MitraListPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PendaftaranDetailPage } from './pages/pendaftaran/PendaftaranDetailPage'
import { PendaftaranFormPage } from './pages/pendaftaran/PendaftaranFormPage'
import { PendaftaranListPage } from './pages/pendaftaran/PendaftaranListPage'
import { PenggunaFormPage } from './pages/pengguna/PenggunaFormPage'
import { PenggunaListPage } from './pages/pengguna/PenggunaListPage'
import { PATHS } from './paths'
import type { Role } from './types/api'

const SEMUA_ROLE: Role[] = ['MAHASISWA', 'KOORDINATOR', 'DOSEN']

// SEMUA halaman aplikasi ada di file ini: path + halaman + role yang boleh masuk.
// Penjaga role ada di RequireRole (belum login → /login, role salah → pesan akses ditolak).
// Untuk menjawab "halaman apa saja yang ada?", cukup buka file ini.
// Data diambil di dalam halaman (useFetch), bukan lewat loader React Router: satu pola saja.
export const routes: RouteObject[] = [
  // Publik. Halaman login milik D (pemilih akun contoh ada di dalamnya selama mock aktif).
  { path: PATHS.login, element: <LoginPage /> },

  // Semua halaman di bawah ini memakai kerangka AppLayout (header + isi).
  {
    element: <AppLayout />,
    children: [
      // Beranda langsung diarahkan ke daftar pendaftaran.
      { path: '/', element: <Navigate to={PATHS.pendaftaranList} replace /> },

      // ===== Bagian C: pendaftaran =====
      // Semua role boleh membuka daftar & detail; backend yang membatasi data per role.
      { path: PATHS.pendaftaranList, element: <RequireRole roles={SEMUA_ROLE}><PendaftaranListPage /></RequireRole> },
      // "/baru" ditulis sebelum "/:id" supaya pembaca tidak ragu; React Router tetap mendahulukan path statis.
      { path: PATHS.pendaftaranBaru, element: <RequireRole roles={['MAHASISWA']}><PendaftaranFormPage mode="baru" /></RequireRole> },
      { path: PATHS.pendaftaranDetail, element: <RequireRole roles={SEMUA_ROLE}><PendaftaranDetailPage /></RequireRole> },
      // Tambahan di luar brief §8: untuk aksi "Ubah pilihan", memakai ulang formulir baru.
      { path: PATHS.pendaftaranUbah, element: <RequireRole roles={['MAHASISWA']}><PendaftaranFormPage mode="ubah" /></RequireRole> },

      // ===== Bagian D: dashboard dan mitra =====
      { path: PATHS.dashboard, element: <RequireRole roles={['KOORDINATOR']}><DashboardPage /></RequireRole> },
      { path: PATHS.mitraList, element: <RequireRole roles={['KOORDINATOR']}><MitraListPage /></RequireRole> },
      // "/mitra/baru" tambahan di luar brief §8 (formulir tambah), memakai ulang formulir ubah.
      { path: PATHS.mitraBaru, element: <RequireRole roles={['KOORDINATOR']}><MitraFormPage mode="baru" /></RequireRole> },
      { path: PATHS.mitraEdit, element: <RequireRole roles={['KOORDINATOR']}><MitraFormPage mode="ubah" /></RequireRole> },

      // ===== Manajemen akun (khusus koordinator) =====
      { path: PATHS.penggunaList, element: <RequireRole roles={['KOORDINATOR']}><PenggunaListPage /></RequireRole> },
      { path: PATHS.penggunaBaru, element: <RequireRole roles={['KOORDINATOR']}><PenggunaFormPage /></RequireRole> },

      // Alamat lain yang tidak terdaftar.
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

// Router untuk browser; dipasang di main.tsx lewat <RouterProvider>.
export const router = createBrowserRouter(routes)
