import { Router } from 'express'
import mitraRoutes from './mitra.routes.js'
import dashboardRoutes from './dashboard.routes.js'

// Satu tempat mendaftarkan semua route. Anggota B menambahkan baris untuk /auth dan /pendaftaran di sini:
//   import authRoutes from './auth.routes.js'
//   router.use('/auth', authRoutes)
const router = Router()

router.get('/health', (_req, res) => res.json({ status: 'ok' }))
router.use('/mitra', mitraRoutes)
router.use('/dashboard', dashboardRoutes)

export default router