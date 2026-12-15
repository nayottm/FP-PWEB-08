import type { PendaftaranInput, PilihanInput, PilihanMitra } from '../../types/api'

// Logika formulir pilihan mitra (/pendaftaran/baru dan /:id/ubah), dipisah dari tampilan supaya mudah diuji.
// Urutan baris di layar = prioritas (baris 1 = prioritas 1).
// Cek di sini hanya supaya pengguna cepat tahu salahnya; aturan yang mengikat tetap di backend
// (validasiPilihan di backend/src/validators/pendaftaran.js). Kunci error sengaja sama dengan backend.

export const MAKS_PILIHAN = 3 // R2: maksimal 3 pilihan mitra
const MAKS_POSISI = 100

/** Satu baris di formulir. kunci = id unik untuk React (bukan id database), mitraId '' = belum dipilih. */
export interface BarisPilihan {
  kunci: number
  mitraId: number | ''
  posisi: string
}

let kunciTerakhir = 0
/** Baris kosong baru dengan kunci yang belum pernah dipakai. */
export function barisBaru(): BarisPilihan {
  kunciTerakhir += 1
  return { kunci: kunciTerakhir, mitraId: '', posisi: '' }
}

/** Mode ubah: isi formulir dari pilihan yang sudah tersimpan, urut prioritas. */
export function barisDariDetail(pilihan: PilihanMitra[]): BarisPilihan[] {
  return [...pilihan]
    .sort((a, b) => a.prioritas - b.prioritas)
    .map((p) => ({ ...barisBaru(), mitraId: p.mitra.id, posisi: p.posisi ?? '' }))
}

/** Pesan error per field, bentuknya sama dengan `errors` dari backend. {} = boleh dikirim. */
export function cekBaris(baris: BarisPilihan[]): Record<string, string> {
  if (baris.length === 0) return { pilihan: 'Pilih minimal 1 mitra' }
  if (baris.length > MAKS_PILIHAN) return { pilihan: `Maksimal ${MAKS_PILIHAN} pilihan mitra` }

  const errors: Record<string, string> = {}
  const sudahDipilih = new Set<number>()
  baris.forEach((b, i) => {
    if (b.mitraId === '') errors[`pilihan.${i}.mitraId`] = 'Pilih mitra'
    else if (sudahDipilih.has(b.mitraId)) errors[`pilihan.${i}.mitraId`] = 'Mitra tidak boleh sama'
    else sudahDipilih.add(b.mitraId)

    if (b.posisi.trim().length > MAKS_POSISI) errors[`pilihan.${i}.posisi`] = `Posisi maksimal ${MAKS_POSISI} karakter`
  })
  return errors
}

/** Baris → body POST/PUT /pendaftaran. Panggil setelah cekBaris kosong. */
export function keBody(baris: BarisPilihan[]): PendaftaranInput {
  return {
    pilihan: baris.map((b, i) => {
      const item: PilihanInput = { mitraId: Number(b.mitraId), prioritas: (i + 1) as 1 | 2 | 3 }
      const posisi = b.posisi.trim()
      if (posisi) item.posisi = posisi
      return item
    }),
  }
}

/** Tukar baris ke-i dengan baris di atasnya (naikkan prioritas). Baris pertama tidak berubah. */
export function naikkan(baris: BarisPilihan[], i: number): BarisPilihan[] {
  if (i <= 0 || i >= baris.length) return baris
  const hasil = [...baris]
  ;[hasil[i - 1], hasil[i]] = [hasil[i], hasil[i - 1]]
  return hasil
}
