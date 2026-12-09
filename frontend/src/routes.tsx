import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { RequireRole } from './auth/RequireRole'
import { AppLayout } from './components/AppLayout'
import { DevRoleSwitcher } from './mock/DevRoleSwitcher'
import { NotFoundPage } from './pages/NotFoundPage'
import { PendaftaranDetailPage } from './pages/pendaftaran/PendaftaranDetailPage'
import { PendaftaranFormPage } from './pages/pendaftaran/PendaftaranFormPage'
import { PendaftaranListPage } from './pages/pendaftaran/PendaftaranListPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { PATHS } from './paths'
import type { Role } from './types/api'

const SEMUA_ROLE: Role[] = ['MAHASISWA', 'KOORDINATOR', 'DOSEN']

// SEMUA halaman aplikasi ada di file ini: path + halaman + role yang boleh masuk.
// Penjaga role ada di RequireRole (belum login → /login, role salah → pesan akses ditolak).
// Untuk menjawab "halaman apa saja yang ada?", cukup buka file ini.
// Data diambil di dalam halaman (useFetch), bukan lewat loader React Router: satu pola saja.
export const routes: RouteObject[] = [
  // Publik. Halaman login milik D; sementara berisi pemilih akun contoh (hanya saat mock aktif).
  { path: PATHS.login, element: <PlaceholderPage judul="Login"><DevRoleSwitcher /></PlaceholderPage> },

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

      // ===== Bagian D: dashboard dan mitra (placeholder sampai D mengisi) =====
      { path: PATHS.dashboard, element: <RequireRole roles={['KOORDINATOR']}><PlaceholderPage judul="Dashboard" /></RequireRole> },
      { path: PATHS.mitraList, element: <RequireRole roles={['KOORDINATOR']}><PlaceholderPage judul="Daftar Mitra" /></RequireRole> },
      { path: PATHS.mitraEdit, element: <RequireRole roles={['KOORDINATOR']}><PlaceholderPage judul="Ubah Mitra" /></RequireRole> },

      // Alamat lain yang tidak terdaftar.
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

// Router untuk browser; dipasang di main.tsx lewat <RouterProvider>.
export const router = createBrowserRouter(routes)
