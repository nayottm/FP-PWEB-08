import { ApiError } from '../lib/api-error'
import type { Query } from '../lib/api'
import type { Mitra, MitraInput } from '../types/api'
import { db } from './db'

// Tiruan CRUD mitra (brief §7: GET/POST/PUT/DELETE /mitra). Endpoint asli milik A.

/** GET /mitra?q= : semua mitra, dicari dari nama/bidang/kota, urut nama. */
export function daftarMitra(query: Query): Mitra[] {
  const q = String(query.q ?? '').toLowerCase()
  return db.mitra
    .filter((m) => !q || `${m.nama} ${m.bidang} ${m.kota}`.toLowerCase().includes(q))
    .sort((a, b) => a.nama.localeCompare(b.nama))
    .map((m) => ({ ...m }))
}

export function ambilMitra(id: number): Mitra {
  const m = db.mitra.find((x) => x.id === id)
  if (!m) throw new ApiError(404, 'Mitra tidak ditemukan')
  return m
}

/** POST /mitra: mitra baru, sisaKuota = kuota. */
export function buatMitra(body: MitraInput): Mitra {
  const isi = validasi(body)
  const baru: Mitra = { id: Math.max(0, ...db.mitra.map((m) => m.id)) + 1, ...isi, sisaKuota: isi.kuota }
  db.mitra.push(baru)
  return { ...baru }
}

/** PUT /mitra/:id: kuota boleh berubah selama tidak lebih kecil dari jumlah yang sudah diterima. */
export function ubahMitra(id: number, body: MitraInput): Mitra {
  const m = ambilMitra(id)
  const isi = validasi(body)
  const terisi = m.kuota - m.sisaKuota
  if (isi.kuota < terisi) {
    throw new ApiError(409, `Kuota tidak boleh kurang dari ${terisi} (mahasiswa yang sudah diterima)`, {
      kuota: `Minimal ${terisi}`,
    })
  }
  Object.assign(m, isi, { sisaKuota: isi.kuota - terisi })
  return { ...m }
}

/** DELETE /mitra/:id: ditolak bila mitra sudah dipakai pendaftaran (brief §7). */
export function hapusMitra(id: number): void {
  ambilMitra(id)
  const dipakai = db.pendaftaran.some((p) => p.mitraDiterimaId === id || p.pilihan.some((x) => x.mitraId === id))
  if (dipakai) throw new ApiError(409, 'Mitra sudah dipakai pendaftaran, tidak bisa dihapus')
  db.mitra = db.mitra.filter((m) => m.id !== id)
}

/** Validasi 400 dengan pesan per field, bentuk sama dengan backend. */
function validasi(body: MitraInput): MitraInput {
  const nama = String(body?.nama ?? '').trim()
  const bidang = String(body?.bidang ?? '').trim()
  const kota = String(body?.kota ?? '').trim()
  const kuota = body?.kuota // harus angka; isian kosong (NaN → null di JSON) ditolak, bukan dianggap 0
  const errors: Record<string, string> = {}
  if (!nama) errors.nama = 'Nama wajib diisi'
  if (!bidang) errors.bidang = 'Bidang wajib diisi'
  if (!kota) errors.kota = 'Kota wajib diisi'
  if (typeof kuota !== 'number' || !Number.isInteger(kuota) || kuota < 0) errors.kuota = 'Kuota harus bilangan bulat ≥ 0'
  if (Object.keys(errors).length) throw new ApiError(400, 'Isian belum benar', errors)
  return { nama, bidang, kota, kuota }
}
