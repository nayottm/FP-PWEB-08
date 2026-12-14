// Filter "mitra" yang dipakai BERSAMA oleh GET /pendaftaran (bagian B) dan GET /dashboard/ringkasan (bagian A).
//
// Kenapa dibuat satu fungsi bersama? Skenario uji 6 menuntut angka dashboard SAMA PERSIS dengan total
// hasil filter di halaman daftar. Cara paling pasti: kedua endpoint memakai fungsi yang sama, bukan dua
// implementasi yang "kebetulan mirip".
//
// Arti filter: sebuah pendaftaran cocok bila ADA SATU pilihan mitra yang memenuhi semua kriteria
//   (id = mitraId  DAN  bidang = bidang). Pendaftaran tidak dihitung dobel walau punya 2 pilihan yang cocok,
//   karena memakai `some` (EXISTS), bukan JOIN.
//
// Contoh pemakaian di bagian B:
//   import { filterPendaftaranByMitra } from '../lib/filters.js'
//   const where = { AND: [filterPendaftaranByMitra({ mitraId, bidang }), kondisiPencarian, kondisiStatus] }

/**
 * @param {{ mitraId?: number, bidang?: string }} kriteria
 * @returns {import('@prisma/client').Prisma.PendaftaranWhereInput} where Prisma (objek kosong = tanpa filter)
 */
export function filterPendaftaranByMitra({ mitraId, bidang } = {}) {
    const mitra = {}
    if (mitraId) mitra.id = mitraId
    if (bidang) mitra.bidang = bidang
    return Object.keys(mitra).length === 0 ? {} : { pilihan: { some: { mitra } } }
}