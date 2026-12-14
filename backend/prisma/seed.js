// Seed data SIKAP.
//
// Isi:  1 koordinator, 3 dosen, 10 mahasiswa (14 akun, password semua: "password")
//       6 mitra (1 kuota 1, 1 kuota 0 untuk uji negatif)
//       25 pendaftaran tersebar di 7 status, lengkap dengan pilihan mitra, logbook, dan log aktivitas
//
// Aman dijalankan berkali-kali: semua tabel dikosongkan dulu (TRUNCATE ... RESTART IDENTITY),
// jadi ID selalu sama (koordinator=1, dosen=2..4, mahasiswa=5..14, mitra=1..6).
// JANGAN dijalankan ke database yang berisi data asli.
//
// Semua tanggal dihitung relatif terhadap "hari ini", supaya dashboard "logbook tertinggal
// (> 7 hari)" tetap menampilkan data walaupun seed dijalankan di hari yang berbeda.

import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

const HARI_MS = 24 * 60 * 60 * 1000
const SEKARANG = Date.now()
/** Waktu "n hari yang lalu" (boleh pecahan). */
const hariLalu = (n) => new Date(SEKARANG - n * HARI_MS)
/** Tanggal (tanpa jam, UTC) "n hari yang lalu" untuk kolom DATE. */
const tanggalLalu = (n) => {
    const d = hariLalu(n)
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

// ───────────────────────── Akun ─────────────────────────

const KOORDINATOR = { nama: 'Rina Wulandari', email: 'koordinator@sikap.test', nrpNip: '198001012005012001' }
const DOSEN = [
    { nama: 'Agus Prasetyo', email: 'agus@sikap.test', nrpNip: '197805102006041002' },
    { nama: 'Sari Dewi', email: 'sari@sikap.test', nrpNip: '198203152008122003' },
    { nama: 'Bambang Hartono', email: 'bambang@sikap.test', nrpNip: '197512202003121004' },
]
const MAHASISWA = [
    'Budi Santoso', 'Citra Lestari', 'Dimas Saputra', 'Eka Putri', 'Fajar Nugroho',
    'Gita Maharani', 'Hendra Wijaya', 'Indah Permata', 'Joko Susilo', 'Kartika Sari',
].map((nama, i) => ({
    nama,
    email: `${nama.split(' ')[0].toLowerCase()}@sikap.test`,
    nrpNip: `5027259${String(i + 1).padStart(3, '0')}`, // 5027259001 ... 5027259010
}))

// ID hasil insert berurutan setelah RESTART IDENTITY.
const ID_KOORDINATOR = 1
const ID_DOSEN = [2, 3, 4]
const idMahasiswa = (nama) => 5 + MAHASISWA.findIndex((m) => m.nama.startsWith(nama))

// ───────────────────────── Mitra ─────────────────────────
// id: 1..6 sesuai urutan. Mitra 3 (kuota 0) dan mitra 5 (kuota 1) untuk uji negatif.

const MITRA = [
    { nama: 'PT Nusantara Digital', bidang: 'Pengembangan Web', kota: 'Surabaya', kuota: 5 }, // 1
    { nama: 'CV Kode Kreatif', bidang: 'Aplikasi Mobile', kota: 'Malang', kuota: 3 }, //        2
    { nama: 'PT Data Samudra', bidang: 'Data Engineering', kota: 'Jakarta', kuota: 0 }, //      3  ← kuota 0
    { nama: 'Lintas Awan', bidang: 'Cloud & DevOps', kota: 'Bandung', kuota: 4 }, //            4
    { nama: 'Garuda Siber Nusantara', bidang: 'Keamanan Siber', kota: 'Surabaya', kuota: 1 }, // 5  ← kuota 1
    { nama: 'PT Arek Teknologi', bidang: 'Pengembangan Web', kota: 'Sidoarjo', kuota: 3 }, //   6
]

// ───────────────────────── Pendaftaran ─────────────────────────
// Langkah (aksi) dan perubahan status yang dicatat di LogAktivitas.
// Aktor: M = mahasiswa pemilik, K = koordinator, D = dosen pembimbing.

const LANGKAH = {
    DIBUAT: { aktor: 'M', dari: null, ke: 'DIAJUKAN' },
    VERIFIKASI: { aktor: 'K', dari: 'DIAJUKAN', ke: 'DIVERIFIKASI' },
    TOLAK_BERKAS: { aktor: 'K', dari: 'DIAJUKAN', ke: 'DITOLAK' },
    TOLAK_MITRA: { aktor: 'K', dari: 'DIVERIFIKASI', ke: 'DIVERIFIKASI' }, // satu mitra menolak, status tetap
    TOLAK_SEMUA: { aktor: 'K', dari: 'DIVERIFIKASI', ke: 'DITOLAK' }, //      mitra terakhir menolak
    TERIMA: { aktor: 'K', dari: 'DIVERIFIKASI', ke: 'DITERIMA' },
    MULAI: { aktor: 'K', dari: 'DITERIMA', ke: 'BERJALAN' },
    BATALKAN: { aktor: 'M', dari: 'DIAJUKAN', ke: 'DIBATALKAN' },
    BATALKAN_PENEMPATAN: { aktor: 'K', dari: 'DITERIMA', ke: 'DIBATALKAN' },
    SELESAI: { aktor: 'D', dari: 'BERJALAN', ke: 'SELESAI' },
}

/**
 * Satu baris = satu pendaftaran.
 *  jalur  : daftar [aksi, "berapa hari yang lalu", keterangan?] berurutan dari yang paling lama.
 *  pilihan: [nama mitra, status pilihan]; urutan = prioritas 1, 2, 3.
 *  logbook: [mingguKe, status, catatanDosen?]
 */
const SPEC = [
    // ── 11 pendaftaran lama (sudah final: ditolak / dibatalkan) ──
    {
        mhs: 'Budi', jalur: [['DIBUAT', 120], ['TOLAK_BERKAS', 118, 'Surat pengantar belum ditandatangani']],
        pilihan: [[1, 'MENUNGGU']]
    },
    {
        mhs: 'Budi', jalur: [['DIBUAT', 110], ['BATALKAN', 109, 'Salah memilih mitra']],
        pilihan: [[2, 'MENUNGGU']]
    },
    {
        mhs: 'Citra', jalur: [['DIBUAT', 115], ['TOLAK_BERKAS', 113, 'Transkrip tidak terbaca']],
        pilihan: [[4, 'MENUNGGU'], [6, 'MENUNGGU']]
    },
    {
        mhs: 'Citra', jalur: [['DIBUAT', 100], ['BATALKAN', 99]],
        pilihan: [[1, 'MENUNGGU']]
    },
    {
        mhs: 'Dimas', jalur: [['DIBUAT', 105], ['BATALKAN', 104, 'Ingin menunda KP satu periode']],
        pilihan: [[5, 'MENUNGGU'], [4, 'MENUNGGU']]
    },
    {
        mhs: 'Eka', jalur: [['DIBUAT', 107], ['TOLAK_BERKAS', 105, 'Fotokopi KTM tidak jelas']],
        pilihan: [[1, 'MENUNGGU']]
    },
    {
        mhs: 'Fajar', jalur: [['DIBUAT', 112], ['VERIFIKASI', 110], ['TOLAK_MITRA', 100, 'CV Kode Kreatif menolak'],
        ['TOLAK_SEMUA', 96, 'PT Arek Teknologi menolak; semua mitra menolak']],
        pilihan: [[2, 'DITOLAK'], [6, 'DITOLAK']]
    },
    {
        mhs: 'Gita', jalur: [['DIBUAT', 108], ['TOLAK_BERKAS', 106, 'Formulir tidak lengkap']],
        pilihan: [[1, 'MENUNGGU'], [4, 'MENUNGGU']]
    },
    {
        mhs: 'Hendra', jalur: [['DIBUAT', 118], ['VERIFIKASI', 116], ['TERIMA', 112], ['BATALKAN_PENEMPATAN', 105, 'Mahasiswa mengundurkan diri']],
        pilihan: [[4, 'DITERIMA'], [1, 'GUGUR']], diterimaDi: 4
    },
    {
        mhs: 'Indah', jalur: [['DIBUAT', 114], ['VERIFIKASI', 112], ['TOLAK_MITRA', 105, 'Lintas Awan menolak'],
        ['TOLAK_SEMUA', 101, 'Garuda Siber Nusantara menolak; semua mitra menolak']],
        pilihan: [[4, 'DITOLAK'], [5, 'DITOLAK']]
    },
    {
        mhs: 'Joko', jalur: [['DIBUAT', 130], ['TOLAK_BERKAS', 128, 'Berkas belum lengkap']],
        pilihan: [[2, 'MENUNGGU']]
    },

    // ── 6 pendaftaran Joko & Kartika: 2 SELESAI + riwayat sebelumnya (final semua) ──
    {
        mhs: 'Joko', jalur: [['DIBUAT', 125], ['VERIFIKASI', 123], ['TERIMA', 120], ['MULAI', 100], ['SELESAI', 30, 'Nilai akhir 85']],
        pilihan: [[4, 'DITERIMA'], [1, 'GUGUR']], diterimaDi: 4, dosen: 0, tglMulai: 100, nilai: 85,
        logbook: [[1, 'DISETUJUI'], [2, 'DISETUJUI'], [3, 'DISETUJUI'], [4, 'DISETUJUI'], [5, 'DISETUJUI'],
        [6, 'DISETUJUI'], [7, 'DISETUJUI'], [8, 'DISETUJUI'], [9, 'DISETUJUI']]
    },
    {
        mhs: 'Joko', jalur: [['DIBUAT', 135], ['VERIFIKASI', 133], ['TERIMA', 130], ['BATALKAN_PENEMPATAN', 126, 'Jadwal bentrok dengan kuliah']],
        pilihan: [[6, 'DITERIMA'], [2, 'GUGUR']], diterimaDi: 6
    },
    {
        mhs: 'Kartika', jalur: [['DIBUAT', 128], ['TOLAK_BERKAS', 126, 'Dokumen pendukung kurang']],
        pilihan: [[3, 'MENUNGGU']]
    },
    {
        mhs: 'Kartika', jalur: [['DIBUAT', 120], ['VERIFIKASI', 118], ['TOLAK_MITRA', 112, 'PT Data Samudra menolak'],
        ['TOLAK_SEMUA', 108, 'CV Kode Kreatif menolak; semua mitra menolak']],
        pilihan: [[3, 'DITOLAK'], [2, 'DITOLAK']]
    },
    {
        mhs: 'Kartika', jalur: [['DIBUAT', 115], ['BATALKAN', 114]],
        pilihan: [[5, 'MENUNGGU']]
    },
    {
        mhs: 'Kartika', jalur: [['DIBUAT', 105], ['VERIFIKASI', 103], ['TERIMA', 100], ['MULAI', 90], ['SELESAI', 28, 'Nilai akhir 90']],
        pilihan: [[6, 'DITERIMA'], [4, 'GUGUR']], diterimaDi: 6, dosen: 1, tglMulai: 90, nilai: 90,
        logbook: [[1, 'DISETUJUI'], [2, 'DISETUJUI'], [3, 'DISETUJUI'], [4, 'DISETUJUI'], [5, 'DISETUJUI'],
        [6, 'DISETUJUI'], [7, 'DISETUJUI'], [8, 'DISETUJUI']]
    },

    // ── 8 pendaftaran aktif (tepat satu per mahasiswa, kecuali Joko & Kartika yang sudah SELESAI) ──
    // Skenario 1 & 5: Budi memilih Mitra A (1) dan B (4), sudah diverifikasi, siap "Terima di A".
    {
        mhs: 'Budi', jalur: [['DIBUAT', 9], ['VERIFIKASI', 7]],
        pilihan: [[1, 'MENUNGGU'], [4, 'MENUNGGU']]
    },
    // Skenario 2: Citra memilih Mitra 3 (kuota 0) → terima harus 409 "Kuota penuh".
    {
        mhs: 'Citra', jalur: [['DIBUAT', 8], ['VERIFIKASI', 6]],
        pilihan: [[3, 'MENUNGGU'], [2, 'MENUNGGU']]
    },
    // Uji kuota tersisa 1: Dimas memilih Mitra 5 (kuota 1). Terima pertama berhasil, berikutnya 409.
    {
        mhs: 'Dimas', jalur: [['DIBUAT', 7], ['VERIFIKASI', 5]],
        pilihan: [[5, 'MENUNGGU'], [4, 'MENUNGGU']]
    },
    // Eka sedang BERJALAN di Mitra 4 (3 logbook, minggu ke-2 minta revisi).
    {
        mhs: 'Eka', jalur: [['DIBUAT', 40], ['VERIFIKASI', 38], ['TOLAK_MITRA', 34, 'PT Data Samudra menolak'], ['TERIMA', 30], ['MULAI', 22]],
        pilihan: [[3, 'DITOLAK'], [4, 'DITERIMA']], diterimaDi: 4, dosen: 1, tglMulai: 22,
        logbook: [[1, 'DISETUJUI'], [2, 'REVISI', 'Tambahkan detail teknis dan hasil yang dicapai'], [3, 'MENUNGGU']]
    },
    {
        mhs: 'Fajar', jalur: [['DIBUAT', 3]],
        pilihan: [[2, 'MENUNGGU'], [6, 'MENUNGGU']]
    },
    {
        mhs: 'Gita', jalur: [['DIBUAT', 2]],
        pilihan: [[1, 'MENUNGGU'], [6, 'MENUNGGU'], [2, 'MENUNGGU']]
    },
    // Hendra DITERIMA di Mitra 2, menunggu koordinator menetapkan dosen + tanggal mulai.
    {
        mhs: 'Hendra', jalur: [['DIBUAT', 14], ['VERIFIKASI', 12], ['TERIMA', 4]],
        pilihan: [[2, 'DITERIMA'], [6, 'GUGUR']], diterimaDi: 2
    },
    // Skenario 4: Indah BERJALAN dengan baru 5 logbook DISETUJUI → nilai harus 409. Logbook terakhir 11 hari lalu
    // → muncul di daftar "logbook tertinggal".
    {
        mhs: 'Indah', jalur: [['DIBUAT', 60], ['VERIFIKASI', 58], ['TERIMA', 52], ['MULAI', 45]],
        pilihan: [[1, 'DITERIMA'], [6, 'GUGUR']], diterimaDi: 1, dosen: 0, tglMulai: 45,
        logbook: [[1, 'DISETUJUI'], [2, 'DISETUJUI'], [3, 'DISETUJUI'], [4, 'DISETUJUI'], [5, 'DISETUJUI']]
    },
]

// ───────────────────────── Pengecekan data seed ─────────────────────────

function periksaSpec() {
    if (SPEC.length !== 25) throw new Error(`Seed harus 25 pendaftaran, sekarang ${SPEC.length}`)
    for (const [i, s] of SPEC.entries()) {
        const hari = s.jalur.map((j) => j[1])
        for (let k = 1; k < hari.length; k++) {
            if (hari[k] > hari[k - 1]) throw new Error(`Spec #${i + 1} (${s.mhs}): urutan waktu jalur terbalik`)
        }
        // Aksi harus nyambung: statusKe langkah sebelumnya = statusDari langkah berikutnya.
        for (let k = 1; k < s.jalur.length; k++) {
            const sebelum = LANGKAH[s.jalur[k - 1][0]].ke
            const dari = LANGKAH[s.jalur[k][0]].dari
            if (sebelum !== dari) throw new Error(`Spec #${i + 1} (${s.mhs}): ${s.jalur[k - 1][0]} → ${s.jalur[k][0]} tidak nyambung`)
        }
    }
}

/** Status akhir pendaftaran = statusKe langkah terakhir. */
const statusAkhir = (s) => LANGKAH[s.jalur[s.jalur.length - 1][0]].ke

// ───────────────────────── Eksekusi ─────────────────────────

async function main() {
    periksaSpec()
    const passwordHash = await bcrypt.hash('password', 10)

    await prisma.$transaction(
        async (tx) => {
            await tx.$executeRawUnsafe(
                'TRUNCATE TABLE "LogAktivitas", "Logbook", "PilihanMitra", "Pendaftaran", "Mitra", "User" RESTART IDENTITY CASCADE',
            )

            // 1. User (urutan insert menentukan ID: koordinator 1, dosen 2-4, mahasiswa 5-14)
            const akun = [
                { ...KOORDINATOR, role: 'KOORDINATOR' },
                ...DOSEN.map((d) => ({ ...d, role: 'DOSEN' })),
                ...MAHASISWA.map((m) => ({ ...m, role: 'MAHASISWA' })),
            ]
            for (const a of akun) await tx.user.create({ data: { ...a, passwordHash } })

            // 2. Mitra: sisaKuota = kuota - jumlah yang sedang/sudah diterima (DITERIMA, BERJALAN, SELESAI)
            const TERISI = ['DITERIMA', 'BERJALAN', 'SELESAI']
            const terisi = Object.fromEntries(MITRA.map((_, i) => [i + 1, 0]))
            for (const s of SPEC) if (s.diterimaDi && TERISI.includes(statusAkhir(s))) terisi[s.diterimaDi]++
            for (const [i, m] of MITRA.entries()) {
                const sisaKuota = m.kuota - terisi[i + 1]
                if (sisaKuota < 0) throw new Error(`Seed membuat kuota ${m.nama} minus`)
                await tx.mitra.create({ data: { ...m, sisaKuota } })
            }

            // 3. Pendaftaran + pilihan + logbook + log aktivitas
            for (const s of SPEC) {
                const mahasiswaId = idMahasiswa(s.mhs)
                const aktor = { M: mahasiswaId, K: ID_KOORDINATOR, D: s.dosen === undefined ? null : ID_DOSEN[s.dosen] }
                const mulai = s.tglMulai === undefined ? null : s.tglMulai

                await tx.pendaftaran.create({
                    data: {
                        mahasiswaId,
                        status: statusAkhir(s),
                        mitraDiterimaId: s.diterimaDi ?? null,
                        dosenId: s.dosen === undefined ? null : ID_DOSEN[s.dosen],
                        tglMulai: mulai === null ? null : tanggalLalu(mulai),
                        nilaiAkhir: s.nilai ?? null,
                        createdAt: hariLalu(s.jalur[0][1]),
                        updatedAt: hariLalu(s.jalur[s.jalur.length - 1][1]),
                        pilihan: {
                            create: s.pilihan.map(([mitraId, status], k) => ({ mitraId, prioritas: k + 1, status })),
                        },
                        logbook: {
                            create: (s.logbook ?? []).map(([mingguKe, status, catatanDosen]) => {
                                // Dikirim di akhir minggu ke-n sejak tanggal mulai, paling lambat 1 hari lalu.
                                const hariKirim = Math.max(mulai - (7 * mingguKe - 1), 1)
                                return {
                                    mingguKe,
                                    status,
                                    catatanDosen: catatanDosen ?? null,
                                    kegiatan: `Kegiatan minggu ke-${mingguKe}: mengerjakan tugas dari pembimbing lapangan dan mencatat progres.`,
                                    createdAt: hariLalu(hariKirim),
                                    updatedAt: hariLalu(hariKirim),
                                }
                            }),
                        },
                        log: {
                            create: s.jalur.map(([aksi, hari, keterangan]) => {
                                const l = LANGKAH[aksi]
                                const userId = aktor[l.aktor]
                                if (userId === null) throw new Error(`Aksi ${aksi} butuh dosen, spec ${s.mhs} tidak punya`)
                                return { aksi, userId, statusDari: l.dari, statusKe: l.ke, keterangan: keterangan ?? null, createdAt: hariLalu(hari) }
                            }),
                        },
                    },
                })
            }
        },
        { timeout: 120_000, maxWait: 30_000 },
    )

    // 4. Laporan singkat
    const perStatus = await prisma.pendaftaran.groupBy({ by: ['status'], _count: { _all: true } })
    const mitra = await prisma.mitra.findMany({ orderBy: { id: 'asc' } })
    console.log('Seed selesai.')
    console.log(`  User         : ${await prisma.user.count()}`)
    console.log(`  Mitra        : ${mitra.length}  (${mitra.map((m) => `${m.id}:${m.sisaKuota}/${m.kuota}`).join('  ')})`)
    console.log(`  Pendaftaran  : ${await prisma.pendaftaran.count()}`)
    for (const r of perStatus.sort((a, b) => a.status.localeCompare(b.status))) console.log(`    ${r.status.padEnd(13)} ${r._count._all}`)
    console.log(`  Logbook      : ${await prisma.logbook.count()}`)
    console.log(`  LogAktivitas : ${await prisma.logAktivitas.count()}`)
    console.log('  Login        : koordinator@sikap.test / agus@sikap.test / budi@sikap.test ... (password: "password")')
}

main()
    .catch((e) => {
        console.error('Seed gagal:', e)
        process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())