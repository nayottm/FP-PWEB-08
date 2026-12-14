import { Router } from 'express'
import { validasiLogin } from '../validators/pendaftaran.js'
import { login } from '../services/auth.service.js'

// POST /auth/login { email, password } → { token, user }. Satu-satunya endpoint tanpa token. Bagian B.
const router = Router()

router.post('/login', async (req, res) => {
    res.json(await login(validasiLogin(req.body)))
})

export default router
