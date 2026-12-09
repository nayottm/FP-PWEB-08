import { describe, expect, it } from 'vitest'
import type { AuthUser } from '../types/api'
import { AUTH_KEY, clearAuth, getAuth, setAuth } from './auth-storage'

const budi: AuthUser = { id: 12, nama: 'Budi Santoso', email: 'budi@mhs.test', role: 'MAHASISWA', nrpNip: '5027251999' }

describe('auth-storage', () => {
  it('key localStorage bernama sikap.auth', () => {
    expect(AUTH_KEY).toBe('sikap.auth')
    setAuth({ token: 'abc', user: budi })
    expect(localStorage.getItem('sikap.auth')).not.toBeNull()
  })

  it('setAuth lalu getAuth mengembalikan isi yang sama', () => {
    setAuth({ token: 'abc', user: budi })
    expect(getAuth()).toEqual({ token: 'abc', user: budi })
  })

  it('tanpa sesi → null', () => {
    expect(getAuth()).toBeNull()
  })

  it('isi key rusak (bukan JSON) → null, bukan crash', () => {
    localStorage.setItem('sikap.auth', '{rusak')
    expect(getAuth()).toBeNull()
  })

  it('clearAuth menghapus sesi', () => {
    setAuth({ token: 'abc', user: budi })
    clearAuth()
    expect(getAuth()).toBeNull()
  })
})
