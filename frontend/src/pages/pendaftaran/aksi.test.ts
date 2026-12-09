import { describe, expect, it } from 'vitest'
import type { AuthUser, PendaftaranDetail, PilihanMitra, Role, StatusPendaftaran, StatusPilihan } from '../../types/api'
import { alasanTerimaNonaktif, getAksi, type AksiKey } from './aksi'

const PEMILIK_ID = 11

function user(role: Role, id = role === 'MAHASISWA' ? PEMILIK_ID : 1): AuthUser {
  return { id, nama: 'Penguji', email: 'uji@kampus.ac.id', role, nrpNip: '000' }
}

function pilihan(id: number, status: StatusPilihan, sisaKuota = 2): PilihanMitra {
  return { id, prioritas: 1, posisi: null, status, mitra: { id, nama: `Mitra ${id}`, bidang: 'TI', kota: 'Surabaya', sisaKuota } }
}

function pendaftaran(status: StatusPendaftaran, daftarPilihan: PilihanMitra[] = [pilihan(1, 'MENUNGGU'), pilihan(2, 'MENUNGGU')]): PendaftaranDetail {
  return {
    id: 1, status, createdAt: '2026-12-01T08:00:00Z',
    mahasiswa: { id: PEMILIK_ID, nama: 'Budi Santoso', nrpNip: '5025221011' },
    mitraDiterima: null, dosen: null, tglMulai: null, nilaiAkhir: null,
    pilihan: daftarPilihan, logbook: [], log: [],
  }
}

// Satu baris per baris tabel RANCANGAN §6.1, ditambah kasus "tidak boleh".
const TABEL: [string, StatusPendaftaran, AuthUser, AksiKey[]][] = [
  ['mahasiswa pemilik di DIAJUKAN', 'DIAJUKAN', user('MAHASISWA'), ['ubah', 'batalkan']],
  ['koordinator di DIAJUKAN', 'DIAJUKAN', user('KOORDINATOR'), ['verifikasi', 'tolak']],
  ['koordinator di DIVERIFIKASI (ada pilihan MENUNGGU)', 'DIVERIFIKASI', user('KOORDINATOR'), ['terima', 'tolakMitra']],
  ['koordinator di DITERIMA', 'DITERIMA', user('KOORDINATOR'), ['mulai', 'batalkanPenempatan']],
  ['koordinator di BERJALAN (bagian logbook D)', 'BERJALAN', user('KOORDINATOR'), []],
  ['dosen di SELESAI (bagian logbook D)', 'SELESAI', user('DOSEN'), []],
  ['mahasiswa BUKAN pemilik di DIAJUKAN', 'DIAJUKAN', user('MAHASISWA', 12), []],
  ['dosen di DIAJUKAN', 'DIAJUKAN', user('DOSEN'), []],
  ['dosen di DIVERIFIKASI', 'DIVERIFIKASI', user('DOSEN'), []],
  ['mahasiswa pemilik di DIVERIFIKASI (sudah tidak bisa diubah)', 'DIVERIFIKASI', user('MAHASISWA'), []],
  ['mahasiswa pemilik di DITERIMA', 'DITERIMA', user('MAHASISWA'), []],
]

describe('getAksi', () => {
  it.each(TABEL)('%s', (_nama, status, u, harapan) => {
    expect(getAksi(pendaftaran(status), u)).toEqual(harapan)
  })

  const FINAL: StatusPendaftaran[] = ['DITOLAK', 'DIBATALKAN']
  const ROLE: Role[] = ['MAHASISWA', 'KOORDINATOR', 'DOSEN']
  it.each(FINAL.flatMap((s) => ROLE.map((r) => [s, r] as const)))('status final %s, role %s → []', (status, role) => {
    expect(getAksi(pendaftaran(status), user(role))).toEqual([])
  })

  it('koordinator di DIVERIFIKASI tanpa pilihan MENUNGGU → []', () => {
    const p = pendaftaran('DIVERIFIKASI', [pilihan(1, 'DITOLAK'), pilihan(2, 'DITOLAK')])
    expect(getAksi(p, user('KOORDINATOR'))).toEqual([])
  })
})

describe('alasanTerimaNonaktif', () => {
  it('kuota masih ada → null (tombol boleh ditekan)', () => {
    expect(alasanTerimaNonaktif(pilihan(1, 'MENUNGGU', 1))).toBeNull()
  })

  it.each([0, -1])('sisaKuota %i → alasan "Kuota penuh" + jalan keluar', (sisa) => {
    expect(alasanTerimaNonaktif(pilihan(2, 'MENUNGGU', sisa))).toBe(
      'Kuota penuh. Tolak pilihan ini, atau tambah kuota Mitra 2 di halaman Mitra.',
    )
  })
})
