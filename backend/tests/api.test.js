// Uji integrasi bagian A. Membutuhkan database yang sudah migrate; seed dijalankan otomatis (data direset).
//   npm test
// PERINGATAN: menjalankan seed = mengosongkan semua tabel di DATABASE_URL. Pakai database development.

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { signToken } from '../src/lib/jwt.js'
import { filterPendaftaranByMitra } from '../src/lib/filters.js'

let server, base, koordinator, mahasiswa

const panggil = async (metode, path, { token = koordinator, body } = {}) => {
    const res = await fetch(base + path, {
        method: metode,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    })
    const teks = await res.text()
    return { status: res.status, body: teks ? JSON.parse(teks) : null }
}

before(async () => {
    execFileSync('node', ['prisma/seed.js'], { stdio: 'ignore' })
    server = app.listen(0)
    base = `http://localhost:${server.address().port}`
    koordinator = signToken(await prisma.user.findUniqueOrThrow({ where: { email: 'koordinator@sikap.test' } }))
    mahasiswa = signToken(await prisma.user.findUniqueOrThrow({ where: { email: 'budi@sikap.test' } }))
})

after(async () => {
    server.close()
    await prisma.$disconnect()
})

// ───────────── Auth & format error ─────────────

test('tanpa token → 401, peran salah → 403, format error seragam', async () => {
    const a = await panggil('GET', '/mitra', { token: null })
    assert.equal(a.status, 401)
    assert.equal(typeof a.body.message, 'string')
    assert.deepEqual(a.body.errors, {})

    assert.equal((await panggil('POST', '/mitra', { token: mahasiswa, body: {} })).status, 403)
    assert.equal((await panggil('GET', '/dashboard/ringkasan', { token: mahasiswa })).status, 403)
    assert.equal((await panggil('GET', '/mitra', { token: 'bukan.token.valid' })).status, 401)
    assert.equal((await panggil('GET', '/tidak-ada')).status, 404)
})

// ───────────── Mitra ─────────────

test('GET /mitra/options: semua peran, kolom ringkas, mitra penuh ikut', async () => {
    const r = await panggil('GET', '/mitra/options', { token: mahasiswa })
    assert.equal(r.status, 200)
    assert.equal(r.body.length, 6)
    assert.deepEqual(Object.keys(r.body[0]).sort(), ['bidang', 'id', 'kota', 'nama', 'sisaKuota'])
    assert.ok(r.body.some((m) => m.sisaKuota === 0))

    const tersedia = await panggil('GET', '/mitra/options?tersedia=true')
    assert.ok(tersedia.body.every((m) => m.sisaKuota > 0))
    assert.equal(tersedia.body.length, 5)
})

test('GET /mitra: cari q, filter bidang, detail, 404', async () => {
    const semua = await panggil('GET', '/mitra')
    assert.equal(semua.body.length, 6)
    assert.deepEqual(Object.keys(semua.body[0]).sort(), ['bidang', 'id', 'kota', 'kuota', 'nama', 'sisaKuota'])

    assert.deepEqual((await panggil('GET', '/mitra?q=SURABAYA')).body.map((m) => m.id).sort(), [1, 5])
    assert.equal((await panggil('GET', '/mitra?bidang=Pengembangan%20Web')).body.length, 2)
    assert.equal((await panggil('GET', '/mitra/3')).body.kuota, 0)
    assert.equal((await panggil('GET', '/mitra/999')).status, 404)
    assert.equal((await panggil('GET', '/mitra/abc')).status, 404)
})

test('POST /mitra: validasi per field (400) lalu sukses (201, sisaKuota = kuota)', async () => {
    const salah = await panggil('POST', '/mitra', { body: { nama: '  ', bidang: 'X', kuota: '5' } })
    assert.equal(salah.status, 400)
    assert.deepEqual(Object.keys(salah.body.errors).sort(), ['kota', 'kuota', 'nama'])
    assert.equal((await panggil('POST', '/mitra', { body: { nama: 'A', bidang: 'B', kota: 'C', kuota: -1 } })).status, 400)
    assert.equal((await panggil('POST', '/mitra', { body: { nama: 'A', bidang: 'B', kota: 'C', kuota: 1.5 } })).status, 400)

    const ok = await panggil('POST', '/mitra', { body: { nama: '  PT   Baru  ', bidang: 'AI', kota: 'Surabaya', kuota: 4 } })
    assert.equal(ok.status, 201)
    assert.equal(ok.body.nama, 'PT Baru')
    assert.equal(ok.body.sisaKuota, 4)
})

