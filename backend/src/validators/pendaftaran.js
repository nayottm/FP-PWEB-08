import { badRequest } from '../lib/httpError.js'
import { parseIdQuery, parseTeksQuery } from '../lib/parse.js'

// Validasi body & query untuk /auth, /pendaftaran, dan /logbook. Bagian B.
// Semua fungsi mengembalikan data bersih, atau melempar 400 { message, errors: { field: pesan } }
// yang langsung bisa ditampilkan di samping field oleh frontend.

const STATUS = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const SORT = ['createdAt', 'nama', 'nrp', 'status']
const MAKS_PILIHAN = 3 // R2: maksimal 3 pilihan mitra per pendaftaran
const MAKS_LIMIT = 50

const gagal = (errors, message = 'Isian belum benar') => {
    if (Object.keys(errors).length > 0) throw badRequest(message, errors)
}
const idPositif = (n) => Number.isInteger(n) && n >= 1 && n <= 2147483647
const teks = (v) => (typeof v === 'string' ? v.trim() : '')

/** POST /auth/login */
export function validasiLogin(body) {
    const email = teks(body?.email).toLowerCase()
    const password = typeof body?.password === 'string' ? body.password : ''
    const errors = {}
    if (!email) errors.email = 'Email wajib diisi'
    if (!password) errors.password = 'Password wajib diisi'
    gagal(errors)
    return { email, password }
}

/** GET /pendaftaran?q=&status=&mitraId=&sort=&order=&page=&limit= */
export function validasiListQuery(query) {
    const errors = {}
    const q = parseTeksQuery(query.q, 'q')
    const status = parseTeksQuery(query.status, 'status')
    const sort = parseTeksQuery(query.sort, 'sort') ?? 'createdAt'
    const order = parseTeksQuery(query.order, 'order') ?? 'desc'
    const mitraId = parseIdQuery(query.mitraId, 'mitraId')
    const page = parseIdQuery(query.page, 'page') ?? 1
    const limit = parseIdQuery(query.limit, 'limit') ?? 10

    if (status && !STATUS.includes(status)) errors.status = `Status harus salah satu dari ${STATUS.join(', ')}`
    if (!SORT.includes(sort)) errors.sort = `Sort harus salah satu dari ${SORT.join(', ')}`
    if (order !== 'asc' && order !== 'desc') errors.order = 'Order harus asc atau desc'
    if (limit > MAKS_LIMIT) errors.limit = `Limit maksimal ${MAKS_LIMIT}`
    gagal(errors, 'Parameter tidak valid')
    return { q, status, mitraId, sort, order, page, limit }
}

/**
 * Body POST /pendaftaran dan PUT /pendaftaran/:id
 *   { pilihan: [{ mitraId, prioritas?, posisi? }, ...] }  1–3 item, mitra tidak boleh sama.
 * prioritas boleh dikosongkan: diisi sesuai urutan (1, 2, 3).
 */
export function validasiPilihan(body) {
    const pilihan = body?.pilihan
    if (!Array.isArray(pilihan) || pilihan.length === 0) gagal({ pilihan: 'Pilih minimal 1 mitra' })
    if (pilihan.length > MAKS_PILIHAN) gagal({ pilihan: `Maksimal ${MAKS_PILIHAN} pilihan mitra` })

    const errors = {}
    const hasil = pilihan.map((p, i) => {
        const mitraId = p?.mitraId
        const prioritas = p?.prioritas ?? i + 1
        const posisi = p?.posisi == null ? null : teks(p.posisi) || null
        if (!idPositif(mitraId)) errors[`pilihan.${i}.mitraId`] = 'Pilih mitra'
        if (![1, 2, 3].includes(prioritas)) errors[`pilihan.${i}.prioritas`] = 'Prioritas harus 1, 2, atau 3'
        if (p?.posisi != null && typeof p.posisi !== 'string') errors[`pilihan.${i}.posisi`] = 'Posisi harus berupa teks'
        else if (posisi && posisi.length > 100) errors[`pilihan.${i}.posisi`] = 'Posisi maksimal 100 karakter'
        return { mitraId, prioritas, posisi }
    })
    gagal(errors)

    if (new Set(hasil.map((p) => p.mitraId)).size !== hasil.length) gagal({ pilihan: 'Mitra tidak boleh sama' })
    if (new Set(hasil.map((p) => p.prioritas)).size !== hasil.length) gagal({ pilihan: 'Prioritas tidak boleh sama' })
    return hasil
}

