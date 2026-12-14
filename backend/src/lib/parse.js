import { HttpError, notFound } from './httpError.js'

/** Mengubah parameter URL (/mitra/:id) menjadi bilangan bulat positif; selain itu 404 (data tidak mungkin ada). */
export function parseId(nilai, namaData = 'Data') {
    if (!/^\d+$/.test(String(nilai))) throw notFound(`${namaData} tidak ditemukan`)
    const id = Number(nilai)
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) throw notFound(`${namaData} tidak ditemukan`)
    return id
}

/** Query opsional berupa bilangan bulat positif (mis. ?mitraId=3). Kosong → undefined, salah format → 400. */
export function parseIdQuery(nilai, field) {
    if (nilai === undefined || nilai === '') return undefined
    if (!/^\d+$/.test(String(nilai)) || Number(nilai) < 1 || Number(nilai) > 2147483647) {
        throw new HttpError(400, 'Parameter tidak valid', { [field]: `${field} harus bilangan bulat positif` })
    }
    return Number(nilai)
}

/** Query opsional berupa teks; spasi di tepi dibuang, kosong → undefined. Array (?q=a&q=b) ditolak. */
export function parseTeksQuery(nilai, field) {
    if (nilai === undefined) return undefined
    if (typeof nilai !== 'string') throw new HttpError(400, 'Parameter tidak valid', { [field]: `${field} harus berupa teks` })
    const bersih = nilai.trim()
    return bersih === '' ? undefined : bersih
}