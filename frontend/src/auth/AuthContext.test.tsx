import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { getAuth, setAuth } from '../lib/auth-storage'
import type { AuthUser } from '../types/api'
import { AuthProvider, useAuth } from './AuthContext'

const citra: AuthUser = { id: 13, nama: 'Citra', email: 'citra@mhs.test', role: 'MAHASISWA', nrpNip: '5027251888' }

// Menjalankan useAuth() di dalam <AuthProvider> dan mengembalikan nilainya.
function pakaiAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider }).result
}

describe('AuthContext', () => {
  it('membaca sesi yang tersimpan saat aplikasi dibuka', () => {
    setAuth({ token: 'abc', user: citra })
    const auth = pakaiAuth()
    expect(auth.current.user?.nama).toBe('Citra')
    expect(auth.current.token).toBe('abc')
  })

  it('login() menyimpan sesi; logout() menghapusnya', () => {
    const auth = pakaiAuth()
    expect(auth.current.user).toBeNull()

    act(() => auth.current.login({ token: 'xyz', user: citra }))
    expect(auth.current.user?.nama).toBe('Citra')
    expect(getAuth()?.token).toBe('xyz')

    act(() => auth.current.logout())
    expect(auth.current.user).toBeNull()
    expect(getAuth()).toBeNull()
  })

  it('useAuth() di luar AuthProvider → error yang jelas', () => {
    expect(() => renderHook(() => useAuth())).toThrow('useAuth() harus dipakai di dalam <AuthProvider>')
  })
})
