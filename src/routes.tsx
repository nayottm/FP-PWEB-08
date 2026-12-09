import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AppLayout } from './components/AppLayout'
import { NotFoundPage } from './pages/NotFoundPage'
import { PendaftaranDetailPage } from './pages/pendaftaran/PendaftaranDetailPage'
import { PendaftaranFormPage } from './pages/pendaftaran/PendaftaranFormPage'
import { PendaftaranListPage } from './pages/pendaftaran/PendaftaranListPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { PATHS } from './paths'

// SEMUA halaman aplikasi ada di file ini: path + halaman + (nanti) role yang boleh masuk.
// Untuk menjawab "halaman apa saja yang ada?", cukup buka file ini.
// Data diambil di dalam halaman (useFetch), bukan lewat loader React Router: satu pola saja.
export const routes: RouteObject[] = [
  // Publik. Halaman login milik D.
  { path: PATHS.login, element: <PlaceholderPage judul="Login" /> },

  // Semua halaman di bawah ini memakai kerangka AppLayout (header + isi).
  {
    element: <AppLayout />,
    children: [
      // Beranda langsung diarahkan ke daftar pendaftaran.
      { path: '/', element: <Navigate to={PATHS.pendaftaranList} replace /> },

      // ===== Bagian C: pendaftaran =====
      { path: PATHS.pendaftaranList, element: <PendaftaranListPage /> },
      // "/baru" ditulis sebelum "/:id" supaya pembaca tidak ragu; React Router tetap mendahulukan path statis.
      { path: PATHS.pendaftaranBaru, element: <PendaftaranFormPage mode="baru" /> },
      { path: PATHS.pendaftaranDetail, element: <PendaftaranDetailPage /> },
      { path: PATHS.pendaftaranUbah, element: <PendaftaranFormPage mode="ubah" /> },

      // ===== Bagian D: dashboard dan mitra (placeholder sampai D mengisi) =====
      { path: PATHS.dashboard, element: <PlaceholderPage judul="Dashboard" /> },
      { path: PATHS.mitraList, element: <PlaceholderPage judul="Daftar Mitra" /> },
      { path: PATHS.mitraEdit, element: <PlaceholderPage judul="Ubah Mitra" /> },

      // Alamat lain yang tidak terdaftar.
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

// Router untuk browser; dipasang di main.tsx lewat <RouterProvider>.
export const router = createBrowserRouter(routes)
