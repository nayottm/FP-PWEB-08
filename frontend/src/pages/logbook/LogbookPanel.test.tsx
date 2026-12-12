import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../../auth/AuthContext'
import { setAuth } from '../../lib/auth-storage'
import type { AuthUser, PendaftaranDetail } from '../../types/api'
import { LogbookPanel } from './LogbookPanel'

const mhs: AuthUser = { id: 15, nama: 'Eka', email: 'e@x', role: 'MAHASISWA', nrpNip: '1' }
const dosen: AuthUser = { id: 3, nama: 'Sari', email: 's@x', role: 'DOSEN', nrpNip: '2' }
const detail: PendaftaranDetail = {
  id: 4, status: 'BERJALAN', createdAt: '', mahasiswa: { id: 15, nama: 'Eka', nrpNip: '1' }, mitraDiterima: null,
  dosen: { id: 3, nama: 'Sari', nrpNip: '2' }, tglMulai: null, nilaiAkhir: null, pilihan: [], log: [],
  logbook: [{ id: 1, mingguKe: 1, kegiatan: 'Onboarding', status: 'MENUNGGU', catatanDosen: null, createdAt: '' }],
}

function tampil(user: AuthUser, d = detail) {
  setAuth({ token: 't', user })
  render(<AuthProvider><LogbookPanel detail={d} onBerubah={() => {}} /></AuthProvider>)
}

describe('LogbookPanel', () => {
  it('mahasiswa pemilik: form isi logbook, minggu berikutnya = 2, tanpa tombol Setujui', () => {
    tampil(mhs)
    expect(screen.getByRole('button', { name: 'Kirim logbook' })).toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Minggu ke-' })).toHaveValue(2)
    expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument()
  })

  it('dosen pembimbing: tombol Setujui + form nilai, tanpa form logbook', () => {
    tampil(dosen)
    expect(screen.getByRole('button', { name: 'Setujui' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Beri nilai & selesaikan' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kirim logbook' })).not.toBeInTheDocument()
  })

  it('status SELESAI: hanya daftar + nilai, tanpa form', () => {
    tampil(dosen, { ...detail, status: 'SELESAI', nilaiAkhir: 90 })
    expect(screen.getByText('90')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
