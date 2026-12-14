// Uji integrasi bagian B: login, pendaftaran, aturan bisnis R1–R3, transaksi, skenario uji 1–5.
// Membutuhkan database yang sudah migrate; seed dijalankan otomatis (data direset).
//   node --test --test-concurrency=1 tests/
// (concurrency=1 karena file tes A dan B sama-sama mereset database yang sama.)
// PERINGATAN: menjalankan seed = mengosongkan semua tabel di DATABASE_URL. Pakai database development.

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { filterPendaftaranByMitra } from '../src/lib/filters.js'
import { assertTransition } from '../src/lib/transisi.js'

let server, base
const token = {} // token per akun, diisi lewat POST /auth/login asli

const panggil = async (metode, path, { as = 'koordinator', body } = {}) => {
    const t = as ? token[as] : null
    const res = await fetch(base + path, {
        method: metode,
        headers: { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    })
    const teks = await res.text()
    return { status: res.status, body: teks ? JSON.parse(teks) : null }
}

/** Pendaftaran aktif (belum final) milik mahasiswa dengan email tertentu. */
const aktifMilik = (email) =>
    prisma.pendaftaran.findFirstOrThrow({
        where: { mahasiswa: { email }, status: { notIn: ['SELESAI', 'DITOLAK', 'DIBATALKAN'] } },
        include: { pilihan: { orderBy: { prioritas: 'asc' } } },
    })
const sisaKuota = async (id) => (await prisma.mitra.findUniqueOrThrow({ where: { id } })).sisaKuota
const jumlahLog = (pendaftaranId) => prisma.logAktivitas.count({ where: { pendaftaranId } })

before(async () => {
    execFileSync('node', ['prisma/seed.js'], { stdio: 'ignore' })
    server = app.listen(0)
    base = `http://localhost:${server.address().port}`
    for (const nama of ['koordinator', 'budi', 'citra', 'eka', 'fajar', 'indah', 'agus', 'sari']) {
        const r = await panggil('POST', '/auth/login', { as: null, body: { email: `${nama}@sikap.test`, password: 'password' } })
        assert.equal(r.status, 200, `login ${nama}`)
        token[nama] = r.body.token
    }
})

after(async () => {
    server.close()
    await prisma.$disconnect()
})

// ───────────── Login ─────────────

test('POST /auth/login: sukses → { token, user }; salah → 401; kosong → 400', async () => {
    const ok = await panggil('POST', '/auth/login', { as: null, body: { email: ' Budi@SIKAP.test ', password: 'password' } })
    assert.equal(ok.status, 200)
    assert.equal(typeof ok.body.token, 'string')
    assert.deepEqual(Object.keys(ok.body.user).sort(), ['email', 'id', 'nama', 'nrpNip', 'role'])
    assert.equal(ok.body.user.role, 'MAHASISWA')

    const salah = await panggil('POST', '/auth/login', { as: null, body: { email: 'budi@sikap.test', password: 'salah' } })
    assert.equal(salah.status, 401)
    assert.equal(salah.body.message, 'Email atau password salah')
    assert.equal((await panggil('POST', '/auth/login', { as: null, body: { email: 'tidak@ada.test', password: 'password' } })).status, 401)

    const kosong = await panggil('POST', '/auth/login', { as: null, body: {} })
    assert.equal(kosong.status, 400)
    assert.deepEqual(Object.keys(kosong.body.errors).sort(), ['email', 'password'])
})

// ───────────── R1: assertTransition ─────────────

test('assertTransition: tabel alur brief §4 (409 aturan, 403 peran)', () => {
    assert.doesNotThrow(() => assertTransition('DIAJUKAN', 'DIVERIFIKASI', 'KOORDINATOR'))
    assert.doesNotThrow(() => assertTransition('DIVERIFIKASI', 'DITERIMA', 'KOORDINATOR'))
    assert.doesNotThrow(() => assertTransition('BERJALAN', 'SELESAI', 'DOSEN'))
    assert.throws(() => assertTransition('DITERIMA', 'DITERIMA', 'KOORDINATOR'), { status: 409 }) // terima ulang
    assert.throws(() => assertTransition('DIAJUKAN', 'DITERIMA', 'KOORDINATOR'), { status: 409 }) // lompat status
    assert.throws(() => assertTransition('SELESAI', 'BERJALAN', 'DOSEN'), { status: 409 }) //        final
    assert.throws(() => assertTransition('DIVERIFIKASI', 'DIBATALKAN', 'MAHASISWA'), { status: 409 }) // batal setelah diverifikasi
    assert.throws(() => assertTransition('DIAJUKAN', 'DIVERIFIKASI', 'MAHASISWA'), { status: 403 }) // peran salah
})

// ───────────── Daftar & detail ─────────────

test('GET /pendaftaran: pagination, cari, filter, sort, hak lihat per peran', async () => {
    const hal1 = await panggil('GET', '/pendaftaran?limit=10')
    assert.equal(hal1.status, 200)
    assert.equal(hal1.body.total, 25)
    assert.equal(hal1.body.totalPages, 3)
    assert.equal(hal1.body.data.length, 10)
    assert.deepEqual(Object.keys(hal1.body.data[0]).sort(), ['createdAt', 'id', 'jumlahPilihan', 'mahasiswa', 'mitraDiterima', 'status'])
    const hal3 = await panggil('GET', '/pendaftaran?limit=10&page=3')
    assert.equal(hal3.body.data.length, 5)
    // tidak ada baris dobel / hilang di antara halaman
    const semua = []
    for (let page = 1; page <= 3; page++) semua.push(...(await panggil('GET', `/pendaftaran?limit=10&page=${page}`)).body.data.map((p) => p.id))
    assert.equal(new Set(semua).size, 25)

    assert.equal((await panggil('GET', '/pendaftaran?q=budi')).body.total, 3)
    assert.equal((await panggil('GET', '/pendaftaran?q=5027259001')).body.total, 3) // NRP Budi
    assert.equal((await panggil('GET', '/pendaftaran?status=DIVERIFIKASI')).body.total, 3)

    // Skenario 6 dari sisi B: filter mitra di tabel = fungsi yang sama dengan dashboard A
    for (const mitraId of [1, 3, 4, 5]) {
        const r = await panggil('GET', `/pendaftaran?mitraId=${mitraId}&limit=50`)
        const dash = await panggil('GET', `/dashboard/ringkasan?mitraId=${mitraId}`)
        assert.equal(r.body.total, await prisma.pendaftaran.count({ where: filterPendaftaranByMitra({ mitraId }) }))
        assert.equal(r.body.total, dash.body.total, `mitra ${mitraId}`)
    }

    const nama = (await panggil('GET', '/pendaftaran?sort=nama&order=asc&limit=50')).body.data.map((p) => p.mahasiswa.nama)
    assert.deepEqual(nama, [...nama].sort((a, b) => a.localeCompare(b)))

    const milikBudi = await panggil('GET', '/pendaftaran', { as: 'budi' })
    assert.equal(milikBudi.body.total, 3)
    assert.ok(milikBudi.body.data.every((p) => p.mahasiswa.nama === 'Budi Santoso'))
    const bimbinganAgus = await panggil('GET', '/pendaftaran', { as: 'agus' })
    assert.equal(bimbinganAgus.body.total, 2) // Joko (SELESAI) + Indah (BERJALAN)

    const salah = await panggil('GET', '/pendaftaran?status=XYZ&sort=gaji&limit=500')
    assert.equal(salah.status, 400)
    assert.deepEqual(Object.keys(salah.body.errors).sort(), ['limit', 'sort', 'status'])
})

test('GET /pendaftaran/:id: detail lengkap, 403 milik orang lain, 404', async () => {
    const budi = await aktifMilik('budi@sikap.test')
    const r = await panggil('GET', `/pendaftaran/${budi.id}`)
    assert.equal(r.status, 200)
    assert.equal(r.body.pilihan.length, 2)
    assert.deepEqual(r.body.pilihan.map((p) => p.prioritas), [1, 2])
    assert.ok('sisaKuota' in r.body.pilihan[0].mitra)
    assert.equal(r.body.log[0].aksi, 'VERIFIKASI') // terbaru di atas
    assert.ok(r.body.log[0].user.nama)

    assert.equal((await panggil('GET', `/pendaftaran/${budi.id}`, { as: 'citra' })).status, 403)
    assert.equal((await panggil('GET', '/pendaftaran/9999')).status, 404)
    assert.equal((await panggil('GET', '/pendaftaran/abc')).status, 404)
    assert.equal((await panggil('GET', '/pendaftaran', { as: null })).status, 401)
})

// ───────────── Skenario 1–5 ─────────────

test('skenario 1 (positif): Budi diterima di Mitra A → DITERIMA, kuota A −1, pilihan B GUGUR, log tercatat', async () => {
    const budi = await aktifMilik('budi@sikap.test')
    const [A, B] = budi.pilihan.map((p) => p.mitraId) // 1 dan 4
    const kuotaA = await sisaKuota(A)
    const kuotaB = await sisaKuota(B)
    const log = await jumlahLog(budi.id)

    const r = await panggil('POST', `/pendaftaran/${budi.id}/terima`, { body: { mitraId: A } })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'DITERIMA')
    assert.equal(r.body.mitraDiterima.id, A)
    assert.deepEqual(r.body.pilihan.map((p) => p.status), ['DITERIMA', 'GUGUR'])
    assert.equal(r.body.log[0].aksi, 'TERIMA')

    // data benar-benar tersimpan
    assert.equal(await sisaKuota(A), kuotaA - 1)
    assert.equal(await sisaKuota(B), kuotaB)
    assert.equal(await jumlahLog(budi.id), log + 1)
})

