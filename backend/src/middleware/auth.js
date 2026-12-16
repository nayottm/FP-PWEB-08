import { verifyToken } from '../lib/jwt.js'
import { forbidden, unauthorized } from '../lib/httpError.js'

/** Wajib login. Mengisi req.user = { id, role }. Token salah/kedaluwarsa → 401 (frontend otomatis logout). */
export function authenticate(req, _res, next) {
    const header = req.headers.authorization ?? ''
    const [skema, token] = header.split(' ') // Format wajib: "Bearer <token>"
    if (skema !== 'Bearer' || !token) return next(unauthorized())
    try {
        req.user = verifyToken(token)
        next()
    } catch {
        next(unauthorized('Sesi tidak valid atau sudah berakhir, silakan login ulang'))
    }
}

/** Batasi per peran: authorize('KOORDINATOR'). Dipasang SETELAH authenticate. Peran tidak cocok → 403. */
export function authorize(...peran) {
    return (req, _res, next) => {
        if (!req.user || !peran.includes(req.user.role)) return next(forbidden())
        next()
    }
}