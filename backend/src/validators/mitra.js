import { badRequest } from '../lib/httpError.js'

// Validasi body POST/PUT /mitra. Pesan per field dipakai langsung oleh formulir frontend (errors.nama, dst).
// Aturan sama dengan tiruan di frontend (src/mock/mockMitra.ts) supaya perilaku tidak berubah saat pindah ke backend asli.

const BATAS = { nama: 120, bidang: 80, kota: 80, kuota: 1000 }

/** @returns {{ nama: string, bidang: string, kota: string, kuota: number }} data bersih; melempar 400 bila salah. */
export function validasiMitra(body) {
    const errors = {}
    const data = {}

    for (const field of ['nama', 'bidang', 'kota']) {
        const nilai = body?.[field]
        const label = field[0].toUpperCase() + field.slice(1)
        if (typeof nilai !== 'string' || nilai.trim() === '') errors[field] = `${label} wajib diisi`
        else if (nilai.trim().length > BATAS[field]) errors[field] = `${label} maksimal ${BATAS[field]} karakter`
        else data[field] = nilai.trim().replace(/\s+/g, ' ')
    }

    const kuota = body?.kuota
    // Harus angka sungguhan: "5" (teks) dan null/kosong ditolak, bukan dianggap 0.
    if (typeof kuota !== 'number' || !Number.isInteger(kuota) || kuota < 0) errors.kuota = 'Kuota harus bilangan bulat ≥ 0'
    else if (kuota > BATAS.kuota) errors.kuota = `Kuota maksimal ${BATAS.kuota}`
    else data.kuota = kuota

    if (Object.keys(errors).length > 0) throw badRequest('Isian belum benar', errors)
    return data
}