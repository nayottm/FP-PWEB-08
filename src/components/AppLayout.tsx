import { Outlet } from 'react-router'

// Kerangka halaman sementara: judul aplikasi + isi halaman aktif (<Outlet />).
// Sengaja polos; tampilan akhir menunggu UI.md. D boleh menambah menu dan tombol logout di sini.
export function AppLayout() {
  return (
    <div>
      <header>
        <strong>SIKAP</strong>
      </header>
      <Outlet />
    </div>
  )
}
