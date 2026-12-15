/* eslint-disable @typescript-eslint/no-explicit-any -- JSON contoh dibaca sebagai bentuk tabel di bawah */
import type {
  AuthUser, LogAktivitas, Logbook, Mitra, PendaftaranDetail, PendaftaranRingkas,
  StatusPendaftaran, StatusPilihan, UserRingkas,
} from '../types/api'
import mitraJson from './data/mitra.json'
import pendaftaranJson from './data/pendaftaran.json'
import usersJson from './data/users.json'

// "Database" tiruan di memori, bentuknya mirip tabel Prisma: baris menyimpan ID (mahasiswaId, mitraId),
// lalu fungsi toRingkas/toDetail menggabungkannya jadi bentuk KONTRAK-API (seperti include di Prisma).
// Data kembali ke awal setiap halaman di-refresh. Cukup untuk mencoba alur, bukan pengganti backend.

export interface PilihanRow { id: number; mitraId: number; prioritas: 1 | 2 | 3; posisi: string | null; status: StatusPilihan }
export interface LogRow { id: number; aksi: string; statusDari: StatusPendaftaran | null; statusKe: StatusPendaftaran | null; keterangan: string | null; createdAt: string; userId: number }
export interface PendaftaranRow {
  id: number; mahasiswaId: number; status: StatusPendaftaran; createdAt: string
  mitraDiterimaId: number | null; dosenId: number | null; tglMulai: string | null; nilaiAkhir: number | null
  pilihan: PilihanRow[]; logbook: Logbook[]; log: LogRow[]
}

interface Db { users: AuthUser[]; passwords: Record<string, string>; mitra: Mitra[]; pendaftaran: PendaftaranRow[] }

// structuredClone: salinan baru, supaya perubahan tidak mengotori data JSON asli.
function dataAwal(): Db {
  return structuredClone({
    users: usersJson as AuthUser[],
    passwords: {},
    mitra: mitraJson as Mitra[],
    pendaftaran: pendaftaranJson as any as PendaftaranRow[],
  })
}

export let db: Db = dataAwal()

/** Kembalikan data ke awal (dipakai tes supaya tiap tes mulai dari keadaan sama). */
export function resetMockDb(): void {
  db = dataAwal()
}

export function cariUser(id: number): AuthUser | undefined {
  return db.users.find((u) => u.id === id)
}

export function cariMitra(id: number): Mitra | undefined {
  return db.mitra.find((m) => m.id === id)
}

function ringkasUser(id: number): UserRingkas {
  const u = cariUser(id)!
  return { id: u.id, nama: u.nama, nrpNip: u.nrpNip }
}

function mitraRingkas(id: number | null) {
  const m = id === null ? undefined : cariMitra(id)
  return m ? { id: m.id, nama: m.nama } : null
}

/** Satu baris tabel /pendaftaran. */
export function toRingkas(p: PendaftaranRow): PendaftaranRingkas {
  return {
    id: p.id, status: p.status, createdAt: p.createdAt,
    mahasiswa: ringkasUser(p.mahasiswaId),
    mitraDiterima: mitraRingkas(p.mitraDiterimaId),
    jumlahPilihan: p.pilihan.length,
  }
}

/** Bentuk lengkap halaman detail. Pilihan urut prioritas, log terbaru di atas (KONTRAK §2). */
export function toDetail(p: PendaftaranRow): PendaftaranDetail {
  const log: LogAktivitas[] = [...p.log]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .map(({ userId, ...isi }) => {
      const u = cariUser(userId)!
      return { ...isi, user: { id: u.id, nama: u.nama, role: u.role } }
    })
  return {
    id: p.id, status: p.status, createdAt: p.createdAt,
    mahasiswa: ringkasUser(p.mahasiswaId),
    mitraDiterima: mitraRingkas(p.mitraDiterimaId),
    dosen: p.dosenId === null ? null : ringkasUser(p.dosenId),
    tglMulai: p.tglMulai,
    nilaiAkhir: p.nilaiAkhir,
    pilihan: [...p.pilihan]
      .sort((a, b) => a.prioritas - b.prioritas)
      .map(({ mitraId, ...isi }) => ({ ...isi, mitra: { ...cariMitra(mitraId)! } })),
    logbook: [...p.logbook].sort((a, b) => a.mingguKe - b.mingguKe),
    log,
  }
}

/** Catat riwayat aksi, sama seperti backend menulis ke tabel LogAktivitas. */
export function catatLog(p: PendaftaranRow, aksi: string, ke: StatusPendaftaran, user: AuthUser, keterangan: string | null = null): void {
  const idBaru = Math.max(0, ...db.pendaftaran.flatMap((x) => x.log.map((l) => l.id))) + 1
  const statusDari = aksi === 'DIBUAT' ? null : p.status // pendaftaran baru belum punya status sebelumnya
  p.log.push({ id: idBaru, aksi, statusDari, statusKe: ke, keterangan, createdAt: new Date().toISOString(), userId: user.id })
  p.status = ke
}