/** { keterangan? } untuk tolak berkas, batalkan, batalkan penempatan. */
export function validasiKeterangan(body) {
    const keterangan = body?.keterangan
    if (keterangan == null || keterangan === '') return null
    if (typeof keterangan !== 'string') gagal({ keterangan: 'Keterangan harus berupa teks' })
    if (keterangan.trim().length > 500) gagal({ keterangan: 'Keterangan maksimal 500 karakter' })
    return keterangan.trim() || null
}

/** { mitraId } untuk terima dan tolak-mitra. */
export function validasiMitraId(body) {
    if (!idPositif(body?.mitraId)) gagal({ mitraId: 'Pilih mitra' })
    return body.mitraId
}

/** { dosenId, tglMulai: "YYYY-MM-DD" } untuk aksi "Mulai". Keberadaan dosen dicek di service. */
export function validasiMulai(body) {
    const errors = {}
    if (!idPositif(body?.dosenId)) errors.dosenId = 'Pilih dosen pembimbing'
    const tgl = teks(body?.tglMulai)
    const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(tgl) ? new Date(`${tgl}T00:00:00.000Z`) : null
    // "2026-02-31" lolos regex tapi bergeser ke Maret; tolak dengan membandingkan balik.
    if (!tanggal || Number.isNaN(tanggal.getTime()) || tanggal.toISOString().slice(0, 10) !== tgl) {
        errors.tglMulai = 'Isi tanggal mulai (YYYY-MM-DD)'
    }
    gagal(errors)
    return { dosenId: body.dosenId, tglMulai: tanggal }
}

/** POST /pendaftaran/:id/logbook  { mingguKe, kegiatan } */
export function validasiLogbook(body) {
    const errors = {}
    const mingguKe = body?.mingguKe
    const kegiatan = teks(body?.kegiatan)
    if (!Number.isInteger(mingguKe) || mingguKe < 1 || mingguKe > 52) errors.mingguKe = 'Minggu ke- harus bilangan 1–52'
    if (!kegiatan) errors.kegiatan = 'Kegiatan wajib diisi'
    else if (kegiatan.length > 2000) errors.kegiatan = 'Kegiatan maksimal 2000 karakter'
    gagal(errors)
    return { mingguKe, kegiatan }
}

/** PATCH /logbook/:id  { status: 'DISETUJUI' | 'REVISI', catatanDosen? }  — REVISI wajib catatan. */
export function validasiReviewLogbook(body) {
    const status = body?.status
    const catatanDosen = teks(body?.catatanDosen) || null
    if (status !== 'DISETUJUI' && status !== 'REVISI') gagal({ status: 'Pilih setujui atau revisi' }, 'Status harus DISETUJUI atau REVISI')
    if (status === 'REVISI' && !catatanDosen) gagal({ catatanDosen: 'Tulis apa yang perlu diperbaiki' }, 'Catatan wajib diisi untuk revisi')
    if (catatanDosen && catatanDosen.length > 1000) gagal({ catatanDosen: 'Catatan maksimal 1000 karakter' })
    return { status, catatanDosen }
}

/** POST /pendaftaran/:id/selesai  { nilai }  0–100. */
export function validasiNilai(body) {
    const nilai = body?.nilai
    if (typeof nilai !== 'number' || !Number.isFinite(nilai) || nilai < 0 || nilai > 100) {
        gagal({ nilai: 'Isi angka 0–100' }, 'Nilai harus 0–100')
    }
    return nilai
}
