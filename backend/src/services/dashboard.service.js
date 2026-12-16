import { prisma } from '../lib/prisma.js'
import { filterPendaftaranByMitra } from '../lib/filters.js'

// GET /dashboard/ringkasan?mitraId=&bidang=
//
// ATURAN UTAMA (anti-tujuan brief §3): semua angka dihitung oleh DATABASE atas SEMUA baris yang cocok filter,
// bukan dari data satu halaman tabel di frontend. Itu sebabnya di sini ada groupBy / count / take(10),
// bukan "ambil semua pendaftaran lalu hitung di JavaScript".

const STATUS = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const HARI_MS = 24 * 60 * 60 * 1000
const BATAS_TERTINGGAL_HARI = 7 // "tidak mengirim logbook lebih dari 7 hari"

export async function ringkasan({ mitraId, bidang }) {
    const sekarang = new Date()
    const filter = filterPendaftaranByMitra({ mitraId, bidang })

    // Tertinggal = BERJALAN dan hari-sejak-aktivitas-terakhir > 7 (dihitung dibulatkan ke bawah, sama dengan yang
    // ditampilkan di kolom "hari"). Aktivitas terakhir = logbook terbaru, atau tanggal mulai bila belum pernah isi.
    // Hari bulat > 7  ⇔  selisih waktu ≥ 8 hari.
    const batas = new Date(sekarang.getTime() - (BATAS_TERTINGGAL_HARI + 1) * HARI_MS)

    // Interactive transaction + RepeatableRead: semua query membaca SATU snapshot yang sama, jadi
    // total, perStatus, dan daftar-daftar di bawah tidak saling bertentangan walau ada transaksi "Terima" di tengah jalan.
    // Query dijalankan berurutan (await satu per satu) karena satu transaksi = satu koneksi database.
    const { perStatusRows, kuotaMitra, kandidatTertinggal, aktivitas } = await prisma.$transaction(
        async (tx) => ({
            perStatusRows: await tx.pendaftaran.groupBy({ by: ['status'], where: filter, _count: { _all: true } }),

            kuotaMitra: await tx.mitra.findMany({
                where: { ...(mitraId ? { id: mitraId } : {}), ...(bidang ? { bidang } : {}) },
                select: { id: true, nama: true, bidang: true, kuota: true, sisaKuota: true },
                orderBy: [{ nama: 'asc' }, { id: 'asc' }],
            }),

            kandidatTertinggal: await tx.pendaftaran.findMany({
                where: {
                    AND: [
                        filter,
                        { status: 'BERJALAN', tglMulai: { lte: batas } },
                        { logbook: { none: { createdAt: { gt: batas } } } }, // tidak ada logbook yang lebih baru dari batas
                    ],
                },
                select: {
                    id: true,
                    tglMulai: true,
                    mahasiswa: { select: { id: true, nama: true, nrpNip: true } },
                    mitraDiterima: { select: { id: true, nama: true } },
                    logbook: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
                },
            }),

            aktivitas: await tx.logAktivitas.findMany({
                where: { pendaftaran: filter },
                orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
                take: 10,
                select: {
                    id: true,
                    aksi: true,
                    statusDari: true,
                    statusKe: true,
                    keterangan: true,
                    createdAt: true,
                    pendaftaranId: true,
                    user: { select: { id: true, nama: true, role: true } },
                    pendaftaran: { select: { mahasiswa: { select: { id: true, nama: true, nrpNip: true } } } },
                },
            }),
        }),
        { isolationLevel: 'RepeatableRead' },
    )

    // Ubah hasil groupBy menjadi object lengkap 7 status (nilai 0 bila kosong) supaya frontend aman.
    const perStatus = Object.fromEntries(STATUS.map((s) => [s, 0]))
    for (const r of perStatusRows) perStatus[r.status] = r._count._all
    const total = Object.values(perStatus).reduce((a, b) => a + b, 0)

    // Hitung jumlah hari sejak logbook terakhir (atau tanggal mulai jika belum pernah kirim logbook), lalu urutkan terlama.
    const logbookTertinggal = kandidatTertinggal
        .map((p) => {
            const terakhir = p.logbook[0]?.createdAt ?? p.tglMulai
            return {
                pendaftaranId: p.id,
                mahasiswa: p.mahasiswa,
                mitra: p.mitraDiterima,
                terakhir: terakhir.toISOString(),
                hari: Math.floor((sekarang.getTime() - terakhir.getTime()) / HARI_MS),
            }
        })
        .sort((a, b) => b.hari - a.hari || a.pendaftaranId - b.pendaftaranId)

    const aktivitasTerbaru = aktivitas.map(({ pendaftaran, ...isi }) => ({ ...isi, mahasiswa: pendaftaran.mahasiswa }))

    return { waktu: sekarang.toISOString(), total, perStatus, kuotaMitra, logbookTertinggal, aktivitasTerbaru }
}