import type { ApiErrorBody } from '../types/api'
import { ApiError } from './api-error'
import { clearAuth, getAuth } from './auth-storage'
import { pindahKeLogin } from './navigasi'

// SEMUA request ke backend lewat fungsi ini. Jadi token, alamat server, dan bentuk error
// cukup diurus di satu tempat. Saat demo: "setiap halaman memanggil api(), bukan fetch langsung".

export type Query = Record<string, string | number | undefined>

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' // default GET
  body?: unknown                                      // dikirim sebagai JSON
  query?: Query                                       // undefined/'' tidak dikirim
  signal?: AbortSignal                                // untuk membatalkan fetch lama
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options

  // 1. Susun header: token bila sudah login, Content-Type bila ada body.
  const headers: Record<string, string> = {}
  const auth = getAuth()
  if (auth) headers.Authorization = `Bearer ${auth.token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  // 2. Kirim request. fetch hanya gagal (reject) bila server tidak terjangkau atau dibatalkan.
  let res: Response
  try {
    res = await fetch(buatUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    // Dibatalkan sengaja (mis. user ganti filter) → lempar apa adanya, bukan error untuk ditampilkan.
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new ApiError(0, 'Tidak bisa terhubung ke server')
  }

  // 3. Sukses: 204 tidak punya isi, selain itu baca JSON.
  if (res.ok) {
    return (res.status === 204 ? undefined : await res.json()) as T
  }

  // 4. Gagal: ubah jadi ApiError dengan pesan dari server.
  const error = await bacaError(res)

  // Token kedaluwarsa → hapus sesi dan ke /login.
  // Kecuali di /auth/login sendiri: di sana 401 artinya password salah, cukup tampilkan pesannya.
  if (res.status === 401 && path !== '/auth/login') {
    clearAuth()
    pindahKeLogin()
  }
  throw error
}

/** VITE_API_URL + path + query string. Nilai kosong dibuang supaya URL rapi. */
function buatUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return `${import.meta.env.VITE_API_URL ?? ''}${path}${qs ? `?${qs}` : ''}`
}

/** Membaca body error { message, errors }. Bila bukan JSON (mis. halaman HTML 500) pakai pesan umum. */
async function bacaError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as ApiErrorBody
    return new ApiError(res.status, body.message, body.errors ?? {})
  } catch {
    return new ApiError(res.status, `Terjadi kesalahan (kode ${res.status})`)
  }
}