test('PUT /mitra/:id: kuota tidak boleh di bawah yang terisi; sisaKuota ikut menyesuaikan', async () => {
    // Mitra 4: kuota 4, sisa 2 → terisi 2
    const kecil = await panggil('PUT', '/mitra/4', { body: { nama: 'Lintas Awan', bidang: 'Cloud & DevOps', kota: 'Bandung', kuota: 1 } })
    assert.equal(kecil.status, 409)
    assert.equal(kecil.body.errors.kuota, 'Minimal 2')

    const naik = await panggil('PUT', '/mitra/4', { body: { nama: 'Lintas Awan', bidang: 'Cloud & DevOps', kota: 'Bandung', kuota: 6 } })
    assert.equal(naik.status, 200)
    assert.equal(naik.body.kuota, 6)
    assert.equal(naik.body.sisaKuota, 4)

    const turun = await panggil('PUT', '/mitra/4', { body: { nama: 'Lintas Awan', bidang: 'Cloud & DevOps', kota: 'Bandung', kuota: 2 } })
    assert.equal(turun.body.sisaKuota, 0) // tepat sama dengan yang terisi → boleh, sisa 0

    assert.equal((await panggil('PUT', '/mitra/999', { body: { nama: 'A', bidang: 'B', kota: 'C', kuota: 1 } })).status, 404)
})

test('PUT bersamaan dengan "terima": sisaKuota tidak pernah salah hitung (UPDATE atomik)', async () => {
    // Meniru transaksi B: kurangi sisaKuota mitra 5 (kuota 1, sisa 1) → terisi 1.
    await prisma.mitra.update({ where: { id: 5 }, data: { sisaKuota: { decrement: 1 } } })
    const naik = await panggil('PUT', '/mitra/5', { body: { nama: 'Garuda Siber Nusantara', bidang: 'Keamanan Siber', kota: 'Surabaya', kuota: 3 } })
    assert.equal(naik.body.sisaKuota, 2) // 3 - 1 terisi
    const bawah = await panggil('PUT', '/mitra/5', { body: { nama: 'Garuda Siber Nusantara', bidang: 'Keamanan Siber', kota: 'Surabaya', kuota: 0 } })
    assert.equal(bawah.status, 409)
})

test('DELETE /mitra/:id: dipakai → 409, belum dipakai → 204, lalu 404', async () => {
    assert.equal((await panggil('DELETE', '/mitra/1')).status, 409)
    assert.equal((await panggil('DELETE', '/mitra/3')).status, 409) // dipilih Citra & Kartika
    const baru = await panggil('POST', '/mitra', { body: { nama: 'Sementara', bidang: 'X', kota: 'Y', kuota: 1 } })
    assert.equal((await panggil('DELETE', `/mitra/${baru.body.id}`)).status, 204)
    assert.equal((await panggil('DELETE', `/mitra/${baru.body.id}`)).status, 404)
})

// ───────────── Dashboard ─────────────

test('dashboard tanpa filter: angka dari database', async () => {
    const r = await panggil('GET', '/dashboard/ringkasan')
    assert.equal(r.status, 200)
    assert.equal(r.body.total, 25)
    assert.deepEqual(r.body.perStatus, { DIAJUKAN: 2, DIVERIFIKASI: 3, DITERIMA: 1, BERJALAN: 2, SELESAI: 2, DITOLAK: 9, DIBATALKAN: 6 })
    assert.equal(Object.values(r.body.perStatus).reduce((a, b) => a + b, 0), r.body.total)
    assert.ok(r.body.kuotaMitra.length >= 6)
    assert.equal(r.body.aktivitasTerbaru.length, 10)
    const waktu = r.body.aktivitasTerbaru.map((a) => a.createdAt)
    assert.deepEqual(waktu, [...waktu].sort().reverse())
    assert.ok(Date.parse(r.body.waktu))
    const a = r.body.aktivitasTerbaru[0]
    assert.deepEqual(Object.keys(a).sort(), ['aksi', 'createdAt', 'id', 'keterangan', 'mahasiswa', 'pendaftaranId', 'statusDari', 'statusKe', 'user'])
})

test('logbook tertinggal: Indah (logbook terakhir 11 hari lalu) ada, Eka (2 hari lalu) tidak', async () => {
    const r = await panggil('GET', '/dashboard/ringkasan')
    const nama = r.body.logbookTertinggal.map((x) => x.mahasiswa.nama)
    assert.deepEqual(nama, ['Indah Permata'])
    assert.equal(r.body.logbookTertinggal[0].hari, 11)
    assert.equal(r.body.logbookTertinggal[0].mitra.nama, 'PT Nusantara Digital')
})

