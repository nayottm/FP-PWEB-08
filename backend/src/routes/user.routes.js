import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { validasiBuatUser, validasiDaftarUserQuery } from '../validators/user.js'
import * as user from '../services/user.service.js'

// /users — daftar akun & buat akun baru (MAHASISWA / DOSEN). Khusus KOORDINATOR.
const router = Router()
router.use(authenticate, authorize('KOORDINATOR'))

router.get('/', async (req, res) => {
    res.json(await user.daftarUser(validasiDaftarUserQuery(req.query)))
})

router.post('/', async (req, res) => {
    const dibuat = await user.buatUser(validasiBuatUser(req.body))
    res.status(201).json(dibuat)
})

export default router
