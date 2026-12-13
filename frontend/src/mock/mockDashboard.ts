import type { Query } from '../lib/api'
import type { AktivitasTerbaru, DashboardRingkasan, StatusPendaftaran } from '../types/api'
import { cariMitra, cariUser, db, type PendaftaranRow } from './db'

// Tiruan GET /dashboard/ringkasan?mitraId=&bidang= . Backend asli (A) menghitungnya dengan groupBy/count.
// Angka dihitung dari SEMUA baris yang cocok filter, bukan dari satu halaman tabel (anti-tujuan brief §3).

const HARI_MS = 24 * 60 * 60 * 1000
const STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']

export function ringkasan(query: Query, sekarang = new Date()): DashboardRingkasan {
  const mitraId = Number(query.mitraId) || null
  const bidang = String(query.bidang ?? '')

  // Filter mitra sama dengan filter mitraId di GET /pendaftaran (mitra ada di salah satu pilihan),
  // supaya angka dashboard = total di halaman daftar (skenario uji 6).
  const cocokMitra = (id: number) => (!mitraId || id === mitraId) && (!bidang || cariMitra(id)?.bidang === bidang)
  const rows = db.pendaftaran.filter((p) => (!mitraId && !bidang) || p.pilihan.some((x) => cocokMitra(x.mitraId)))

  const perStatus = Object.fromEntries(STATUS.map((s) => [s, 0])) as Record<StatusPendaftaran, number>
  for (const p of rows) perStatus[p.status]++

  const kuotaMitra = db.mitra
    .filter((m) => cocokMitra(m.id))
    .map(({ id, nama, bidang, kuota, sisaKuota }) => ({ id, nama, bidang, kuota, sisaKuota }))

  const logbookTertinggal = rows
    .filter((p) => p.status === 'BERJALAN' && p.tglMulai)
    .map((p) => {
      const terakhir = terakhirLogbook(p)
      return {
        pendaftaranId: p.id,
        mahasiswa: ringkasUser(p.mahasiswaId),
        mitra: p.mitraDiterimaId === null ? null : { id: p.mitraDiterimaId, nama: cariMitra(p.mitraDiterimaId)!.nama },
        terakhir,
        hari: Math.floor((sekarang.getTime() - new Date(terakhir).getTime()) / HARI_MS),
      }
    })
    .filter((x) => x.hari > 7)
    .sort((a, b) => b.hari - a.hari)

  const aktivitasTerbaru: AktivitasTerbaru[] = rows
    .flatMap((p) =>
      p.log.map(({ userId, ...isi }) => {
        const u = cariUser(userId)!
        return { ...isi, pendaftaranId: p.id, mahasiswa: ringkasUser(p.mahasiswaId), user: { id: u.id, nama: u.nama, role: u.role } }
      }),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .slice(0, 10)

  return { waktu: sekarang.toISOString(), total: rows.length, perStatus, kuotaMitra, logbookTertinggal, aktivitasTerbaru }
}

function terakhirLogbook(p: PendaftaranRow): string {
  return p.logbook.reduce((maks, l) => (l.createdAt > maks ? l.createdAt : maks), p.tglMulai!)
}

function ringkasUser(id: number) {
  const u = cariUser(id)!
  return { id: u.id, nama: u.nama, nrpNip: u.nrpNip }
}
