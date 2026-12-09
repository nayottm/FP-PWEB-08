import { Outlet } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { DevRoleSwitcher } from '../mock/DevRoleSwitcher'

// Kerangka halaman sementara: judul aplikasi + nama user + isi halaman aktif (<Outlet />).
// Sengaja polos; tampilan akhir menunggu UI.md. D boleh menambah menu dan tombol logout di sini.
export function AppLayout() {
  const { user } = useAuth()
  return (
    <div>
      <header>
        <strong>SIKAP</strong>
        {user && <span> · {user.nama} ({user.role})</span>}
        {/* Ganti akun cepat saat mencoba alur dengan mock (tidak tampil di backend asli). */}
        <DevRoleSwitcher />
      </header>
      <Outlet />
    </div>
  )
}