test('skenario 3 (negatif, ganda): terima ulang Budi / terima di B → 409, kuota A & B tetap', async () => {
    const budi = await prisma.pendaftaran.findFirstOrThrow({ where: { mahasiswa: { email: 'budi@sikap.test' }, status: 'DITERIMA' } })
    const kuota = { 1: await sisaKuota(1), 4: await sisaKuota(4) }
    const log = await jumlahLog(budi.id)

    const ulang = await panggil('POST', `/pendaftaran/${budi.id}/terima`, { body: { mitraId: 1 } })
    assert.equal(ulang.status, 409)
    const diB = await panggil('POST', `/pendaftaran/${budi.id}/terima`, { body: { mitraId: 4 } })
    assert.equal(diB.status, 409)

    assert.equal(await sisaKuota(1), kuota[1])
    assert.equal(await sisaKuota(4), kuota[4])
    assert.equal(await jumlahLog(budi.id), log)
})

test('skenario 2 (negatif, kuota): terima Citra di mitra kuota 0 → 409 "Kuota penuh", tidak ada yang berubah (rollback)', async () => {
    const citra = await aktifMilik('citra@sikap.test')
    const mitraPenuh = citra.pilihan.find((p) => p.mitraId === 3)
    assert.ok(mitraPenuh, 'seed: Citra memilih mitra 3 (kuota 0)')
    const sebelum = { kuota3: await sisaKuota(3), kuota2: await sisaKuota(2), log: await jumlahLog(citra.id) }

    const r = await panggil('POST', `/pendaftaran/${citra.id}/terima`, { body: { mitraId: 3 } })
    assert.equal(r.status, 409)
    assert.equal(r.body.message, 'Kuota penuh')

    // Langkah 1 transaksi (status → DITERIMA) sudah jalan sebelum langkah 2 gagal: harus ikut dibatalkan.
    const sesudah = await aktifMilik('citra@sikap.test')
    assert.equal(sesudah.status, 'DIVERIFIKASI')
    assert.equal(sesudah.mitraDiterimaId, null)
    assert.deepEqual(sesudah.pilihan.map((p) => p.status), ['MENUNGGU', 'MENUNGGU'])
    assert.equal(await sisaKuota(3), sebelum.kuota3)
    assert.equal(await sisaKuota(2), sebelum.kuota2)
    assert.equal(await jumlahLog(citra.id), sebelum.log)
})

