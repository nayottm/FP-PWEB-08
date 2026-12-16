import { Prisma } from '@prisma/client'
import { HttpError } from '../lib/httpError.js'

// Format error seragam untuk SEMUA endpoint (brief §7):  { message, errors: { field: pesan } }
// Status: 400 validasi, 401 belum login, 403 peran, 404 tidak ada, 409 aturan bisnis, 500 bug server.

// Route tidak ditemukan → teruskan sebagai HttpError 404 agar format JSON tetap seragam.
export function notFoundHandler(req, _res, next) {
    next(new HttpError(404, `Endpoint ${req.method} ${req.path} tidak ada`))
}

// Express mengenali error handler dari jumlah parameternya (4). Jangan hapus `_next`.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
    const { status, message, errors } = terjemahkan(err)
    if (status >= 500) console.error(err)
    res.status(status).json({ message, errors })
}

// Ubah berbagai jenis error (HttpError, JSON rusak, error constraint Prisma/PostgreSQL) menjadi status HTTP yang tepat.
function terjemahkan(err) {
    if (err instanceof HttpError) return { status: err.status, message: err.message, errors: err.errors }

    // Body JSON rusak (express.json) atau terlalu besar.
    if (err?.type === 'entity.parse.failed') return { status: 400, message: 'Body request bukan JSON yang valid', errors: {} }
    if (err?.type === 'entity.too.large') return { status: 413, message: 'Body request terlalu besar', errors: {} }

    // Database menolak data. Ini lapis pertahanan terakhir (CHECK, unique, foreign key) — kode yang benar
    // seharusnya sudah menolak lebih dulu dengan pesan yang jelas.
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        switch (err.code) {
            case 'P2002':
                return { status: 409, message: 'Data sudah ada (melanggar aturan keunikan)', errors: {} }
            case 'P2003':
                return { status: 409, message: 'Data masih dipakai oleh data lain atau mengacu ke data yang tidak ada', errors: {} }
            case 'P2025':
                return { status: 404, message: 'Data tidak ditemukan', errors: {} }
            default:
                if (/check constraint|violates/i.test(err.message)) {
                    return { status: 409, message: 'Perubahan ditolak database karena melanggar aturan data', errors: {} }
                }
        }
    }
    if (/check constraint/i.test(err?.message ?? '')) {
        return { status: 409, message: 'Perubahan ditolak database karena melanggar aturan data', errors: {} }
    }

    return { status: 500, message: 'Terjadi kesalahan di server', errors: {} }
}