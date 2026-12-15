// Uji integrasi manajemen akun oleh KOORDINATOR: GET /users & POST /users (MAHASISWA & DOSEN).
// Jalankan: node --test --test-concurrency=1 tests/users.test.js

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

let server, base
const token = {}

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

before(async () => {
    execFileSync('node', ['prisma/seed.js'], { stdio: 'ignore' })
    server = app.listen(0)
    base = `http://localhost:${server.address().port}`
    for (const nama of ['koordinator', 'budi', 'agus']) {
        const r = await panggil('POST', '/auth/login', { as: null, body: { email: `${nama}@sikap.test`, password: 'password' } })
        assert.equal(r.status, 200)
        token[nama] = r.body.token
    }
})

after(async () => {
    server.close()
    await prisma.$disconnect()
})

test('GET & POST /users: tanpa token → 401; mahasiswa & dosen → 403', async () => {
    assert.equal((await panggil('GET', '/users', { as: null })).status, 401)
    assert.equal((await panggil('POST', '/users', { as: null, body: {} })).status, 401)
    assert.equal((await panggil('GET', '/users', { as: 'budi' })).status, 403)
    assert.equal((await panggil('GET', '/users', { as: 'agus' })).status, 403)
    assert.equal((await panggil('POST', '/users', { as: 'budi', body: {} })).status, 403)
    assert.equal((await panggil('POST', '/users', { as: 'agus', body: {} })).status, 403)
})

test('GET /users: daftar tanpa passwordHash, cari q, filter role, parameter salah → 400', async () => {
    const semua = await panggil('GET', '/users')
    assert.equal(semua.status, 200)
    assert.equal(semua.body.length, 14)
    assert.ok(semua.body.every((u) => !('passwordHash' in u)))

    const dosen = await panggil('GET', '/users?role=DOSEN')
    assert.equal(dosen.status, 200)
    assert.equal(dosen.body.length, 3)
    assert.ok(dosen.body.every((u) => u.role === 'DOSEN'))

    const cari = await panggil('GET', '/users?q=budi')
    assert.equal(cari.status, 200)
    assert.equal(cari.body.length, 1)
    assert.equal(cari.body[0].email, 'budi@sikap.test')

    const salah = await panggil('GET', '/users?role=ADMIN')
    assert.equal(salah.status, 400)
    assert.ok(salah.body.errors.role)
})

test('POST /users: koordinator buat akun MAHASISWA & DOSEN (201) → langsung bisa login & muncul di /dosen/options', async () => {
    const mhs = await panggil('POST', '/users', {
        body: {
            nama: 'Raka Pratama',
            role: 'MAHASISWA',
            nrpNip: '5027259099',
            email: ' Raka@SIKAP.test ',
            password: 'password123',
        },
    })
    assert.equal(mhs.status, 201)
    assert.equal(mhs.body.role, 'MAHASISWA')
    assert.equal(mhs.body.email, 'raka@sikap.test')
    assert.ok(!('passwordHash' in mhs.body))

    const dsn = await panggil('POST', '/users', {
        body: {
            nama: 'Dr. Hendra Kusuma',
            role: 'DOSEN',
            nrpNip: '198501012010121009',
            email: 'hendra.dosen@sikap.test',
            password: 'password456',
        },
    })
    assert.equal(dsn.status, 201)
    assert.equal(dsn.body.role, 'DOSEN')

    // Akun baru langsung bisa dipakai login
    const loginMhs = await panggil('POST', '/auth/login', { as: null, body: { email: 'raka@sikap.test', password: 'password123' } })
    assert.equal(loginMhs.status, 200)
    assert.equal(loginMhs.body.user.role, 'MAHASISWA')

    const loginDsn = await panggil('POST', '/auth/login', { as: null, body: { email: 'hendra.dosen@sikap.test', password: 'password456' } })
    assert.equal(loginDsn.status, 200)
    assert.equal(loginDsn.body.user.role, 'DOSEN')

    // Dosen baru langsung muncul di dropdown /dosen/options
    const opsiDosen = await panggil('GET', '/dosen/options')
    assert.ok(opsiDosen.body.some((d) => d.id === dsn.body.id))
})

test('POST /users: tolak KOORDINATOR (400), input invalid (400), dan duplikat email/NRP (409)', async () => {
    const koor = await panggil('POST', '/users', {
        body: { nama: 'Admin Lain', role: 'KOORDINATOR', nrpNip: '199999999', email: 'koor2@sikap.test', password: 'password123' },
    })
    assert.equal(koor.status, 400)
    assert.ok(koor.body.errors.role)

    const kosong = await panggil('POST', '/users', {
        body: { nama: '', role: 'MAHASISWA', nrpNip: '12', email: 'bukan-email', password: '123' },
    })
    assert.equal(kosong.status, 400)
    assert.deepEqual(Object.keys(kosong.body.errors).sort(), ['email', 'nama', 'nrpNip', 'password'])

    const dup = await panggil('POST', '/users', {
        body: { nama: 'Duplikat', role: 'MAHASISWA', nrpNip: '5027259001', email: 'budi@sikap.test', password: 'password123' },
    })
    assert.equal(dup.status, 409)
    assert.deepEqual(Object.keys(dup.body.errors).sort(), ['email', 'nrpNip'])
})