test('R3: dua klik "terima" bersamaan → hanya satu berhasil, kuota berkurang tepat 1', async () => {
    const dimas = await aktifMilik('dimas@sikap.test') // pilihan: mitra 5 (kuota 1) dan 4
    const kuota5 = await sisaKuota(5)
    assert.equal(kuota5, 1)

    const hasil = await Promise.all([
        panggil('POST', `/pendaftaran/${dimas.id}/terima`, { body: { mitraId: 5 } }),
        panggil('POST', `/pendaftaran/${dimas.id}/terima`, { body: { mitraId: 5 } }),
        panggil('POST', `/pendaftaran/${dimas.id}/terima`, { body: { mitraId: 4 } }),
    ])
    const status = hasil.map((r) => r.status).sort()
    assert.equal(status.filter((s) => s === 200).length, 1, `status: ${status}`)
    assert.ok(hasil.filter((r) => r.status !== 200).every((r) => r.status === 409))

    const akhir = await prisma.pendaftaran.findUniqueOrThrow({ where: { id: dimas.id }, include: { pilihan: true } })
    assert.equal(akhir.status, 'DITERIMA')
    assert.equal(akhir.pilihan.filter((p) => p.status === 'DITERIMA').length, 1)
    const turun = (kuota5 - (await sisaKuota(5))) + (2 - (await sisaKuota(4)))
    assert.equal(turun, 1)
    assert.equal(await prisma.logAktivitas.count({ where: { pendaftaranId: dimas.id, aksi: 'TERIMA' } }), 1)
})

