import { Router } from 'express'
import mitraRoutes from './mitra.routes.js'
import dashboardRoutes from './dashboard.routes.js'
// Bagian B
import authRoutes from './auth.routes.js'
import pendaftaranRoutes from './pendaftaran.routes.js'
import logbookRoutes from './logbook.routes.js'
import dosenRoutes from './dosen.routes.js'
import userRoutes from './user.routes.js'

// Satu tempat mendaftarkan semua route. Anggota B menambahkan baris untuk /auth dan /pendaftaran di sini:
//   import authRoutes from './auth.routes.js'
//   router.use('/auth', authRoutes)
const router = Router()

router.get('/health', (_req, res) => res.json({ status: 'ok' }))
router.use('/mitra', mitraRoutes)
router.use('/dashboard', dashboardRoutes)
// Bagian B
router.use('/auth', authRoutes)
router.use('/pendaftaran', pendaftaranRoutes)
router.use('/logbook', logbookRoutes)
router.use('/dosen', dosenRoutes)
router.use('/users', userRoutes)

export default router