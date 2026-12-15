import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { conflict } from '../lib/httpError.js'

// Manajemen akun oleh KOORDINATOR: daftar pengguna & buat akun baru (MAHASISWA / DOSEN).
// passwordHash TIDAK PERNAH dikembalikan ke client.

const BCRYPT_ROUNDS = 10
const PILIH_USER = {
    id: true,
    nama: true,
    email: true,
    role: true,
    nrpNip: true,
    createdAt: true,
}

/** GET /users?q=&role= — cari di nama, email, atau NRP/NIP, filter opsional berdasarkan peran. */
export function daftarUser({ q, role } = {}) {
    const where = {
        AND: [
            role ? { role } : {},
            q
                ? {
                      OR: [
                          { nama: { contains: q, mode: 'insensitive' } },
                          { email: { contains: q, mode: 'insensitive' } },
                          { nrpNip: { contains: q, mode: 'insensitive' } },
                      ],
                  }
                : {},
        ],
    }

    return prisma.user.findMany({
        where,
        select: PILIH_USER,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    })
}

/** POST /users — buat akun MAHASISWA atau DOSEN baru. Email & NRP/NIP wajib unik (409). */
export async function buatUser({ nama, role, nrpNip, email, password }) {
    const ada = await prisma.user.findMany({
        where: { OR: [{ email }, { nrpNip }] },
        select: { email: true, nrpNip: true },
    })
    if (ada.length > 0) {
        const errors = {}
        const labelId = role === 'DOSEN' ? 'NIP' : 'NRP'
        if (ada.some((u) => u.email === email)) errors.email = 'Email sudah terdaftar'
        if (ada.some((u) => u.nrpNip === nrpNip)) errors.nrpNip = `${labelId} sudah terdaftar`
        throw conflict('Akun sudah terdaftar', errors)
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    try {
        return await prisma.user.create({
            data: { nama, role, nrpNip, email, passwordHash },
            select: PILIH_USER,
        })
    } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
            const target = Array.isArray(e.meta?.target) ? e.meta.target : []
            const errors = {}
            const labelId = role === 'DOSEN' ? 'NIP' : 'NRP'
            if (target.includes('email')) errors.email = 'Email sudah terdaftar'
            if (target.includes('nrpNip')) errors.nrpNip = `${labelId} sudah terdaftar`
            throw conflict('Akun sudah terdaftar', errors)
        }
        throw e
    }
}
