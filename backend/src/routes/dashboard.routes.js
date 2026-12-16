import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { parseIdQuery, parseTeksQuery } from '../lib/parse.js'
import { ringkasan } from '../services/dashboard.service.js'

// GET /dashboard/ringkasan?mitraId=&bidang=   (khusus KOORDINATOR, dipanggil DashboardPage tiap 10 detik)
const router = Router()

// Urutan middleware: authenticate (401 jika belum login) → authorize('KOORDINATOR') (403 jika bukan koordinator).
router.get('/ringkasan', authenticate, authorize('KOORDINATOR'), async (req, res) => {
    res.json(
        await ringkasan({
            mitraId: parseIdQuery(req.query.mitraId, 'mitraId'),
            bidang: parseTeksQuery(req.query.bidang, 'bidang'),
        }),
    )
})

export default router