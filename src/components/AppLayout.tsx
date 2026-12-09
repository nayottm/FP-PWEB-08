import { Outlet } from 'react-router'
import { useAuth } from '../auth/AuthContext'

// Kerangka halaman sementara: judul aplikasi + nama user + isi halaman aktif (<Outlet />).
// Sengaja polos; tampilan akhir menunggu UI.md. D boleh menambah menu dan tombol logout di sini.
export function AppLayout() {
  const { user } = useAuth()
  return (
    <div>
      <header>
        <strong>SIKAP</strong>
        {user && <span> · {user.nama} ({user.role})</span>}
      </header>
      <Outlet />
    </div>
  )
}
