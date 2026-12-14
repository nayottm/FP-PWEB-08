import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { ItsKeyGraphicMotif } from '../components/brand/ItsBrand'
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
      <main className="mx-auto my-10 max-w-lg rounded-panel border border-bahaya/30 border-t-4 border-t-bahaya bg-permukaan p-8 text-center shadow-[0_2px_8px_rgba(18,123,190,0.08)]">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-st-gagal-latar text-bahaya">
          <ItsKeyGraphicMotif varian="outline" className="size-8" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.08em] text-bahaya">403</p>
        <h1 className="mt-1 text-2xl font-extrabold text-its-biru-tua">Akses ditolak</h1>
        <p className="mt-2 text-sm text-redup">Kamu tidak punya akses ke halaman ini</p>
      </main>
    )
  }

  return children
}
