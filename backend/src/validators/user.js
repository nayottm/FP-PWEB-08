import { badRequest } from '../lib/httpError.js'
import { parseTeksQuery } from '../lib/parse.js'

// Validasi query & body untuk /users (manajemen akun oleh KOORDINATOR).
// Pesan per field dipakai langsung oleh formulir frontend.

const ROLE_FILTER = ['MAHASISWA', 'DOSEN', 'KOORDINATOR']
const ROLE_BUAT = ['MAHASISWA', 'DOSEN']

const teks = (v) => (typeof v === 'string' ? v.trim() : '')

/** GET /users?q=&role= */
export function validasiDaftarUserQuery(query) {
    const q = parseTeksQuery(query.q, 'q')
    const role = parseTeksQuery(query.role, 'role')
    if (role && !ROLE_FILTER.includes(role)) {
        throw badRequest('Parameter tidak valid', { role: `Peran harus salah satu dari ${ROLE_FILTER.join(', ')}` })
    }
    return { q, role }
}

/**
 * POST /users — hanya boleh membuat akun MAHASISWA atau DOSEN.
 * @returns {{ nama: string, role: 'MAHASISWA' | 'DOSEN', nrpNip: string, email: string, password: string }}
 */
export function validasiBuatUser(body) {
    const nama = teks(body?.nama).replace(/\s+/g, ' ')
    const role = teks(body?.role)
    const nrpNip = teks(body?.nrpNip)
    const email = teks(body?.email).toLowerCase()
    const password = typeof body?.password === 'string' ? body.password : ''
    const errors = {}

    if (!nama) errors.nama = 'Nama wajib diisi'
    else if (nama.length > 100) errors.nama = 'Nama maksimal 100 karakter'

    if (!ROLE_BUAT.includes(role)) errors.role = 'Peran harus MAHASISWA atau DOSEN'

    const labelId = role === 'DOSEN' ? 'NIP' : role === 'MAHASISWA' ? 'NRP' : 'NRP/NIP'
    if (!nrpNip) errors.nrpNip = `${labelId} wajib diisi`
    else if (nrpNip.length < 5 || nrpNip.length > 30) errors.nrpNip = `${labelId} harus 5–30 karakter`

    if (!email) errors.email = 'Email wajib diisi'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid'
    else if (email.length > 150) errors.email = 'Email maksimal 150 karakter'

    if (!password) errors.password = 'Password wajib diisi'
    else if (password.length < 6) errors.password = 'Password minimal 6 karakter'
    else if (password.length > 72) errors.password = 'Password maksimal 72 karakter'

    if (Object.keys(errors).length > 0) throw badRequest('Isian belum benar', errors)
    return { nama, role, nrpNip, email, password }
}
