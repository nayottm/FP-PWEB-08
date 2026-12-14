import { prisma } from '../lib/prisma.js'
import { badRequest, conflict, forbidden, notFound } from '../lib/httpError.js'
import { filterPendaftaranByMitra } from '../lib/filters.js'
import { assertTransition, STATUS_FINAL } from '../lib/transisi.js'

// Daftar, detail, buat, ubah, batalkan pendaftaran + helper yang dipakai aksi.service.js & logbook.service.js.
// Bagian B. Bentuk jawaban mengikuti PendaftaranRingkas / PendaftaranDetail di frontend/src/types/api.ts.

const TIDAK_ADA = 'Pendaftaran tidak ditemukan'

// ───────────────────────── Bentuk data ─────────────────────────

const USER_RINGKAS = { select: { id: true, nama: true, nrpNip: true } }
const MITRA_RINGKAS = { select: { id: true, nama: true } }

/** Detail lengkap untuk halaman /pendaftaran/:id. Juga jawaban SEMUA aksi (frontend langsung memakai data terbaru). */
const PILIH_DETAIL = {
    id: true,
    status: true,
    createdAt: true,
    tglMulai: true,
    nilaiAkhir: true,
    mahasiswa: USER_RINGKAS,
    mitraDiterima: MITRA_RINGKAS,
    dosen: USER_RINGKAS,
    pilihan: {
        select: {
            id: true,
            prioritas: true,
            posisi: true,
            status: true,
            mitra: { select: { id: true, nama: true, bidang: true, kota: true, sisaKuota: true } },
        },
        orderBy: { prioritas: 'asc' },
    },
    logbook: {
        select: { id: true, mingguKe: true, kegiatan: true, status: true, catatanDosen: true, createdAt: true },
        orderBy: { mingguKe: 'asc' },
    },
    log: {
        select: {
            id: true,
            aksi: true,
            statusDari: true,
            statusKe: true,
            keterangan: true,
            createdAt: true,
            user: { select: { id: true, nama: true, role: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], // terbaru di atas (timeline)
    },
}

/** Kolom sort yang diizinkan → orderBy Prisma. id ditambahkan supaya urutan stabil antarhalaman. */
const URUTAN = {
    createdAt: (o) => [{ createdAt: o }, { id: o }],
    nama: (o) => [{ mahasiswa: { nama: o } }, { id: o }],
    nrp: (o) => [{ mahasiswa: { nrpNip: o } }, { id: o }],
    status: (o) => [{ status: o }, { id: o }],
}

// ───────────────────────── Hak akses ─────────────────────────

/** Mahasiswa hanya miliknya, dosen hanya bimbingannya, koordinator semua. */
function filterPeran(user) {
    if (user.role === 'MAHASISWA') return { mahasiswaId: user.id }
    if (user.role === 'DOSEN') return { dosenId: user.id }
    return {}
}

function bolehLihat(p, user) {
    if (user.role === 'MAHASISWA') return p.mahasiswaId === user.id
    if (user.role === 'DOSEN') return p.dosenId === user.id
    return true
}

/**
 * Ambil baris pendaftaran mentah (tanpa relasi) untuk aksi. 404 bila tidak ada, 403 bila bukan haknya.
 * @param {*} [db] prisma atau tx (di dalam transaksi)
 */
export async function ambilUntukAksi(id, user, db = prisma) {
    const p = await db.pendaftaran.findUnique({ where: { id } })
    if (!p) throw notFound(TIDAK_ADA)
    if (!bolehLihat(p, user)) throw forbidden('Kamu tidak punya akses ke pendaftaran ini')
    return p
}

// ───────────────────────── Helper transaksi ─────────────────────────

/**
 * R3 — update BERSYARAT: ubah status HANYA bila status di database masih `dari`.
 *   UPDATE "Pendaftaran" SET status = ke WHERE id = ? AND status = dari
 * Kalau dua request datang bersamaan, PostgreSQL mengunci baris: request kedua menunggu, lalu mengecek
 * ulang WHERE dengan data terbaru → status sudah bukan `dari` → 0 baris → 409. Jadi hanya satu yang berhasil.
 * Dipakai juga dengan dari === ke untuk "mengunci" baris sambil memastikan statusnya belum berubah.
 */
export async function ubahStatus(tx, id, dari, ke, dataLain = {}) {
    const { count } = await tx.pendaftaran.updateMany({ where: { id, status: dari }, data: { status: ke, ...dataLain } })
    if (count !== 1) throw conflict(`Status pendaftaran sudah berubah (bukan ${dari} lagi). Muat ulang halaman.`)
}

/** Jejak setiap perubahan (tabel LogAktivitas, append-only). */
export function tulisLog(tx, { pendaftaranId, userId, aksi, statusDari, statusKe, keterangan = null }) {
    return tx.logAktivitas.create({ data: { pendaftaranId, userId, aksi, statusDari, statusKe, keterangan } })
}

/** Detail terbaru setelah aksi. */
export async function detail(id, db = prisma) {
    const p = await db.pendaftaran.findUnique({ where: { id }, select: PILIH_DETAIL })
    if (!p) throw notFound(TIDAK_ADA)
    return p
}

// ───────────────────────── Endpoint ─────────────────────────

/**
 * GET /pendaftaran — cari (nama/NRP), filter status & mitra, sort, pagination.
 * total dan data dihitung dengan where yang SAMA dalam satu transaksi, jadi totalPages selalu cocok.
 * Filter mitra memakai filterPendaftaranByMitra milik A, fungsi yang sama dengan dashboard (skenario 6).
 */
export async function daftarPendaftaran({ q, status, mitraId, sort, order, page, limit }, user) {
    const where = {
        AND: [
            filterPeran(user),
            filterPendaftaranByMitra({ mitraId }),
            status ? { status } : {},
            q
                ? {
                      mahasiswa: {
                          OR: [{ nama: { contains: q, mode: 'insensitive' } }, { nrpNip: { contains: q } }],
                      },
                  }
                : {},
        ],
    }

    const [total, baris] = await prisma.$transaction([
        prisma.pendaftaran.count({ where }),
        prisma.pendaftaran.findMany({
            where,
            orderBy: URUTAN[sort](order),
            skip: (page - 1) * limit,
            take: limit,
            select: {
                id: true,
                status: true,
                createdAt: true,
                mahasiswa: USER_RINGKAS,
                mitraDiterima: MITRA_RINGKAS,
                _count: { select: { pilihan: true } },
            },
        }),
    ])

    return {
        data: baris.map(({ _count, ...p }) => ({ ...p, jumlahPilihan: _count.pilihan })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
    }
}

/** GET /pendaftaran/:id */
export async function ambilDetail(id, user) {
    await ambilUntukAksi(id, user)
    return detail(id)
}

/** Pastikan semua mitra yang dipilih ada di database. */
async function cekMitraAda(tx, pilihan) {
    const ada = await tx.mitra.findMany({ where: { id: { in: pilihan.map((p) => p.mitraId) } }, select: { id: true } })
    const idAda = new Set(ada.map((m) => m.id))
    const errors = {}
    pilihan.forEach((p, i) => {
        if (!idAda.has(p.mitraId)) errors[`pilihan.${i}.mitraId`] = 'Mitra tidak ditemukan'
    })
    if (Object.keys(errors).length > 0) throw badRequest('Isian belum benar', errors)
}

/**
 * POST /pendaftaran (mahasiswa).
 * R2: satu mahasiswa hanya boleh punya satu pendaftaran yang belum final. Dicek di sini dengan pesan jelas;
 * kalau dua request lolos bersamaan, partial unique index milik A menolak yang kedua (→ 409 oleh errorHandler).
 */
export async function buatPendaftaran(pilihan, user) {
    return prisma.$transaction(async (tx) => {
        const aktif = await tx.pendaftaran.findFirst({
            where: { mahasiswaId: user.id, status: { notIn: STATUS_FINAL } },
            select: { id: true, status: true },
        })
        if (aktif) throw conflict(`Kamu masih punya pendaftaran yang belum selesai (#${aktif.id}, ${aktif.status})`)
        await cekMitraAda(tx, pilihan)

        const p = await tx.pendaftaran.create({
            data: { mahasiswaId: user.id, status: 'DIAJUKAN', pilihan: { create: pilihan } },
            select: { id: true },
        })
        await tulisLog(tx, { pendaftaranId: p.id, userId: user.id, aksi: 'DIBUAT', statusDari: null, statusKe: 'DIAJUKAN' })
        return detail(p.id, tx)
    })
}

/** Pendaftaran milik mahasiswa yang sedang login; selain pemiliknya → 403. */
async function ambilMilikSendiri(id, user) {
    const p = await ambilUntukAksi(id, user)
    if (p.mahasiswaId !== user.id) throw forbidden('Hanya mahasiswa pemilik yang bisa mengubah pendaftaran ini')
    return p
}

/** PUT /pendaftaran/:id — ganti pilihan mitra, hanya saat DIAJUKAN. */
export async function ubahPendaftaran(id, pilihan, user) {
    const p = await ambilMilikSendiri(id, user)
    assertTransition(p.status, 'DIAJUKAN', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DIAJUKAN', 'DIAJUKAN') // kunci baris; gagal bila koordinator baru saja memverifikasi
        await cekMitraAda(tx, pilihan)
        await tx.pilihanMitra.deleteMany({ where: { pendaftaranId: id } })
        await tx.pilihanMitra.createMany({ data: pilihan.map((x) => ({ ...x, pendaftaranId: id })) })
        await tulisLog(tx, { pendaftaranId: id, userId: user.id, aksi: 'UBAH', statusDari: 'DIAJUKAN', statusKe: 'DIAJUKAN', keterangan: 'Pilihan mitra diubah' })
        return detail(id, tx)
    })
}

/** DELETE /pendaftaran/:id — batal lunak: baris tetap ada dengan status DIBATALKAN (jejak tidak hilang). */
export async function batalkanPendaftaran(id, keterangan, user) {
    const p = await ambilMilikSendiri(id, user)
    assertTransition(p.status, 'DIBATALKAN', user.role)

    return prisma.$transaction(async (tx) => {
        await ubahStatus(tx, id, 'DIAJUKAN', 'DIBATALKAN')
        await tulisLog(tx, { pendaftaranId: id, userId: user.id, aksi: 'BATALKAN', statusDari: 'DIAJUKAN', statusKe: 'DIBATALKAN', keterangan })
        return detail(id, tx)
    })
}

/** GET /dosen/options — isi dropdown "dosen pembimbing" pada aksi Mulai. */
export function opsiDosen() {
    return prisma.user.findMany({
        where: { role: 'DOSEN' },
        select: { id: true, nama: true, nrpNip: true },
        orderBy: [{ nama: 'asc' }, { id: 'asc' }],
    })
}
