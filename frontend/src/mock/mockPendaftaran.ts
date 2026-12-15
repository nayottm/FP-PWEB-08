import { ApiError } from '../lib/api-error'
import type { Query } from '../lib/api'
import type { AuthUser, Paginated, PendaftaranDetail, PendaftaranInput, PendaftaranRingkas } from '../types/api'
import { cariMitra, cariUser, catatLog, db, toDetail, toRingkas, type PendaftaranRow } from './db'

// Tiruan endpoint daftar/detail/buat/ubah/batal pendaftaran (KONTRAK-API §3 no. 3–7).

const STATUS_FINAL = ['SELESAI', 'DITOLAK', 'DIBATALKAN']

/** GET /pendaftaran: filter per role, cari, filter status/mitra, urut, lalu potong per halaman. */
export function daftarPendaftaran(query: Query, user: AuthUser): Paginated<PendaftaranRingkas> {
  let rows = db.pendaftaran.filter((p) => bolehLihat(p, user))

  const q = String(query.q ?? '').toLowerCase()
  if (q) {
    rows = rows.filter((p) => {
      const m = cariUser(p.mahasiswaId)!
      return m.nama.toLowerCase().includes(q) || m.nrpNip.includes(q)
    })
  }
  if (query.status) rows = rows.filter((p) => p.status === query.status)
  // ⚠ AMBIGU (KONTRAK §6.6): di sini mitraId cocok bila mitra ada di salah satu pilihan.
  if (query.mitraId) rows = rows.filter((p) => p.pilihan.some((x) => x.mitraId === Number(query.mitraId)))

  const hasil = rows.map(toRingkas)
  const arah = query.order === 'asc' ? 1 : -1
  const nilaiUrut = (r: PendaftaranRingkas) =>
    query.sort === 'nama' ? r.mahasiswa.nama : query.sort === 'nrp' ? r.mahasiswa.nrpNip : query.sort === 'status' ? r.status : r.createdAt
  hasil.sort((a, b) => nilaiUrut(a).localeCompare(nilaiUrut(b)) * arah)

  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 50)
  const page = Math.max(Number(query.page) || 1, 1)
  return {
    data: hasil.slice((page - 1) * limit, page * limit),
    total: hasil.length,
    page,
    totalPages: Math.ceil(hasil.length / limit),
  }
}

/** Mahasiswa hanya miliknya, dosen hanya bimbingannya, koordinator semua (usulan KONTRAK §6.7). */
function bolehLihat(p: PendaftaranRow, user: AuthUser): boolean {
  if (user.role === 'MAHASISWA') return p.mahasiswaId === user.id
  if (user.role === 'DOSEN') return p.dosenId === user.id
  return true
}

/** Ambil satu pendaftaran atau lempar 404/403, dipakai semua endpoint /pendaftaran/:id. */
export function ambilPendaftaran(id: number, user: AuthUser): PendaftaranRow {
  const p = db.pendaftaran.find((x) => x.id === id)
  if (!p) throw new ApiError(404, 'Pendaftaran tidak ditemukan')
  if (!bolehLihat(p, user)) throw new ApiError(403, 'Kamu tidak punya akses ke pendaftaran ini')
  return p
}

/** GET /pendaftaran/:id */
export function ambilDetail(id: number, user: AuthUser): PendaftaranDetail {
  return toDetail(ambilPendaftaran(id, user))
}

/** POST /pendaftaran */
export function buatPendaftaran(body: PendaftaranInput, user: AuthUser): PendaftaranDetail {
  if (user.role !== 'MAHASISWA') throw new ApiError(403, 'Hanya mahasiswa yang bisa mendaftar')
  validasiPilihan(body)
  // R2: satu mahasiswa hanya boleh punya satu pendaftaran yang belum final.
  const masihAktif = db.pendaftaran.some((p) => p.mahasiswaId === user.id && !STATUS_FINAL.includes(p.status))
  if (masihAktif) throw new ApiError(409, 'Kamu masih punya pendaftaran yang belum selesai')

  const p: PendaftaranRow = {
    id: Math.max(...db.pendaftaran.map((x) => x.id)) + 1,
    mahasiswaId: user.id, status: 'DIAJUKAN', createdAt: new Date().toISOString(),
    mitraDiterimaId: null, dosenId: null, tglMulai: null, nilaiAkhir: null,
    pilihan: [], logbook: [], log: [],
  }
  isiPilihan(p, body)
  catatLog(p, 'DIBUAT', 'DIAJUKAN', user)
  db.pendaftaran.push(p)
  return toDetail(p)
}

/** PUT /pendaftaran/:id: ubah pilihan, hanya pemilik dan hanya saat DIAJUKAN (R1). */
export function ubahPendaftaran(id: number, body: PendaftaranInput, user: AuthUser): PendaftaranDetail {
  const p = ambilMilikSendiri(id, user)
  validasiPilihan(body)
  isiPilihan(p, body)
  catatLog(p, 'UBAH', 'DIAJUKAN', user)
  return toDetail(p)
}

/** DELETE /pendaftaran/:id: batal lunak, baris tetap ada dengan status DIBATALKAN. */
export function batalkanPendaftaran(id: number, user: AuthUser): PendaftaranDetail {
  const p = ambilMilikSendiri(id, user)
  p.pilihan.forEach((x) => { x.status = 'GUGUR' })
  catatLog(p, 'BATALKAN', 'DIBATALKAN', user)
  return toDetail(p)
}

function ambilMilikSendiri(id: number, user: AuthUser): PendaftaranRow {
  const p = ambilPendaftaran(id, user)
  if (user.role !== 'MAHASISWA') throw new ApiError(403, 'Hanya mahasiswa pemilik yang bisa mengubah')
  if (p.status !== 'DIAJUKAN') throw new ApiError(409, 'Pendaftaran hanya bisa diubah saat berstatus DIAJUKAN')
  return p
}

/** Validasi yang sama dengan usulan KONTRAK §4: 1–3 pilihan, mitra unik dan ada. */
function validasiPilihan(body: PendaftaranInput): void {
  const pilihan = body?.pilihan ?? []
  const gagal = (errors: Record<string, string>) => new ApiError(400, 'Data tidak valid', errors)
  if (pilihan.length === 0) throw gagal({ pilihan: 'Pilih minimal 1 mitra' })
  if (pilihan.length > 3) throw gagal({ pilihan: 'Maksimal 3 pilihan mitra' })
  if (new Set(pilihan.map((x) => x.mitraId)).size !== pilihan.length) throw gagal({ pilihan: 'Mitra tidak boleh sama' })
  pilihan.forEach((x, i) => {
    if (!cariMitra(x.mitraId)) throw gagal({ [`pilihan.${i}.mitraId`]: 'Mitra tidak ditemukan' })
  })
}

function isiPilihan(p: PendaftaranRow, body: PendaftaranInput): void {
  let idBaru = Math.max(0, ...db.pendaftaran.flatMap((x) => x.pilihan.map((y) => y.id))) + 1
  p.pilihan = body.pilihan.map((x) => ({
    id: idBaru++, mitraId: x.mitraId, prioritas: x.prioritas, posisi: x.posisi ?? null, status: 'MENUNGGU',
  }))
}
