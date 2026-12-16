import { prisma } from '../lib/prisma.js'
import { conflict, notFound } from '../lib/httpError.js'

// Logika data Mitra. Route hanya memanggil fungsi-fungsi ini; Prisma hanya dipakai di lapisan ini.

const PILIHAN_MITRA = { id: true, nama: true, bidang: true, kota: true, kuota: true, sisaKuota: true }
const PILIHAN_OPSI = { id: true, nama: true, bidang: true, kota: true, sisaKuota: true }
const TIDAK_ADA = 'Mitra tidak ditemukan'

/** GET /mitra?q=&bidang= : semua mitra (tanpa pagination), dicari di nama/bidang/kota, urut nama. */
export async function daftarMitra({ q, bidang }) {
    const where = {}
    if (bidang) where.bidang = bidang
    if (q) {
        const mengandung = { contains: q, mode: 'insensitive' }
        where.OR = [{ nama: mengandung }, { bidang: mengandung }, { kota: mengandung }]
    }
    return prisma.mitra.findMany({ where, select: PILIHAN_MITRA, orderBy: [{ nama: 'asc' }, { id: 'asc' }] })
}

/**
 * GET /mitra/options : isi dropdown formulir. Hanya kolom yang perlu.
 * Mitra berkuota penuh TETAP ikut (supaya mahasiswa bisa melamar & skenario uji 2 mungkin);
 * tambahkan ?tersedia=true untuk hanya yang masih punya sisa kuota.
 */
export async function opsiMitra({ tersedia }) {
    return prisma.mitra.findMany({
        where: tersedia ? { sisaKuota: { gt: 0 } } : {},
        select: PILIHAN_OPSI,
        orderBy: [{ nama: 'asc' }, { id: 'asc' }],
    })
}

/** Ambil 1 mitra berdasarkan id; lempar 404 jika tidak ditemukan. */
export async function ambilMitra(id) {
    const mitra = await prisma.mitra.findUnique({ where: { id }, select: PILIHAN_MITRA })
    if (!mitra) throw notFound(TIDAK_ADA)
    return mitra
}

/** POST /mitra : mitra baru, sisaKuota = kuota. */
export async function buatMitra(data) {
    return prisma.mitra.create({ data: { ...data, sisaKuota: data.kuota }, select: PILIHAN_MITRA })
}

/**
 * PUT /mitra/:id : kuota boleh berubah selama tidak lebih kecil dari jumlah yang sudah terisi.
 *   terisi    = kuota - sisaKuota   (mahasiswa yang sudah DITERIMA/BERJALAN/SELESAI di mitra ini)
 *   sisaBaru  = kuotaBaru - terisi
 *
 * Dibuat sebagai SATU statement UPDATE atomik. Kalau dibuat "baca dulu, hitung di JavaScript, lalu tulis",
 * ada celah: di antara baca dan tulis, koordinator lain bisa menerima mahasiswa (sisaKuota berkurang),
 * lalu tulisan kita menimpa angka lama → kuota salah. UPDATE tunggal menghitung dari nilai terbaru di database.
 */
export async function ubahMitra(id, data) {
    const diubah = await prisma.$executeRaw`
    UPDATE "Mitra"
       SET "nama" = ${data.nama},
           "bidang" = ${data.bidang},
           "kota" = ${data.kota},
           "kuota" = ${data.kuota}::int,
           "sisaKuota" = ${data.kuota}::int - ("kuota" - "sisaKuota"),
           "updatedAt" = (NOW() AT TIME ZONE 'UTC')
     WHERE "id" = ${id}
       AND ${data.kuota}::int >= ("kuota" - "sisaKuota")`

    if (diubah === 1) return ambilMitra(id)

    // Tidak ada baris yang berubah: mitranya tidak ada (404) atau kuota baru terlalu kecil (409).
    const ada = await ambilMitra(id) // melempar 404 bila tidak ada
    const terisi = ada.kuota - ada.sisaKuota
    throw conflict(`Kuota tidak boleh kurang dari ${terisi} (mahasiswa yang sudah diterima)`, { kuota: `Minimal ${terisi}` })
}

/** DELETE /mitra/:id : ditolak (409) bila mitra sudah dipakai pendaftaran, sebagai pilihan maupun penerima. */
export async function hapusMitra(id) {
    await ambilMitra(id)
    const [sebagaiPilihan, sebagaiPenerima] = await Promise.all([
        prisma.pilihanMitra.count({ where: { mitraId: id } }),
        prisma.pendaftaran.count({ where: { mitraDiterimaId: id } }),
    ])
    if (sebagaiPilihan + sebagaiPenerima > 0) throw conflict('Mitra sudah dipakai pendaftaran, tidak bisa dihapus')

    // deleteMany + cek count: kalau ada pendaftaran yang baru masuk di antara cek di atas dan delete ini,
    // foreign key (RESTRICT) tetap menolak dan errorHandler menjawab 409.
    await prisma.mitra.deleteMany({ where: { id } })
}