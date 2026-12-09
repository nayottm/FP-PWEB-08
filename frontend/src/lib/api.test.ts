import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'
import { ApiError } from './api-error'
import { getAuth, setAuth } from './auth-storage'
import { pindahKeLogin } from './navigasi'

// pindahKeLogin diganti fungsi palsu: jsdom tidak bisa benar-benar pindah halaman.
vi.mock('./navigasi', () => ({ pindahKeLogin: vi.fn() }))

const fetchPalsu = vi.fn()

/** Membuat Response palsu seperti yang dikembalikan fetch. */
function respons(status: number, body: unknown, isJson = true) {
  return new Response(isJson ? JSON.stringify(body) : String(body), { status })
}

/** Menjalankan api() dan mengembalikan error yang dilempar (gagal bila tidak ada error). */
async function tangkapError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (e) {
    return e as ApiError
  }
  throw new Error('api() seharusnya melempar error')
}

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK', 'false')
  vi.stubEnv('VITE_API_URL', 'http://api.test')
  vi.stubGlobal('fetch', fetchPalsu)
  fetchPalsu.mockReset()
  vi.mocked(pindahKeLogin).mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('api()', () => {
  it('URL = VITE_API_URL + path + query, nilai kosong dibuang', async () => {
    fetchPalsu.mockResolvedValue(respons(200, { ok: true }))
    await api('/pendaftaran', { query: { q: 'budi', status: '', mitraId: undefined, page: 2 } })
    expect(fetchPalsu).toHaveBeenCalledWith('http://api.test/pendaftaran?q=budi&page=2', expect.anything())
  })

  it('respons 2xx dikembalikan sebagai JSON', async () => {
    fetchPalsu.mockResolvedValue(respons(200, { id: 7 }))
    await expect(api('/pendaftaran/7')).resolves.toEqual({ id: 7 })
  })

  it('respons 204 → undefined', async () => {
    fetchPalsu.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(api('/x', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('ada sesi → header Authorization: Bearer <token>', async () => {
    setAuth({ token: 'abc', user: { id: 1, nama: 'A', email: 'a@x', role: 'MAHASISWA', nrpNip: '1' } })
    fetchPalsu.mockResolvedValue(respons(200, {}))
    await api('/pendaftaran')
    const headers = fetchPalsu.mock.calls[0][1].headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer abc')
  })

  it('ada body → dikirim sebagai JSON dengan Content-Type', async () => {
    fetchPalsu.mockResolvedValue(respons(200, {}))
    await api('/pendaftaran/7/terima', { method: 'POST', body: { mitraId: 6 } })
    const init = fetchPalsu.mock.calls[0][1]
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"mitraId":6}')
    expect(init.headers['Content-Type']).toBe('application/json')
  })

  it('409 → ApiError status 409, message dari server, errors {}', async () => {
    fetchPalsu.mockResolvedValue(respons(409, { message: 'Kuota penuh' }))
    const err = await tangkapError(api('/pendaftaran/7/terima', { method: 'POST', body: { mitraId: 6 } }))
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(409)
    expect(err.message).toBe('Kuota penuh')
    expect(err.errors).toEqual({})
  })

  it('400 dengan errors.pilihan → error.errors.pilihan terisi', async () => {
    fetchPalsu.mockResolvedValue(respons(400, { message: 'Data tidak valid', errors: { pilihan: 'Maksimal 3 pilihan mitra' } }))
    const err = await tangkapError(api('/pendaftaran', { method: 'POST', body: {} }))
    expect(err.errors.pilihan).toBe('Maksimal 3 pilihan mitra')
  })

  it('body bukan JSON (500) → "Terjadi kesalahan (kode 500)"', async () => {
    fetchPalsu.mockResolvedValue(respons(500, '<html>Internal Server Error</html>', false))
    const err = await tangkapError(api('/pendaftaran'))
    expect(err.status).toBe(500)
    expect(err.message).toBe('Terjadi kesalahan (kode 500)')
  })

  it('fetch gagal (server mati) → status 0, "Tidak bisa terhubung ke server"', async () => {
    fetchPalsu.mockRejectedValue(new TypeError('Failed to fetch'))
    const err = await tangkapError(api('/pendaftaran'))
    expect(err.status).toBe(0)
    expect(err.message).toBe('Tidak bisa terhubung ke server')
  })

  it('AbortError dilempar apa adanya, bukan diubah jadi ApiError', async () => {
    fetchPalsu.mockRejectedValue(new DOMException('dibatalkan', 'AbortError'))
    const err = await tangkapError(api('/pendaftaran'))
    expect(err).not.toBeInstanceOf(ApiError)
    expect((err as unknown as DOMException).name).toBe('AbortError')
  })

  it('401 di /pendaftaran → sesi dihapus dan pindah ke /login sekali', async () => {
    setAuth({ token: 'kedaluwarsa', user: { id: 1, nama: 'A', email: 'a@x', role: 'MAHASISWA', nrpNip: '1' } })
    fetchPalsu.mockResolvedValue(respons(401, { message: 'Token kedaluwarsa' }))
    const err = await tangkapError(api('/pendaftaran'))
    expect(err.status).toBe(401)
    expect(getAuth()).toBeNull()
    expect(pindahKeLogin).toHaveBeenCalledTimes(1)
  })

  it('VITE_USE_MOCK=true → dijawab mock, fetch tidak dipanggil', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    setAuth({ token: 't', user: { id: 1, nama: 'Rina', email: 'k@x', role: 'KOORDINATOR', nrpNip: '1' } })
    const res = await api<{ total: number }>('/pendaftaran')
    expect(res.total).toBe(25)
    expect(fetchPalsu).not.toHaveBeenCalled()
  })

  it('mock juga melempar ApiError yang sama (404)', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    setAuth({ token: 't', user: { id: 1, nama: 'Rina', email: 'k@x', role: 'KOORDINATOR', nrpNip: '1' } })
    const err = await tangkapError(api('/pendaftaran/9999'))
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(404)
  })

  it('401 di /auth/login (password salah) → tidak pindah halaman', async () => {
    fetchPalsu.mockResolvedValue(respons(401, { message: 'Email atau password salah' }))
    const err = await tangkapError(api('/auth/login', { method: 'POST', body: { email: 'a', password: 'b' } }))
    expect(err.message).toBe('Email atau password salah')
    expect(pindahKeLogin).not.toHaveBeenCalled()
  })
})
