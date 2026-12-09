import { createContext, useContext, useState, type ReactNode } from 'react'
import { clearAuth, getAuth, setAuth, type StoredAuth } from '../lib/auth-storage'
import type { AuthUser } from '../types/api'

// Menyimpan "siapa yang sedang login" supaya semua komponen bisa membacanya lewat useAuth().
// localStorage (auth-storage) = penyimpanan permanen; state di sini = salinan agar layar ikut berubah.

interface AuthValue {
  user: AuthUser | null
  token: string | null
  login: (auth: StoredAuth) => void // dipanggil halaman /login (D) setelah POST /auth/login sukses
  logout: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  // Nilai awal dibaca dari localStorage, jadi refresh halaman tidak membuat user ter-logout.
  const [auth, setAuthState] = useState<StoredAuth | null>(getAuth)

  function login(baru: StoredAuth) {
    setAuth(baru)
    setAuthState(baru)
  }

  function logout() {
    clearAuth()
    setAuthState(null)
  }

  const value: AuthValue = { user: auth?.user ?? null, token: auth?.token ?? null, login, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components -- hook sengaja satu file dengan Provider-nya
export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  // Lupa memasang <AuthProvider> adalah bug pemrograman, jadi lebih baik langsung gagal dengan pesan jelas.
  if (!value) throw new Error('useAuth() harus dipakai di dalam <AuthProvider>')
  return value
}
