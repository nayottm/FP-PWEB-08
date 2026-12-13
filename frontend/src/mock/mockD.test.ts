import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from '../lib/api-error'
import type { DashboardRingkasan, Mitra, Paginated, PendaftaranRingkas } from '../types/api'
import { cariUser, db, resetMockDb } from './db'
import { mockApi } from './mockApi'

// Tes bagian D: CRUD mitra dan dashboard di mock (aturan yang sama harus dipenuhi backend A).
const koordinator = cariUser(1)!
const budi = cariUser(11)!

beforeEach(() => resetMockDb())

const panggil = <T,>(method: string, path: string, body?: unknown, query = {}, user = koordinator) =>
  mockApi(method, path, query, body, user) as Promise<T>

async function tangkapError(promise: Promise<unknown>): Promise<ApiError> {
  try { await promise } catch (e) { return e as ApiError }
  throw new Error('seharusnya gagal')
}

describe('mock CRUD mitra', () => {
  it('POST mitra baru → sisaKuota = kuota', async () => {
    const m = await panggil<Mitra>('POST', '/mitra', { nama: 'PT Baru', bidang: 'AI', kota: 'Surabaya', kuota: 4 })
    expect(m.sisaKuota).toBe(4)
    expect(db.mitra.some((x) => x.id === m.id)).toBe(true)
  })

  it('POST isian kosong → 400 dengan pesan per field', async () => {
    const err = await tangkapError(panggil('POST', '/mitra', { nama: '', bidang: 'AI', kota: 'X', kuota: NaN }))
    expect(err.status).toBe(400)
    expect(Object.keys(err.errors).sort()).toEqual(['kuota', 'nama'])
  })

  it('PUT kuota lebih kecil dari yang sudah diterima → 409, data tetap', async () => {
    // Mitra 4: kuota 7, sisa 2 → 5 sudah diterima.
    const err = await tangkapError(panggil('PUT', '/mitra/4', { nama: 'Lintas Awan', bidang: 'Cloud', kota: 'Bandung', kuota: 4 }))
    expect(err.status).toBe(409)
    expect(db.mitra.find((m) => m.id === 4)).toMatchObject({ kuota: 7, sisaKuota: 2 })
  })

  it('PUT kuota naik → sisaKuota ikut naik', async () => {
    const m = await panggil<Mitra>('PUT', '/mitra/4', { nama: 'Lintas Awan', bidang: 'Cloud', kota: 'Bandung', kuota: 9 })
    expect(m).toMatchObject({ kuota: 9, sisaKuota: 4 })
  })

  it('DELETE mitra yang dipakai pendaftaran → 409', async () => {
    expect((await tangkapError(panggil('DELETE', '/mitra/1'))).status).toBe(409)
  })

  it('DELETE mitra yang belum dipakai → terhapus', async () => {
    const m = await panggil<Mitra>('POST', '/mitra', { nama: 'PT Hapus', bidang: 'AI', kota: 'X', kuota: 1 })
    await panggil('DELETE', `/mitra/${m.id}`)
    expect(db.mitra.some((x) => x.id === m.id)).toBe(false)
  })

  it('mahasiswa → 403', async () => {
    expect((await tangkapError(panggil('GET', '/mitra', undefined, {}, budi))).status).toBe(403)
  })
})

describe('mock dashboard', () => {
  it('total = jumlah semua status = total di daftar pendaftaran (tanpa filter)', async () => {
    const d = await panggil<DashboardRingkasan>('GET', '/dashboard/ringkasan')
    const daftar = await panggil<Paginated<PendaftaranRingkas>>('GET', '/pendaftaran', undefined, { limit: 5 })
    expect(Object.values(d.perStatus).reduce((a, b) => a + b, 0)).toBe(d.total)
    expect(d.total).toBe(daftar.total) // skenario 6: bukan hanya 5 baris di halaman 1
  })

  it('filter mitra: setiap angka status = total daftar dengan filter status + mitra yang sama', async () => {
    const d = await panggil<DashboardRingkasan>('GET', '/dashboard/ringkasan', undefined, { mitraId: 1 })
    for (const [status, jumlah] of Object.entries(d.perStatus)) {
      const daftar = await panggil<Paginated<PendaftaranRingkas>>('GET', '/pendaftaran', undefined, { mitraId: 1, status })
      expect(jumlah).toBe(daftar.total)
    }
    expect(d.kuotaMitra.map((m) => m.id)).toEqual([1])
  })

  it('logbook tertinggal hanya BERJALAN dengan > 7 hari, aktivitas maksimal 10 terbaru di atas', async () => {
    const d = await panggil<DashboardRingkasan>('GET', '/dashboard/ringkasan')
    expect(d.logbookTertinggal.length).toBeGreaterThan(0)
    expect(d.logbookTertinggal.every((x) => x.hari > 7)).toBe(true)
    expect(d.aktivitasTerbaru.length).toBeLessThanOrEqual(10)
    const waktu = d.aktivitasTerbaru.map((a) => a.createdAt)
    expect(waktu).toEqual([...waktu].sort().reverse())
  })
})

