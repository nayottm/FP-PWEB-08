import bcrypt from 'bcryptjs'
import { prisma } from '../lib/prisma.js'
import { signToken } from '../lib/jwt.js'
import { unauthorized } from '../lib/httpError.js'

// POST /auth/login. Bagian B.
// Token dibuat dengan signToken milik A (lib/jwt.js): payload { sub: id, role }.
// Jawaban { token, user } sesuai LoginResponse di frontend/src/types/api.ts.

const SALAH = 'Email atau password salah' // pesan sama untuk email & password, supaya tidak membocorkan email terdaftar

export async function login({ email, password }) {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw unauthorized(SALAH)

    return {
        token: signToken(user),
        user: { id: user.id, nama: user.nama, email: user.email, role: user.role, nrpNip: user.nrpNip },
    }
}
