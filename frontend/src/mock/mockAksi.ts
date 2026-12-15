import { ApiError } from '../lib/api-error'
import type { AlasanInput, AuthUser, MulaiInput, PendaftaranDetail, StatusPendaftaran, TerimaInput, TolakMitraInput } from '../types/api'
import { cariMitra, cariUser, catatLog, toDetail, type PendaftaranRow } from './db'
import { ambilPendaftaran } from './mockPendaftaran'

// Tiruan aksi status koordinator (KONTRAK-API §3 no. 8–13).
// Aturannya secukupnya supaya tampilan error dan skenario 1 bisa dicoba.
// Mock BUKAN pengganti aturan backend: yang berlaku tetap assertTransition + transaksi milik B.

/** Ambil pendaftaran untuk aksi koordinator; tolak bila role salah (403) atau status tidak sesuai (409). */
function ambilUntukAksi(id: number, user: AuthUser, statusWajib: StatusPendaftaran): PendaftaranRow {
  const p = ambilPendaftaran(id, user)
  if (user.role !== 'KOORDINATOR') throw new ApiError(403, 'Hanya koordinator yang bisa melakukan aksi ini')
  if (p.status !== statusWajib) {
    throw new ApiError(409, `Aksi tidak bisa dilakukan karena status sudah ${p.status}`)
  }
  return p
}

/** POST /pendaftaran/:id/verifikasi: DIAJUKAN → DIVERIFIKASI */
export function verifikasi(id: number, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DIAJUKAN')
  catatLog(p, 'VERIFIKASI', 'DIVERIFIKASI', user)
  return toDetail(p)
}

/** POST /pendaftaran/:id/tolak: DIAJUKAN → DITOLAK (berkas ditolak) */
export function tolak(id: number, body: AlasanInput, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DIAJUKAN')
  p.pilihan.forEach((x) => { x.status = 'GUGUR' })
  catatLog(p, 'TOLAK_BERKAS', 'DITOLAK', user, body?.keterangan || null)
  return toDetail(p)
}

/**
 * POST /pendaftaran/:id/terima: DIVERIFIKASI → DITERIMA.
 * Di backend ini satu transaksi: kurangi kuota (bersyarat > 0), pilihan diterima, pilihan lain GUGUR, log.
 */
export function terima(id: number, body: TerimaInput, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DIVERIFIKASI')
  const pilihan = p.pilihan.find((x) => x.mitraId === body?.mitraId && x.status === 'MENUNGGU')
  if (!pilihan) throw new ApiError(400, 'Data tidak valid', { mitraId: 'Mitra ini bukan pilihan yang menunggu' })
  const mitra = cariMitra(pilihan.mitraId)!
  if (mitra.sisaKuota <= 0) throw new ApiError(409, 'Kuota penuh')

  mitra.sisaKuota -= 1
  p.pilihan.forEach((x) => { x.status = x === pilihan ? 'DITERIMA' : x.status === 'MENUNGGU' ? 'GUGUR' : x.status })
  p.mitraDiterimaId = mitra.id
  catatLog(p, 'TERIMA', 'DITERIMA', user, `Diterima di ${mitra.nama}`)
  return toDetail(p)
}

/** POST /pendaftaran/:id/tolak-mitra: satu pilihan ditolak; bila semua ditolak → DITOLAK. */
export function tolakMitra(id: number, body: TolakMitraInput, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DIVERIFIKASI')
  const pilihan = p.pilihan.find((x) => x.mitraId === body?.mitraId && x.status === 'MENUNGGU')
  if (!pilihan) throw new ApiError(400, 'Data tidak valid', { mitraId: 'Mitra ini bukan pilihan yang menunggu' })

  pilihan.status = 'DITOLAK'
  const semuaDitolak = p.pilihan.every((x) => x.status === 'DITOLAK')
  const keterangan = body.keterangan || `Ditolak ${cariMitra(pilihan.mitraId)!.nama}`
  catatLog(p, semuaDitolak ? 'TOLAK_SEMUA' : 'TOLAK_MITRA', semuaDitolak ? 'DITOLAK' : 'DIVERIFIKASI', user, keterangan)
  return toDetail(p)
}

/** POST /pendaftaran/:id/mulai: DITERIMA → BERJALAN, dengan dosen pembimbing + tanggal mulai. */
export function mulai(id: number, body: MulaiInput, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DITERIMA')
  const errors: Record<string, string> = {}
  if (cariUser(body?.dosenId)?.role !== 'DOSEN') errors.dosenId = 'Pilih dosen pembimbing'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body?.tglMulai ?? '')) errors.tglMulai = 'Isi tanggal mulai'
  if (Object.keys(errors).length > 0) throw new ApiError(400, 'Data tidak valid', errors)

  p.dosenId = body.dosenId
  p.tglMulai = new Date(body.tglMulai).toISOString()
  catatLog(p, 'MULAI', 'BERJALAN', user)
  return toDetail(p)
}

/** POST /pendaftaran/:id/batalkan-penempatan: DITERIMA → DIBATALKAN, kuota mitra kembali +1. */
export function batalkanPenempatan(id: number, body: AlasanInput, user: AuthUser): PendaftaranDetail {
  const p = ambilUntukAksi(id, user, 'DITERIMA')
  const mitra = cariMitra(p.mitraDiterimaId!)!
  mitra.sisaKuota += 1
  catatLog(p, 'BATALKAN_PENEMPATAN', 'DIBATALKAN', user, body?.keterangan || null)
  return toDetail(p)
}
