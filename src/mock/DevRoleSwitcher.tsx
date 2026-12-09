import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { PATHS } from '../paths'
import type { AuthUser } from '../types/api'
import usersJson from './data/users.json'

// Alat bantu selama halaman /login milik D belum ada: pilih akun contoh lalu langsung "login".
// Hanya tampil bila VITE_USE_MOCK=true, jadi tidak pernah muncul saat memakai backend asli.
const akunContoh = usersJson as AuthUser[]

export function DevRoleSwitcher() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  if (import.meta.env.VITE_USE_MOCK !== 'true') return null

  function pilihAkun(id: number) {
    const akun = akunContoh.find((u) => u.id === id)
    if (!akun) return
    // Token palsu, sama formatnya dengan jawaban mock POST /auth/login.
    login({ token: `mock-token-${akun.id}`, user: akun })
    navigate(PATHS.pendaftaranList)
  }

  return (
    <label>
      Akun contoh (mock):{' '}
      <select value={user?.id ?? ''} onChange={(e) => pilihAkun(Number(e.target.value))}>
        <option value="" disabled>Pilih akun…</option>
        {akunContoh.map((u) => (
          <option key={u.id} value={u.id}>{u.nama} · {u.role}</option>
        ))}
      </select>
    </label>
  )
}
