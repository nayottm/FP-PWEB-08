import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { parseId, parseTeksQuery } from '../lib/parse.js'
import { validasiMitra } from '../validators/mitra.js'
import * as mitra from '../services/mitra.service.js'

// /mitra  — CRUD mitra (brief §7).
//   Baca  : semua peran yang sudah login (mahasiswa butuh daftar mitra untuk formulir).
//   Tulis : hanya KOORDINATOR.
// Express 5 meneruskan error dari handler async ke errorHandler otomatis, tidak perlu try/catch.

const router = Router()
// Semua endpoint /mitra wajib membawa JWT valid; role dicek khusus untuk endpoint tulis.
router.use(authenticate)

// HARUS sebelum '/:id', kalau tidak "options" dianggap sebagai id.
router.get('/options', async (req, res) => {
    const tersedia = parseTeksQuery(req.query.tersedia, 'tersedia') === 'true'
    res.json(await mitra.opsiMitra({ tersedia }))
})

// Daftar mitra + cari q (nama/bidang/kota) & filter bidang (dipakai halaman /mitra).
router.get('/', async (req, res) => {
    res.json(
        await mitra.daftarMitra({
            q: parseTeksQuery(req.query.q, 'q'),
            bidang: parseTeksQuery(req.query.bidang, 'bidang'),
        }),
    )
})

// Detail satu mitra untuk halaman /mitra/:id/edit.
router.get('/:id', async (req, res) => {
    res.json(await mitra.ambilMitra(parseId(req.params.id, 'Mitra')))
})

// Tambah, ubah, dan hapus mitra hanya boleh dilakukan KOORDINATOR (peran lain → 403).
router.post('/', authorize('KOORDINATOR'), async (req, res) => {
    const dibuat = await mitra.buatMitra(validasiMitra(req.body))
    res.status(201).json(dibuat)
})

router.put('/:id', authorize('KOORDINATOR'), async (req, res) => {
    const id = parseId(req.params.id, 'Mitra')
    res.json(await mitra.ubahMitra(id, validasiMitra(req.body)))
})

router.delete('/:id', authorize('KOORDINATOR'), async (req, res) => {
    await mitra.hapusMitra(parseId(req.params.id, 'Mitra'))
    res.status(204).end()
})

export default router