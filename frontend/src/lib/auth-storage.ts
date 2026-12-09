import type { AuthUser } from '../types/api'

// Sesi login disimpan di SATU key localStorage berisi token + user sekaligus.
// Kenapa satu key: keduanya selalu ditulis/dihapus bersama, jadi tidak mungkin token ada tapi user hilang.
// Kenapa localStorage: sesi tetap ada saat refresh/buka tab baru (demo lancar).
// Risikonya bisa dibaca skrip jahat (XSS); diterima untuk proyek kuliah di localhost.
// Kesepakatan dengan D: jangan baca/tulis localStorage langsung, selalu lewat tiga fungsi ini.
export const AUTH_KEY = 'sikap.auth'

export interface StoredAuth {
  token: string
  user: AuthUser
}

/** Sesi yang tersimpan, atau null bila belum login / isinya rusak. */
export function getAuth(): StoredAuth | null {
  const isi = localStorage.getItem(AUTH_KEY)
  if (!isi) return null
  try {
    const auth = JSON.parse(isi) as StoredAuth
    // Isi tanpa token atau user dianggap tidak ada, supaya halaman tidak crash.
    return auth && auth.token && auth.user ? auth : null
  } catch {
    return null // bukan JSON (mis. diubah manual) → anggap belum login
  }
}

export function setAuth(auth: StoredAuth): void {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
}

export function clearAuth(): void {
  localStorage.removeItem(AUTH_KEY)
}
