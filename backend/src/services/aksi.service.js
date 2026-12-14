import { prisma } from '../lib/prisma.js'
import { badRequest, conflict } from '../lib/httpError.js'
import { assertTransition } from '../lib/transisi.js'
import { ambilUntukAksi, detail, tulisLog, ubahStatus } from './pendaftaran.service.js'

// Aksi status oleh KOORDINATOR: verifikasi, tolak berkas, terima (transaksi utama), tolak per mitra,
// mulai, batalkan penempatan (transaksi kedua). Bagian B.
//
// Pola setiap aksi:
//   1. ambil pendaftaran + cek hak akses          (404 / 403)
//   2. assertTransition(dari, ke, peran)          (R1 → 409 / 403)
//   3. prisma.$transaction: update BERSYARAT + perubahan lain + tulis LogAktivitas
//      Satu langkah gagal → throw → Prisma ROLLBACK semua langkah sebelumnya.
//   4. kembalikan detail terbaru

/** POST /pendaftaran/:id/verifikasi — DIAJUKAN → DIVERIFIKASI */
export async function verifikasi(id, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'DIVERIFIKASI', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DIAJUKAN', 'DIVERIFIKASI')
        await tulisLog(tx, { pendaftaranId: id, userId: user.id, aksi: 'VERIFIKASI', statusDari: 'DIAJUKAN', statusKe: 'DIVERIFIKASI' })
        return detail(id, tx)
    })
}

/** POST /pendaftaran/:id/tolak — DIAJUKAN → DITOLAK (berkas tidak lengkap) */
export async function tolakBerkas(id, keterangan, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'DITOLAK', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DIAJUKAN', 'DITOLAK')
        await tulisLog(tx, { pendaftaranId: id, userId: user.id, aksi: 'TOLAK_BERKAS', statusDari: 'DIAJUKAN', statusKe: 'DITOLAK', keterangan })
        return detail(id, tx)
    })
}

/**
 * Pilihan mitra `mitraId` milik pendaftaran ini, atau 400 bila mitra itu tidak pernah dipilih.
 * Status pilihan (masih MENUNGGU?) SENGAJA dicek nanti di dalam transaksi setelah baris terkunci,
 * supaya klik kedua yang bersamaan selalu dijawab 409, bukan kadang 400.
 */
async function cariPilihan(pendaftaranId, mitraId) {
    const pilihan = await prisma.pilihanMitra.findFirst({
        where: { pendaftaranId, mitraId },
        include: { mitra: { select: { nama: true } } },
    })
    if (!pilihan) throw badRequest('Isian belum benar', { mitraId: 'Mitra ini bukan pilihan pendaftaran ini' })
    return pilihan
}

/** Ubah status satu pilihan dari MENUNGGU; bila sudah tidak MENUNGGU → 409. */
async function prosesPilihan(tx, pendaftaranId, mitraId, statusBaru) {
    const { count } = await tx.pilihanMitra.updateMany({
        where: { pendaftaranId, mitraId, status: 'MENUNGGU' },
        data: { status: statusBaru },
    })
    if (count !== 1) throw conflict('Pilihan mitra ini sudah diproses', { mitraId: 'Pilihan ini sudah tidak menunggu' })
}

/**
 * POST /pendaftaran/:id/terima { mitraId } — TRANSAKSI UTAMA "Terima di Mitra X" (brief §6).
 *
 * Satu prisma.$transaction; kalau satu langkah gagal, SEMUA dibatalkan:
 *   1+5. Kunci pendaftaran: DIVERIFIKASI → DITERIMA sekaligus isi mitraDiterimaId.
 *        (Langkah 5 digabung ke langkah 1 karena CHECK milik A mewajibkan status DITERIMA punya
 *        mitraDiterimaId di statement yang sama.) Tidak ada baris berubah → 409.
 *   2.   Kurangi sisaKuota Mitra X sebesar 1 DENGAN SYARAT sisaKuota > 0. Tidak ada baris berubah → 409 "Kuota penuh".
 *   3.   PilihanMitra X → DITERIMA (dengan syarat masih MENUNGGU, kalau tidak → 409).
 *   4.   Pilihan lain yang masih MENUNGGU → GUGUR (mahasiswa tidak mungkin diterima di dua mitra).
 *   6.   Tulis LogAktivitas.
 * Contoh rollback (skenario 2): langkah 1 sudah mengubah status jadi DITERIMA, lalu langkah 2 gagal
 * karena kuota 0 → throw → status kembali DIVERIFIKASI seolah tidak pernah diubah.
 *
 * Kenapa dua klik bersamaan hanya berhasil sekali: langkah 1 adalah UPDATE ... WHERE status = 'DIVERIFIKASI'.
 * Klik kedua menunggu kunci baris dari klik pertama; setelah klik pertama COMMIT, statusnya sudah DITERIMA,
 * sehingga WHERE tidak cocok, count = 0, dan klik kedua dijawab 409 tanpa mengubah apa pun.
 */