describe('mock logbook dan nilai', () => {
  // Pendaftaran 4: BERJALAN, mahasiswa 15, dosen 3, logbook minggu 1 (DISETUJUI) dan 2 (MENUNGGU).
  const mhs = () => cariUser(15)!
  const dosen = () => cariUser(3)!
  const dosenLain = () => cariUser(2)!

  it('mahasiswa kirim minggu baru → MENUNGGU; minggu yang sama lagi → 409', async () => {
    const d = await panggil<{ logbook: { mingguKe: number; status: string }[] }>('POST', '/pendaftaran/4/logbook', { mingguKe: 3, kegiatan: 'Deploy' }, {}, mhs())
    expect(d.logbook.find((l) => l.mingguKe === 3)?.status).toBe('MENUNGGU')
    const err = await tangkapError(panggil('POST', '/pendaftaran/4/logbook', { mingguKe: 3, kegiatan: 'Lagi' }, {}, mhs()))
    expect(err.status).toBe(409)
  })

  it('dosen bukan pembimbing → 403; pembimbing setujui → DISETUJUI; setujui ulang → 409', async () => {
    const idMinggu2 = db.pendaftaran.find((p) => p.id === 4)!.logbook.find((l) => l.mingguKe === 2)!.id
    expect((await tangkapError(panggil('PATCH', `/logbook/${idMinggu2}`, { status: 'DISETUJUI' }, {}, dosenLain()))).status).toBe(403)
    await panggil('PATCH', `/logbook/${idMinggu2}`, { status: 'DISETUJUI' }, {}, dosen())
    expect((await tangkapError(panggil('PATCH', `/logbook/${idMinggu2}`, { status: 'DISETUJUI' }, {}, dosen()))).status).toBe(409)
  })

  it('revisi tanpa catatan → 400; logbook REVISI boleh dikirim ulang', async () => {
    const idMinggu2 = db.pendaftaran.find((p) => p.id === 4)!.logbook.find((l) => l.mingguKe === 2)!.id
    expect((await tangkapError(panggil('PATCH', `/logbook/${idMinggu2}`, { status: 'REVISI' }, {}, dosen()))).status).toBe(400)
    await panggil('PATCH', `/logbook/${idMinggu2}`, { status: 'REVISI', catatanDosen: 'Lengkapi' }, {}, dosen())
    const d = await panggil<{ logbook: { mingguKe: number; status: string }[] }>('POST', '/pendaftaran/4/logbook', { mingguKe: 2, kegiatan: 'Diperbaiki' }, {}, mhs())
    expect(d.logbook.find((l) => l.mingguKe === 2)?.status).toBe('MENUNGGU')
  })

  it('skenario 4: nilai saat logbook disetujui < 8 → 409, status tetap BERJALAN', async () => {
    const err = await tangkapError(panggil('POST', '/pendaftaran/4/selesai', { nilai: 85 }, {}, dosen()))
    expect(err.status).toBe(409)
    expect(err.message).toContain('Minimal 8 logbook disetujui')
    expect(db.pendaftaran.find((p) => p.id === 4)!.status).toBe('BERJALAN')
  })

  it('nilai dengan ≥ 8 logbook disetujui → SELESAI + nilai tersimpan', async () => {
    const p = db.pendaftaran.find((x) => x.id === 4)!
    p.logbook = Array.from({ length: 8 }, (_, i) => ({
      id: 900 + i, mingguKe: i + 1, kegiatan: 'x', status: 'DISETUJUI' as const, catatanDosen: null, createdAt: '2026-11-10T00:00:00.000Z',
    }))
    const d = await panggil<{ status: string; nilaiAkhir: number }>('POST', '/pendaftaran/4/selesai', { nilai: 88 }, {}, dosen())
    expect(d).toMatchObject({ status: 'SELESAI', nilaiAkhir: 88 })
  })
})