test('skenario 4 (negatif, status): dosen memberi nilai saat logbook baru 5 → 409, tetap BERJALAN', async () => {
    const indah = await aktifMilik('indah@sikap.test')
    assert.equal(await prisma.logbook.count({ where: { pendaftaranId: indah.id, status: 'DISETUJUI' } }), 5)

    const r = await panggil('POST', `/pendaftaran/${indah.id}/selesai`, { as: 'agus', body: { nilai: 80 } })
    assert.equal(r.status, 409)
    assert.match(r.body.message, /^Minimal 8 logbook disetujui/)

    const sesudah = await prisma.pendaftaran.findUniqueOrThrow({ where: { id: indah.id } })
    assert.equal(sesudah.status, 'BERJALAN')
    assert.equal(sesudah.nilaiAkhir, null)

    assert.equal((await panggil('POST', `/pendaftaran/${indah.id}/selesai`, { as: 'sari', body: { nilai: 80 } })).status, 403) // bukan pembimbing
    assert.equal((await panggil('POST', `/pendaftaran/${indah.id}/selesai`, { as: 'agus', body: { nilai: 120 } })).status, 400)
})

test('skenario 5 (pembatalan): batalkan penempatan Budi → DIBATALKAN, kuota A +1, log tercatat', async () => {
    const budi = await prisma.pendaftaran.findFirstOrThrow({ where: { mahasiswa: { email: 'budi@sikap.test' }, status: 'DITERIMA' } })
    const kuotaA = await sisaKuota(budi.mitraDiterimaId)

    const r = await panggil('POST', `/pendaftaran/${budi.id}/batalkan-penempatan`, { body: { keterangan: 'Mengundurkan diri' } })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'DIBATALKAN')
    assert.equal(r.body.log[0].aksi, 'BATALKAN_PENEMPATAN')
    assert.equal(await sisaKuota(budi.mitraDiterimaId), kuotaA + 1)

    // final: dibatalkan lagi → 409, kuota tetap
    assert.equal((await panggil('POST', `/pendaftaran/${budi.id}/batalkan-penempatan`)).status, 409)
    assert.equal(await sisaKuota(budi.mitraDiterimaId), kuotaA + 1)
})

// ───────────── Alur mahasiswa ─────────────

test('mahasiswa: buat (R2 maks 3, satu aktif), ubah, batalkan hanya saat DIAJUKAN', async () => {
    // Budi sudah tidak punya pendaftaran aktif (penempatan dibatalkan di skenario 5).
    const empat = await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [{ mitraId: 1 }, { mitraId: 2 }, { mitraId: 4 }, { mitraId: 6 }] } })
    assert.equal(empat.status, 400)
    assert.equal(empat.body.errors.pilihan, 'Maksimal 3 pilihan mitra')
    assert.equal((await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [{ mitraId: 1 }, { mitraId: 1 }] } })).status, 400)
    assert.equal((await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [] } })).status, 400)
    const tidakAda = await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [{ mitraId: 999 }] } })
    assert.equal(tidakAda.status, 400)
    assert.ok(tidakAda.body.errors['pilihan.0.mitraId'])
    assert.equal((await panggil('POST', '/pendaftaran', { body: { pilihan: [{ mitraId: 1 }] } })).status, 403) // koordinator

    const baru = await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [{ mitraId: 6, prioritas: 1, posisi: 'Backend' }, { mitraId: 3, prioritas: 2 }] } })
    assert.equal(baru.status, 201)
    assert.equal(baru.body.status, 'DIAJUKAN')
    assert.equal(baru.body.pilihan[0].posisi, 'Backend')
    assert.equal(baru.body.log[0].aksi, 'DIBUAT')

    const dobel = await panggil('POST', '/pendaftaran', { as: 'budi', body: { pilihan: [{ mitraId: 1 }] } })
    assert.equal(dobel.status, 409) // R2: satu pendaftaran belum final

    const ubah = await panggil('PUT', `/pendaftaran/${baru.body.id}`, { as: 'budi', body: { pilihan: [{ mitraId: 2 }, { mitraId: 1 }, { mitraId: 6 }] } })
    assert.equal(ubah.status, 200)
    assert.deepEqual(ubah.body.pilihan.map((p) => p.mitra.id), [2, 1, 6])
    assert.equal((await panggil('PUT', `/pendaftaran/${baru.body.id}`, { as: 'citra', body: { pilihan: [{ mitraId: 1 }] } })).status, 403)

    const batal = await panggil('DELETE', `/pendaftaran/${baru.body.id}`, { as: 'budi' })
    assert.equal(batal.status, 200)
    assert.equal(batal.body.status, 'DIBATALKAN')
    assert.equal((await panggil('PUT', `/pendaftaran/${baru.body.id}`, { as: 'budi', body: { pilihan: [{ mitraId: 1 }] } })).status, 409)
    assert.equal((await panggil('DELETE', `/pendaftaran/${baru.body.id}`, { as: 'budi' })).status, 409)
})

