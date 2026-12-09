import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { PATHS } from '../paths'
import type { Role } from '../types/api'
import { useAuth } from './AuthContext'

// Penjaga route: dipasang di routes.tsx untuk setiap halaman yang butuh login.
// Ini hanya untuk kenyamanan (menyembunyikan halaman yang pasti ditolak).
// Keamanan sebenarnya tetap di backend: request dengan role salah dijawab 403.
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth()

  // Belum login → ke halaman login. replace: tombol Back tidak kembali ke halaman terlarang.
  if (!user) return <Navigate to={PATHS.login} replace />

  // Sudah login tapi role tidak termasuk yang boleh.
  if (!roles.includes(user.role)) {
    return (
      <main>
        <h1>Akses ditolak</h1>
        <p>Kamu tidak punya akses ke halaman ini</p>
      </main>
    )
  }

  return children
}
