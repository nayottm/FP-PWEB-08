import { ApiError } from '../lib/api-error'
import type { AuthUser, LogbookInput, NilaiInput, PendaftaranDetail, ReviewLogbookInput } from '../types/api'
import { catatLog, db, toDetail } from './db'
import { ambilPendaftaran } from './mockPendaftaran'

// Tiruan endpoint logbook dan nilai (brief §7). Endpoint asli milik B; aturan R2/R3 yang dicontohkan:
// logbook minggu sama tidak bisa dikirim dua kali, SELESAI butuh ≥ 8 logbook DISETUJUI.

export const MIN_LOGBOOK_DISETUJUI = 8

/** POST /pendaftaran/:id/logbook (mahasiswa pemilik, status BERJALAN). */
export function kirimLogbook(id: number, body: LogbookInput, user: AuthUser): PendaftaranDetail {
  const p = ambilPendaftaran(id, user)
  if (user.role !== 'MAHASISWA') throw new ApiError(403, 'Hanya mahasiswa yang mengisi logbook')
  if (p.status !== 'BERJALAN') throw new ApiError(409, `Logbook hanya bisa diisi saat BERJALAN (status: ${p.status})`)

  const mingguKe = body?.mingguKe
  const kegiatan = String(body?.kegiatan ?? '').trim()
  const errors: Record<string, string> = {}
  if (typeof mingguKe !== 'number' || !Number.isInteger(mingguKe) || mingguKe < 1) errors.mingguKe = 'Minggu ke- harus bilangan ≥ 1'
  if (!kegiatan) errors.kegiatan = 'Kegiatan wajib diisi'
  if (Object.keys(errors).length) throw new ApiError(400, 'Isian belum benar', errors)

  const lama = p.logbook.find((l) => l.mingguKe === mingguKe)
  if (lama && lama.status !== 'REVISI') {
    throw new ApiError(409, `Logbook minggu ke-${mingguKe} sudah dikirim`, { mingguKe: 'Minggu ini sudah diisi' })
  }
  if (lama) {
    // ⚠ AMBIGU (usulan D): logbook berstatus REVISI dikirim ulang di minggu yang sama → kembali MENUNGGU.
    Object.assign(lama, { kegiatan, status: 'MENUNGGU', createdAt: new Date().toISOString() })
  } else {
    const idBaru = Math.max(0, ...db.pendaftaran.flatMap((x) => x.logbook.map((l) => l.id))) + 1
    p.logbook.push({ id: idBaru, mingguKe, kegiatan, status: 'MENUNGGU', catatanDosen: null, createdAt: new Date().toISOString() })
  }
  return toDetail(p)
}

/** PATCH /logbook/:id (dosen pembimbing): MENUNGGU → DISETUJUI / REVISI. */
export function reviewLogbook(logbookId: number, body: ReviewLogbookInput, user: AuthUser): PendaftaranDetail {
  if (user.role !== 'DOSEN') throw new ApiError(403, 'Hanya dosen pembimbing')
  const p = db.pendaftaran.find((x) => x.logbook.some((l) => l.id === logbookId))
  if (!p) throw new ApiError(404, 'Logbook tidak ditemukan')
  if (p.dosenId !== user.id) throw new ApiError(403, 'Kamu bukan pembimbing mahasiswa ini')
  if (body?.status !== 'DISETUJUI' && body?.status !== 'REVISI') {
    throw new ApiError(400, 'Status harus DISETUJUI atau REVISI', { status: 'Pilih setujui atau revisi' })
  }
  if (body.status === 'REVISI' && !body.catatanDosen?.trim()) {
    throw new ApiError(400, 'Catatan wajib diisi untuk revisi', { catatanDosen: 'Tulis apa yang perlu diperbaiki' })
  }
  const l = p.logbook.find((x) => x.id === logbookId)!
  if (l.status !== 'MENUNGGU') throw new ApiError(409, `Logbook minggu ke-${l.mingguKe} sudah ${l.status}`)
  l.status = body.status
  l.catatanDosen = body.catatanDosen?.trim() || null
  return toDetail(p)
}

/** POST /pendaftaran/:id/selesai {nilai} (dosen pembimbing): BERJALAN → SELESAI, cek R2 ≥ 8 logbook. */
export function selesai(id: number, body: NilaiInput, user: AuthUser): PendaftaranDetail {
  const p = ambilPendaftaran(id, user)
  if (user.role !== 'DOSEN' || p.dosenId !== user.id) throw new ApiError(403, 'Hanya dosen pembimbing')
  if (p.status !== 'BERJALAN') throw new ApiError(409, `Nilai hanya bisa diberikan saat BERJALAN (status: ${p.status})`)
  const nilai = body?.nilai
  if (typeof nilai !== 'number' || Number.isNaN(nilai) || nilai < 0 || nilai > 100) {
    throw new ApiError(400, 'Nilai harus 0–100', { nilai: 'Isi angka 0–100' })
  }
  const disetujui = p.logbook.filter((l) => l.status === 'DISETUJUI').length
  if (disetujui < MIN_LOGBOOK_DISETUJUI) {
    throw new ApiError(409, `Minimal ${MIN_LOGBOOK_DISETUJUI} logbook disetujui (baru ${disetujui})`)
  }
  p.nilaiAkhir = nilai
  catatLog(p, 'SELESAI', 'SELESAI', user, `Nilai akhir ${nilai}`)
  return toDetail(p)
}