test('mahasiswa tidak bisa membatalkan setelah diverifikasi (R1)', async () => {
    const citra = await aktifMilik('citra@sikap.test') // DIVERIFIKASI
    const r = await panggil('DELETE', `/pendaftaran/${citra.id}`, { as: 'citra' })
    assert.equal(r.status, 409)
    assert.equal((await aktifMilik('citra@sikap.test')).status, 'DIVERIFIKASI')
})

// ───────────── Aksi koordinator lain ─────────────

test('verifikasi, tolak per mitra sampai semua menolak → DITOLAK otomatis', async () => {
    const fajar = await aktifMilik('fajar@sikap.test') // DIAJUKAN, pilihan 2 & 6
    assert.equal((await panggil('POST', `/pendaftaran/${fajar.id}/verifikasi`, { as: 'budi' })).status, 403)
    assert.equal((await panggil('POST', `/pendaftaran/${fajar.id}/tolak-mitra`, { body: { mitraId: 2 } })).status, 409) // belum diverifikasi

    const v = await panggil('POST', `/pendaftaran/${fajar.id}/verifikasi`)
    assert.equal(v.status, 200)
    assert.equal(v.body.status, 'DIVERIFIKASI')
    assert.equal((await panggil('POST', `/pendaftaran/${fajar.id}/verifikasi`)).status, 409) // ganda

    const t1 = await panggil('POST', `/pendaftaran/${fajar.id}/tolak-mitra`, { body: { mitraId: 2 } })
    assert.equal(t1.body.status, 'DIVERIFIKASI')
    assert.equal(t1.body.log[0].aksi, 'TOLAK_MITRA')
    assert.equal((await panggil('POST', `/pendaftaran/${fajar.id}/tolak-mitra`, { body: { mitraId: 2 } })).status, 409) // sudah ditolak
    assert.equal((await panggil('POST', `/pendaftaran/${fajar.id}/tolak-mitra`, { body: { mitraId: 5 } })).status, 400) // bukan pilihannya

    const t2 = await panggil('POST', `/pendaftaran/${fajar.id}/tolak-mitra`, { body: { mitraId: 6 } })
    assert.equal(t2.body.status, 'DITOLAK')
    assert.equal(t2.body.log[0].aksi, 'TOLAK_SEMUA')
    assert.deepEqual(t2.body.pilihan.map((p) => p.status), ['DITOLAK', 'DITOLAK'])
})

test('tolak berkas: DIAJUKAN → DITOLAK dengan keterangan', async () => {
    const gita = await aktifMilik('gita@sikap.test')
    const r = await panggil('POST', `/pendaftaran/${gita.id}/tolak`, { body: { keterangan: 'KTM tidak terbaca' } })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'DITOLAK')
    assert.equal(r.body.log[0].keterangan, 'KTM tidak terbaca')
})

test('mulai: dosen + tanggal wajib valid → BERJALAN; GET /dosen/options', async () => {
    const dosen = await panggil('GET', '/dosen/options')
    assert.equal(dosen.status, 200)
    assert.equal(dosen.body.length, 3)
    assert.equal((await panggil('GET', '/dosen/options', { as: 'budi' })).status, 403)

    const hendra = await aktifMilik('hendra@sikap.test') // DITERIMA
    const salah = await panggil('POST', `/pendaftaran/${hendra.id}/mulai`, { body: { dosenId: 'x', tglMulai: '2026-02-31' } })
    assert.equal(salah.status, 400)
    assert.deepEqual(Object.keys(salah.body.errors).sort(), ['dosenId', 'tglMulai'])
    const bukanDosen = await panggil('POST', `/pendaftaran/${hendra.id}/mulai`, { body: { dosenId: 1, tglMulai: '2026-12-15' } })
    assert.equal(bukanDosen.status, 400)

    const sari = dosen.body.find((d) => d.nama === 'Sari Dewi')
    const r = await panggil('POST', `/pendaftaran/${hendra.id}/mulai`, { body: { dosenId: sari.id, tglMulai: '2026-12-15' } })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'BERJALAN')
    assert.equal(r.body.dosen.id, sari.id)
    assert.equal(r.body.tglMulai.slice(0, 10), '2026-12-15')
})