export async function terima(id, mitraId, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'DITERIMA', user.role) // R3: sudah DITERIMA → 409 sebelum menyentuh data
    const pilihan = await cariPilihan(id, mitraId)

    return prisma.$transaction(async (tx) => {
        // 1 + 5. Kunci pendaftaran
        await ubahStatus(tx, id, 'DIVERIFIKASI', 'DITERIMA', { mitraDiterimaId: mitraId })

        // 2. Kurangi kuota dengan syarat masih ada sisa
        const kuota = await tx.mitra.updateMany({
            where: { id: mitraId, sisaKuota: { gt: 0 } },
            data: { sisaKuota: { decrement: 1 } },
        })
        if (kuota.count !== 1) throw conflict('Kuota penuh', { mitraId: `Sisa kuota ${pilihan.mitra.nama} sudah 0` })

        // 3. Pilihan X diterima
        await prosesPilihan(tx, id, mitraId, 'DITERIMA')

        // 4. Pilihan lain yang masih menunggu gugur
        await tx.pilihanMitra.updateMany({
            where: { pendaftaranId: id, status: 'MENUNGGU' },
            data: { status: 'GUGUR' },
        })

        // 6. Log
        await tulisLog(tx, {
            pendaftaranId: id,
            userId: user.id,
            aksi: 'TERIMA',
            statusDari: 'DIVERIFIKASI',
            statusKe: 'DITERIMA',
            keterangan: `Diterima di ${pilihan.mitra.nama}`,
        })
        return detail(id, tx)
    })
}

/**
 * POST /pendaftaran/:id/tolak-mitra { mitraId, keterangan? } — satu mitra menolak.
 * Kalau setelah ini SEMUA pilihan berstatus DITOLAK, pendaftaran otomatis DITOLAK (brief §4).
 */
export async function tolakMitra(id, mitraId, keterangan, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'DIVERIFIKASI', user.role)
    const pilihan = await cariPilihan(id, mitraId)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DIVERIFIKASI', 'DIVERIFIKASI') // kunci baris supaya tidak bentrok dengan "terima"
        await prosesPilihan(tx, id, mitraId, 'DITOLAK')

        const sisa = await tx.pilihanMitra.count({ where: { pendaftaranId: id, status: { not: 'DITOLAK' } } })
        const semuaDitolak = sisa === 0
        if (semuaDitolak) {
            assertTransition('DIVERIFIKASI', 'DITOLAK', user.role)
            await ubahStatus(tx, id, 'DIVERIFIKASI', 'DITOLAK')
        }

        await tulisLog(tx, {
            pendaftaranId: id,
            userId: user.id,
            aksi: semuaDitolak ? 'TOLAK_SEMUA' : 'TOLAK_MITRA',
            statusDari: 'DIVERIFIKASI',
            statusKe: semuaDitolak ? 'DITOLAK' : 'DIVERIFIKASI',
            keterangan: keterangan ?? `${pilihan.mitra.nama} menolak${semuaDitolak ? '; semua mitra menolak' : ''}`,
        })
        return detail(id, tx)
    })
}

/** POST /pendaftaran/:id/mulai { dosenId, tglMulai } — DITERIMA → BERJALAN */
export async function mulai(id, { dosenId, tglMulai }, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'BERJALAN', user.role)
    const dosen = await prisma.user.findFirst({ where: { id: dosenId, role: 'DOSEN' }, select: { nama: true } })
    if (!dosen) throw badRequest('Isian belum benar', { dosenId: 'Dosen tidak ditemukan' })

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DITERIMA', 'BERJALAN', { dosenId, tglMulai })
        await tulisLog(tx, {
            pendaftaranId: id,
            userId: user.id,
            aksi: 'MULAI',
            statusDari: 'DITERIMA',
            statusKe: 'BERJALAN',
            keterangan: `Pembimbing ${dosen.nama}, mulai ${tglMulai.toISOString().slice(0, 10)}`,
        })
        return detail(id, tx)
    })
}

/**
 * POST /pendaftaran/:id/batalkan-penempatan { keterangan? } — TRANSAKSI KEDUA (brief §6).
 *   DITERIMA → DIBATALKAN, sisaKuota mitra +1, log tercatat. Padanan "alat dikembalikan, stok bertambah".
 * mitraDiterimaId dan pilihan DITERIMA dibiarkan sebagai jejak (sama dengan data seed).
 */
export async function batalkanPenempatan(id, keterangan, user) {
    const p = await ambilUntukAksi(id, user)
    assertTransition(p.status, 'DIBATALKAN', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DITERIMA', 'DIBATALKAN')
        // Baca ulang SETELAH baris terkunci, supaya mitra yang dikembalikan kuotanya pasti yang benar.
        const { mitraDiterimaId } = await tx.pendaftaran.findUniqueOrThrow({ where: { id }, select: { mitraDiterimaId: true } })
        const mitra = await tx.mitra.update({
            where: { id: mitraDiterimaId },
            data: { sisaKuota: { increment: 1 } }, // CHECK sisaKuota <= kuota milik A menjaga agar tidak berlebih
            select: { nama: true },
        })
        await tulisLog(tx, {
            pendaftaranId: id,
            userId: user.id,
            aksi: 'BATALKAN_PENEMPATAN',
            statusDari: 'DITERIMA',
            statusKe: 'DIBATALKAN',
            keterangan: keterangan ?? `Penempatan di ${mitra.nama} dibatalkan, kuota dikembalikan`,
        })
        return detail(id, tx)
    })
}
