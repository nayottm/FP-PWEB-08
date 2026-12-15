import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { PATHS } from '../paths'
import type { Role } from '../types/api'
import { useAuth } from './AuthContext'

// Penjaga route: dipasang di routes.tsx untuk setiap halaman yang butuh login.
// Keamanan sebenarnya tetap di backend: request dengan role salah dijawab 403.
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth()

  if (!user) return <Navigate to={PATHS.login} replace />

  if (!roles.includes(user.role)) {
    return (
      <main className="mx-auto my-16 max-w-lg border-l-4 border-bahaya pl-5">
        <h1 className="text-2xl font-extrabold text-its-biru-tua">Akses ditolak</h1>
        <p className="mt-2 text-redup">Kamu tidak punya akses ke halaman ini</p>
      </main>
    )
  }

  return children
}
