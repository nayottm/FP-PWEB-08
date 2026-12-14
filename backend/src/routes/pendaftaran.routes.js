import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { parseId } from '../lib/parse.js'
import {
    validasiKeterangan,
    validasiListQuery,
    validasiLogbook,
    validasiMitraId,
    validasiMulai,
    validasiNilai,
    validasiPilihan,
} from '../validators/pendaftaran.js'
import * as pendaftaran from '../services/pendaftaran.service.js'
import * as aksi from '../services/aksi.service.js'
import * as logbook from '../services/logbook.service.js'

// /pendaftaran — daftar utama, detail, CRUD mahasiswa, aksi status (brief §7). Bagian B.
// Route hanya: cek peran (403) → validasi input (400) → panggil service. Aturan bisnis ada di service.
// Semua aksi menjawab detail pendaftaran terbaru, jadi frontend tidak perlu fetch ulang.

const router = Router()
router.use(authenticate)

const id = (req) => parseId(req.params.id, 'Pendaftaran')
const KOORDINATOR = authorize('KOORDINATOR')

// ── Daftar & detail (semua peran; isi dibatasi per peran di service) ──
router.get('/', async (req, res) => {
    res.json(await pendaftaran.daftarPendaftaran(validasiListQuery(req.query), req.user))
})

router.get('/:id', async (req, res) => {
    res.json(await pendaftaran.ambilDetail(id(req), req.user))
})

// ── Mahasiswa: buat, ubah pilihan, batalkan (hanya saat DIAJUKAN) ──
router.post('/', authorize('MAHASISWA'), async (req, res) => {
    res.status(201).json(await pendaftaran.buatPendaftaran(validasiPilihan(req.body), req.user))
})

router.put('/:id', authorize('MAHASISWA'), async (req, res) => {
    res.json(await pendaftaran.ubahPendaftaran(id(req), validasiPilihan(req.body), req.user))
})

router.delete('/:id', authorize('MAHASISWA'), async (req, res) => {
    res.json(await pendaftaran.batalkanPendaftaran(id(req), validasiKeterangan(req.body), req.user))
})

// ── Koordinator: aksi status ──
router.post('/:id/verifikasi', KOORDINATOR, async (req, res) => {
    res.json(await aksi.verifikasi(id(req), req.user))
})

router.post('/:id/tolak', KOORDINATOR, async (req, res) => {
    res.json(await aksi.tolakBerkas(id(req), validasiKeterangan(req.body), req.user))
})

router.post('/:id/terima', KOORDINATOR, async (req, res) => {
    res.json(await aksi.terima(id(req), validasiMitraId(req.body), req.user))
})

router.post('/:id/tolak-mitra', KOORDINATOR, async (req, res) => {
    res.json(await aksi.tolakMitra(id(req), validasiMitraId(req.body), validasiKeterangan(req.body), req.user))
})

router.post('/:id/mulai', KOORDINATOR, async (req, res) => {
    res.json(await aksi.mulai(id(req), validasiMulai(req.body), req.user))
})

router.post('/:id/batalkan-penempatan', KOORDINATOR, async (req, res) => {
    res.json(await aksi.batalkanPenempatan(id(req), validasiKeterangan(req.body), req.user))
})

// ── Logbook (mahasiswa) & nilai akhir (dosen) ──
router.post('/:id/logbook', authorize('MAHASISWA'), async (req, res) => {
    const { dibuat, data } = await logbook.kirimLogbook(id(req), validasiLogbook(req.body), req.user)
    res.status(dibuat ? 201 : 200).json(data)
})

router.post('/:id/selesai', authorize('DOSEN'), async (req, res) => {
    res.json(await logbook.selesai(id(req), validasiNilai(req.body), req.user))
})

export default router