test('skenario 6: dashboard dengan filter = jumlah hasil filter yang sama di tabel pendaftaran', async () => {
    for (const kriteria of [{ mitraId: 1 }, { mitraId: 5 }, { mitraId: 3 }, { bidang: 'Pengembangan Web' }, { mitraId: 4, bidang: 'Cloud & DevOps' }, { mitraId: 4, bidang: 'Keamanan Siber' }]) {
        const qs = new URLSearchParams(Object.fromEntries(Object.entries(kriteria).map(([k, v]) => [k, String(v)])))
        const dash = await panggil('GET', `/dashboard/ringkasan?${qs}`)
        const jumlahTabel = await prisma.pendaftaran.count({ where: filterPendaftaranByMitra(kriteria) })
        assert.equal(dash.body.total, jumlahTabel, `total ${JSON.stringify(kriteria)}`)
        assert.equal(Object.values(dash.body.perStatus).reduce((a, b) => a + b, 0), jumlahTabel)
        // perStatus juga harus sama dengan hitungan per status langsung
        for (const [status, n] of Object.entries(dash.body.perStatus)) {
            assert.equal(n, await prisma.pendaftaran.count({ where: { AND: [filterPendaftaranByMitra(kriteria), { status }] } }))
        }
    }
    const dash = await panggil('GET', '/dashboard/ringkasan?mitraId=5')
    assert.deepEqual(dash.body.kuotaMitra.map((m) => m.id), [5])
    assert.equal((await panggil('GET', '/dashboard/ringkasan?mitraId=4&bidang=Keamanan%20Siber')).body.total, 0)
})

test('dashboard: parameter salah → 400', async () => {
    const r = await panggil('GET', '/dashboard/ringkasan?mitraId=abc')
    assert.equal(r.status, 400)
    assert.ok(r.body.errors.mitraId)
    assert.equal((await panggil('GET', '/dashboard/ringkasan?mitraId=-1')).status, 400)
})

// ───────────── Penjaga di database ─────────────

test('database menolak data yang melanggar anti-tujuan (CHECK / partial unique)', async () => {
    const gagal = async (fn) => assert.rejects(fn, undefined)

    // kuota minus
    await gagal(() => prisma.mitra.update({ where: { id: 1 }, data: { sisaKuota: -1 } }))
    // sisaKuota melebihi kuota
    await gagal(() => prisma.mitra.update({ where: { id: 1 }, data: { sisaKuota: 99 } }))
    // satu mahasiswa dua pendaftaran aktif (Budi sudah punya DIVERIFIKASI)
    await gagal(() => prisma.pendaftaran.create({ data: { mahasiswaId: 5, status: 'DIAJUKAN' } }))
    // pilihan ke-4
    const budi = await prisma.pendaftaran.findFirstOrThrow({ where: { mahasiswaId: 5, status: 'DIVERIFIKASI' } })
    await gagal(() => prisma.pilihanMitra.create({ data: { pendaftaranId: budi.id, mitraId: 2, prioritas: 4 } }))
    // dua pilihan DITERIMA di satu pendaftaran
    await prisma.pilihanMitra.updateMany({ where: { pendaftaranId: budi.id, prioritas: 1 }, data: { status: 'DITERIMA' } })
    await gagal(() => prisma.pilihanMitra.updateMany({ where: { pendaftaranId: budi.id, prioritas: 2 }, data: { status: 'DITERIMA' } }))
    // BERJALAN tanpa dosen
    await gagal(() => prisma.pendaftaran.update({ where: { id: budi.id }, data: { status: 'BERJALAN' } }))
    // log aktivitas tidak boleh diubah
    await gagal(() => prisma.logAktivitas.updateMany({ where: {}, data: { aksi: 'X' } }))
})

test('errorHandler menerjemahkan penolakan database menjadi 409, bukan 500', async () => {
    const { errorHandler } = await import('../src/middleware/error.js')
    let hasil
    const res = { status(s) { hasil = { status: s }; return this }, json(b) { hasil.body = b } }
    try {
        await prisma.mitra.update({ where: { id: 1 }, data: { sisaKuota: -1 } })
    } catch (e) {
        errorHandler(e, null, res, null)
    }
    assert.equal(hasil.status, 409)
})