// ───────────── Logbook & nilai ─────────────

test('logbook: minggu sama 409, revisi boleh dikirim ulang, dosen setujui/revisi', async () => {
    const eka = await aktifMilik('eka@sikap.test') // minggu 1 DISETUJUI, 2 REVISI, 3 MENUNGGU; pembimbing Sari

    const dobel = await panggil('POST', `/pendaftaran/${eka.id}/logbook`, { as: 'eka', body: { mingguKe: 3, kegiatan: 'Lagi' } })
    assert.equal(dobel.status, 409)
    assert.ok(dobel.body.errors.mingguKe)

    const revisi = await panggil('POST', `/pendaftaran/${eka.id}/logbook`, { as: 'eka', body: { mingguKe: 2, kegiatan: 'Detail teknis ditambahkan' } })
    assert.equal(revisi.status, 200)
    assert.equal(revisi.body.logbook.find((l) => l.mingguKe === 2).status, 'MENUNGGU')

    const baru = await panggil('POST', `/pendaftaran/${eka.id}/logbook`, { as: 'eka', body: { mingguKe: 4, kegiatan: 'Membuat API' } })
    assert.equal(baru.status, 201)
    assert.equal((await panggil('POST', `/pendaftaran/${eka.id}/logbook`, { as: 'eka', body: { mingguKe: 0, kegiatan: '' } })).status, 400)
    assert.equal((await panggil('POST', `/pendaftaran/${eka.id}/logbook`, { as: 'budi', body: { mingguKe: 5, kegiatan: 'x' } })).status, 403)

    const l4 = baru.body.logbook.find((l) => l.mingguKe === 4)
    assert.equal((await panggil('PATCH', `/logbook/${l4.id}`, { as: 'agus', body: { status: 'DISETUJUI' } })).status, 403) // bukan pembimbing
    assert.equal((await panggil('PATCH', `/logbook/${l4.id}`, { as: 'sari', body: { status: 'REVISI' } })).status, 400) // revisi tanpa catatan
    const ok = await panggil('PATCH', `/logbook/${l4.id}`, { as: 'sari', body: { status: 'DISETUJUI' } })
    assert.equal(ok.status, 200)
    assert.equal(ok.body.logbook.find((l) => l.mingguKe === 4).status, 'DISETUJUI')
    assert.equal((await panggil('PATCH', `/logbook/${l4.id}`, { as: 'sari', body: { status: 'REVISI', catatanDosen: 'x' } })).status, 409) // sudah diperiksa
    assert.equal((await panggil('PATCH', '/logbook/99999', { as: 'sari', body: { status: 'DISETUJUI' } })).status, 404)
})

test('selesai: setelah 8 logbook disetujui → SELESAI dengan nilai; final setelahnya', async () => {
    const indah = await aktifMilik('indah@sikap.test') // 5 DISETUJUI, pembimbing Agus
    for (const mingguKe of [6, 7, 8]) {
        const kirim = await panggil('POST', `/pendaftaran/${indah.id}/logbook`, { as: 'indah', body: { mingguKe, kegiatan: `Minggu ${mingguKe}` } })
        assert.equal(kirim.status, 201)
        const l = kirim.body.logbook.find((x) => x.mingguKe === mingguKe)
        assert.equal((await panggil('PATCH', `/logbook/${l.id}`, { as: 'agus', body: { status: 'DISETUJUI' } })).status, 200)
    }

    const r = await panggil('POST', `/pendaftaran/${indah.id}/selesai`, { as: 'agus', body: { nilai: 88.5 } })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'SELESAI')
    assert.equal(r.body.nilaiAkhir, 88.5)
    assert.equal(r.body.log[0].aksi, 'SELESAI')

    assert.equal((await panggil('POST', `/pendaftaran/${indah.id}/selesai`, { as: 'agus', body: { nilai: 90 } })).status, 409)
    assert.equal((await panggil('POST', `/pendaftaran/${indah.id}/logbook`, { as: 'indah', body: { mingguKe: 9, kegiatan: 'x' } })).status, 409)
})
