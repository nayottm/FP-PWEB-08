import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { opsiDosen } from '../services/pendaftaran.service.js'

// GET /dosen/options — dropdown dosen pembimbing untuk aksi "Mulai" (dipakai halaman detail C). Bagian B.
const router = Router()

router.get('/options', authenticate, authorize('KOORDINATOR'), async (_req, res) => {
    res.json(await opsiDosen())
})

export default router
