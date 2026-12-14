import jwt from 'jsonwebtoken'
import { config } from '../config.js'

// Format token (disepakati dengan B, yang membuat POST /auth/login):
//   payload: { sub: "<id user sebagai teks>", role: "MAHASISWA" | "KOORDINATOR" | "DOSEN" }
//   header : Authorization: Bearer <token>

export function signToken(user) {
    return jwt.sign({ role: user.role }, config.jwtSecret, {
        subject: String(user.id),
        expiresIn: config.jwtExpiresIn,
    })
}

export function verifyToken(token) {
    const payload = jwt.verify(token, config.jwtSecret)
    return { id: Number(payload.sub), role: payload.role }
}