import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { parseId } from '../lib/parse.js'
import { validasiReviewLogbook } from '../validators/pendaftaran.js'
import { reviewLogbook } from '../services/logbook.service.js'

// PATCH /logbook/:id { status: DISETUJUI | REVISI, catatanDosen? } — dosen pembimbing. Bagian B.
const router = Router()

router.patch('/:id', authenticate, authorize('DOSEN'), async (req, res) => {
    res.json(await reviewLogbook(parseId(req.params.id, 'Logbook'), validasiReviewLogbook(req.body), req.user))
})

export default router
