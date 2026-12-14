import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { conflict, forbidden, notFound } from '../lib/httpError.js'
import { assertTransition } from '../lib/transisi.js'
import { ambilUntukAksi, detail, tulisLog, ubahStatus } from './pendaftaran.service.js'

// Logbook mingguan (mahasiswa), periksa logbook & nilai akhir (dosen pembimbing). Bagian B.
// Perilaku mengikuti mock bagian D (frontend/src/mock/mockLogbook.ts) supaya halaman tidak perlu diubah.

export const MIN_LOGBOOK_DISETUJUI = 8 // R2: SELESAI butuh minimal 8 logbook DISETUJUI

/**
 * POST /pendaftaran/:id/logbook { mingguKe, kegiatan } — mahasiswa pemilik, saat BERJALAN.
 * R3: minggu yang sama tidak bisa dikirim dua kali (409). Pengecualian: logbook yang diminta REVISI
 * boleh dikirim ulang di minggu yang sama, lalu kembali MENUNGGU diperiksa dosen.
 * @returns {{ dibuat: boolean, data: object }} dibuat = baris baru (201) atau kiriman ulang revisi (200)
 */
export async function kirimLogbook(id, { mingguKe, kegiatan }, user) {
    const p = await ambilUntukAksi(id, user)
    if (p.mahasiswaId !== user.id) throw forbidden('Hanya mahasiswa pemilik yang mengisi logbook')
    assertTransition(p.status, 'BERJALAN', user.role)

    try {
        return await prisma.$transaction(async (tx) => {
            await ubahStatus(tx, id, 'BERJALAN', 'BERJALAN') // kunci: pastikan masih BERJALAN saat menyimpan

            const lama = await tx.logbook.findUnique({ where: { pendaftaranId_mingguKe: { pendaftaranId: id, mingguKe } } })
            if (lama && lama.status !== 'REVISI') {
                throw conflict(`Logbook minggu ke-${mingguKe} sudah dikirim`, { mingguKe: 'Minggu ini sudah diisi' })
            }
            if (lama) {
                // Kirim ulang revisi. createdAt diperbarui: dashboard "logbook tertinggal" menghitung dari kiriman terakhir.
                await tx.logbook.update({ where: { id: lama.id }, data: { kegiatan, status: 'MENUNGGU', createdAt: new Date() } })
            } else {
                await tx.logbook.create({ data: { pendaftaranId: id, mingguKe, kegiatan } })
            }
            return { dibuat: !lama, data: await detail(id, tx) }
        })
    } catch (e) {
        // Dua kiriman minggu yang sama bersamaan: unique(pendaftaranId, mingguKe) menolak yang kedua.
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
            throw conflict(`Logbook minggu ke-${mingguKe} sudah dikirim`, { mingguKe: 'Minggu ini sudah diisi' })
        }
        throw e
    }
}

/** PATCH /logbook/:id { status: DISETUJUI | REVISI, catatanDosen? } — dosen pembimbing, logbook MENUNGGU. */
export async function reviewLogbook(logbookId, { status, catatanDosen }, user) {
    const logbook = await prisma.logbook.findUnique({ where: { id: logbookId }, include: { pendaftaran: true } })
    if (!logbook) throw notFound('Logbook tidak ditemukan')
    if (logbook.pendaftaran.dosenId !== user.id) throw forbidden('Kamu bukan pembimbing mahasiswa ini')
    assertTransition(logbook.pendaftaran.status, 'BERJALAN', user.role)

    // Update bersyarat: hanya logbook yang masih MENUNGGU (dua klik "setujui" → yang kedua 409).
    const { count } = await prisma.logbook.updateMany({
        where: { id: logbookId, status: 'MENUNGGU' },
        data: { status, catatanDosen },
    })
    if (count !== 1) throw conflict(`Logbook minggu ke-${logbook.mingguKe} sudah ${logbook.status === 'MENUNGGU' ? 'diperiksa' : logbook.status}`)
    return detail(logbook.pendaftaranId)
}

/**
 * POST /pendaftaran/:id/selesai { nilai } — dosen pembimbing: BERJALAN → SELESAI.
 * R2: minimal 8 logbook DISETUJUI. Dihitung dari database DI DALAM transaksi setelah baris dikunci.
 */
export async function selesai(id, nilai, user) {
    const p = await ambilUntukAksi(id, user)
    if (p.dosenId !== user.id) throw forbidden('Hanya dosen pembimbing yang bisa memberi nilai')
    assertTransition(p.status, 'SELESAI', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'BERJALAN', 'BERJALAN') // kunci baris

        const disetujui = await tx.logbook.count({ where: { pendaftaranId: id, status: 'DISETUJUI' } })
        if (disetujui < MIN_LOGBOOK_DISETUJUI) {
            throw conflict(`Minimal ${MIN_LOGBOOK_DISETUJUI} logbook disetujui (baru ${disetujui})`)
        }

        await ubahStatus(tx, id, 'BERJALAN', 'SELESAI', { nilaiAkhir: nilai })
        await tulisLog(tx, { pendaftaranId: id, userId: user.id, aksi: 'SELESAI', statusDari: 'BERJALAN', statusKe: 'SELESAI', keterangan: `Nilai akhir ${nilai}` })
        return detail(id, tx)
    })
}
