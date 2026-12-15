import type { PendaftaranListQuery, SortField, SortOrder, StatusPendaftaran } from '../../types/api'

// Filter, urutan, dan halaman tabel /pendaftaran disimpan di URL (?q=budi&status=DIAJUKAN&page=2).
// Kenapa di URL: bisa di-refresh, dibagikan, dan tombol Back kembali ke filter sebelumnya.
// File ini hanya menerjemahkan URL ⇄ objek query. Fungsi murni: mudah diuji tanpa browser.

const STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const SORT: SortField[] = ['createdAt', 'nama', 'nrp', 'status']
const ORDER: SortOrder[] = ['asc', 'desc']

/**
 * URL → objek query. Nilai rusak (page=abc, status=XYZ) jatuh ke default, bukan error,
 * supaya link yang diketik asal tetap membuka halaman yang wajar.
 */
export function parseListQuery(sp: URLSearchParams): PendaftaranListQuery {
  const query: PendaftaranListQuery = {
    page: angkaPositif(sp.get('page')) ?? 1,
    sort: pilihDari(SORT, sp.get('sort')) ?? 'createdAt',
    order: pilihDari(ORDER, sp.get('order')) ?? 'desc',
  }

  const q = sp.get('q')?.trim()
  if (q) query.q = q
  const status = pilihDari(STATUS, sp.get('status'))
  if (status) query.status = status
  const mitraId = angkaPositif(sp.get('mitraId'))
  if (mitraId) query.mitraId = mitraId

  return query
}

// Urutan tetap supaya URL selalu sama untuk filter yang sama (mudah dibaca dan dibandingkan).
const URUTAN_KEY = ['q', 'status', 'mitraId', 'sort', 'order', 'page'] as const

/** Objek query → URL. Nilai kosong dibuang supaya URL tetap pendek. */
export function toSearchParams(query: PendaftaranListQuery): URLSearchParams {
  const sp = new URLSearchParams()
  for (const key of URUTAN_KEY) {
    const value = query[key]
    if (value !== undefined && value !== '') sp.set(key, String(value))
  }
  return sp
}

/**
 * Ganti filter (cari/status/mitra). Halaman kembali ke 1, karena halaman 5 dari hasil lama
 * belum tentu ada di hasil baru. Nilai undefined/'' menghapus filter itu.
 */
export function gantiFilter(
  query: PendaftaranListQuery,
  perubahan: Pick<PendaftaranListQuery, 'q' | 'status' | 'mitraId'>,
): PendaftaranListQuery {
  return { ...query, ...perubahan, page: 1 }
}

/**
 * Klik header kolom. Kolom yang sama → balik arah (asc ⇄ desc).
 * Kolom lain → mulai dari asc (A→Z), kecuali tanggal mulai dari desc (terbaru dulu). Halaman kembali ke 1.
 */
export function gantiSort(query: PendaftaranListQuery, by: SortField): PendaftaranListQuery {
  if (query.sort === by) {
    return { ...query, order: query.order === 'asc' ? 'desc' : 'asc', page: 1 }
  }
  return { ...query, sort: by, order: by === 'createdAt' ? 'desc' : 'asc', page: 1 }
}

/** Ada filter aktif? Dipakai untuk teks kondisi kosong dan tombol "Hapus filter". */
export function adaFilter(query: PendaftaranListQuery): boolean {
  return Boolean(query.q || query.status || query.mitraId)
}

/** "3" → 3; selain bilangan bulat ≥ 1 → undefined. */
function angkaPositif(teks: string | null): number | undefined {
  const n = Number(teks)
  return Number.isInteger(n) && n >= 1 ? n : undefined
}

/** Kembalikan nilai bila termasuk daftar yang sah, selain itu undefined. */
function pilihDari<T extends string>(daftar: T[], nilai: string | null): T | undefined {
  return daftar.find((x) => x === nilai)
}
