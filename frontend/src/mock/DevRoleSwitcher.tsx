import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { LABEL_ROLE } from '../components/shell/menu'
import { PATHS } from '../paths'
import type { AuthUser } from '../types/api'
import usersJson from './data/users.json'

// Alat bantu pengembangan selama mock aktif: pilih akun contoh lalu langsung "login".
// Hanya tampil bila VITE_USE_MOCK=true, jadi tidak pernah muncul saat memakai backend asli.
const akunContoh = usersJson as AuthUser[]

export function DevRoleSwitcher() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  if (import.meta.env.VITE_USE_MOCK !== 'true') return null

  function pilihAkun(id: number) {
    const akun = akunContoh.find((u) => u.id === id)
    if (!akun) return
    login({ token: `mock-token-${akun.id}`, user: akun })
    navigate(PATHS.pendaftaranList)
  }

  return (
    <label className="grid gap-1.5 text-xs font-semibold">
      <span className="opacity-90">Akun contoh (mock)</span>
      <select
        value={user?.id ?? ''}
        onChange={(e) => pilihAkun(Number(e.target.value))}
        className="h-9 w-full min-w-0 rounded-kontrol border border-batas/80 bg-permukaan px-2.5 text-sm font-medium text-tinta shadow-xs focus:border-its-biru"
      >
        <option value="" disabled>Pilih akun…</option>
        {akunContoh.map((u) => (
          <option key={u.id} value={u.id}>{u.nama} ({LABEL_ROLE[u.role]})</option>
        ))}
      </select>
    </label>
  )
}
