import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from '../lib/api-error'
import type { AuthUser, MitraOption, Paginated, PendaftaranDetail, PendaftaranRingkas } from '../types/api'
import { cariUser, resetMockDb } from './db'
import { mockApi } from './mockApi'

const koordinator = cariUser(1)!
const citra = cariUser(12)!
const budi = cariUser(11)!

beforeEach(() => resetMockDb())

function daftar(query: Record<string, string | number>, user: AuthUser = koordinator) {
  return mockApi('GET', '/pendaftaran', query, undefined, user) as Promise<Paginated<PendaftaranRingkas>>
}
function aksi(path: string, body?: unknown, user: AuthUser = koordinator) {
  return mockApi('POST', path, {}, body, user) as Promise<PendaftaranDetail>
}
function detail(id: number, user: AuthUser = koordinator) {
  return mockApi('GET', `/pendaftaran/${id}`, {}, undefined, user) as Promise<PendaftaranDetail>
}
async function tangkapError(promise: Promise<unknown>): Promise<ApiError> {
  try { await promise } catch (e) { return e as ApiError }
  throw new Error('seharusnya gagal')
}

describe('mockApi GET /pendaftaran', () => {
  it('page=2&limit=10 → halaman 2, maksimal 10 baris, total = semua yang cocok', async () => {
    const res = await daftar({ page: 2, limit: 10 })
    expect(res.page).toBe(2)
    expect(res.data.length).toBeLessThanOrEqual(10)
    expect(res.total).toBe(25)
    expect(res.totalPages).toBe(3)
  })

  it('status=DITERIMA → semua baris DITERIMA', async () => {
    const res = await daftar({ status: 'DITERIMA' })
    expect(res.data.length).toBeGreaterThan(0)
    expect(res.data.every((r) => r.status === 'DITERIMA')).toBe(true)
  })

  it('sebagai MAHASISWA hanya melihat miliknya', async () => {
    const res = await daftar({}, citra)
    expect(res.total).toBe(1)
    expect(res.data[0].mahasiswa.id).toBe(citra.id)
  })

  it('q mencari nama atau NRP mahasiswa', async () => {
    expect((await daftar({ q: 'citra' })).data[0].mahasiswa.nama).toBe('Citra Lestari')
    expect((await daftar({ q: '5027251002' })).total).toBe(1)
  })

  it('sort=nama&order=asc mengurutkan nama A→Z', async () => {
    const nama = (await daftar({ sort: 'nama', order: 'asc', limit: 50 })).data.map((r) => r.mahasiswa.nama)
    expect(nama).toEqual([...nama].sort((a, b) => a.localeCompare(b)))
  })
})

describe('mockApi aksi terima', () => {
  // Pendaftaran 2: DIVERIFIKASI, pilihan mitra 3 (kuota 0) dan mitra 1 (kuota 3).
  it('mitra kuota 0 → 409 "Kuota penuh", status tetap DIVERIFIKASI', async () => {
    const err = await tangkapError(aksi('/pendaftaran/2/terima', { mitraId: 3 }))
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(409)
    expect(err.message).toBe('Kuota penuh')
    expect((await detail(2)).status).toBe('DIVERIFIKASI')
  })

  it('sukses → DITERIMA, sisaKuota −1, pilihan lain GUGUR, log bertambah di atas', async () => {
    const sebelum = await detail(2)
    const hasil = await aksi('/pendaftaran/2/terima', { mitraId: 1 })
    expect(hasil.status).toBe('DITERIMA')
    expect(hasil.mitraDiterima?.id).toBe(1)
    const pilihanA = hasil.pilihan.find((x) => x.mitra.id === 1)!
    const pilihanLain = hasil.pilihan.find((x) => x.mitra.id === 3)!
    expect(pilihanA.status).toBe('DITERIMA')
    expect(pilihanLain.status).toBe('GUGUR')
    const kuotaBaru = (await mockApi('GET', '/mitra/options', {}, undefined, koordinator)) as MitraOption[]
    expect(kuotaBaru.find((m) => m.id === 1)!.sisaKuota).toBe(2)
    expect(hasil.log.length).toBe(sebelum.log.length + 1)
    expect(hasil.log[0].aksi).toBe('TERIMA')
  })

  it('terima kedua kali → 409', async () => {
    await aksi('/pendaftaran/2/terima', { mitraId: 1 })
    const err = await tangkapError(aksi('/pendaftaran/2/terima', { mitraId: 1 }))
    expect(err.status).toBe(409)
  })

  it('mahasiswa memanggil aksi koordinator → 403', async () => {
    const mahasiswa2 = cariUser(13)!
    const err = await tangkapError(aksi('/pendaftaran/2/terima', { mitraId: 1 }, mahasiswa2))
    expect(err.status).toBe(403)
  })
})

describe('mockApi lain-lain', () => {
  it('GET /pendaftaran/9999 → 404', async () => {
    const err = await tangkapError(detail(9999))
    expect(err.status).toBe(404)
  })

  it('tanpa login → 401', async () => {
    const err = await tangkapError(mockApi('GET', '/pendaftaran', {}, undefined, null))
    expect(err.status).toBe(401)
  })

  it('skenario 1: Budi daftar Mitra 1 & 2 → verifikasi → terima di Mitra 1', async () => {
    const baru = (await mockApi('POST', '/pendaftaran', {}, {
      pilihan: [{ mitraId: 1, prioritas: 1 }, { mitraId: 2, prioritas: 2 }],
    }, budi)) as PendaftaranDetail
    expect(baru.status).toBe('DIAJUKAN')
    await aksi(`/pendaftaran/${baru.id}/verifikasi`)
    const hasil = await aksi(`/pendaftaran/${baru.id}/terima`, { mitraId: 1 })
    expect(hasil.status).toBe('DITERIMA')
    expect(hasil.log.map((l) => l.aksi)).toEqual(['TERIMA', 'VERIFIKASI', 'DIBUAT'])
  })

  it('mahasiswa yang masih punya pendaftaran aktif → 409 (R2)', async () => {
    const err = await tangkapError(mockApi('POST', '/pendaftaran', {}, { pilihan: [{ mitraId: 1, prioritas: 1 }] }, citra))
    expect(err.status).toBe(409)
  })

  it('mitra ganda → 400 errors.pilihan', async () => {
    const err = await tangkapError(mockApi('POST', '/pendaftaran', {}, {
      pilihan: [{ mitraId: 1, prioritas: 1 }, { mitraId: 1, prioritas: 2 }],
    }, budi))
    expect(err.status).toBe(400)
    expect(err.errors.pilihan).toBe('Mitra tidak boleh sama')
  })

  it('POST /auth/login dengan password contoh → token + user', async () => {
    const res = await mockApi('POST', '/auth/login', {}, { email: 'budi@sikap.test', password: 'password' }, null)
    expect(res).toMatchObject({ user: { id: 11, role: 'MAHASISWA' } })
  })
})
