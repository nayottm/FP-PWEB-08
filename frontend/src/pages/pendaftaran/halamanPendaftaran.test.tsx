import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthContext'
import { setAuth } from '../../lib/auth-storage'
import { cariUser, resetMockDb } from '../../mock/db'
import { routes } from '../../routes'

// Tes tiga halaman C lewat router asli + backend tiruan (src/mock), tanpa server.

function masukSebagai(id: number) {
  const u = cariUser(id)!
  setAuth({ token: 't', user: { id: u.id, nama: u.nama, email: u.email, role: u.role, nrpNip: u.nrpNip } })
}

function buka(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK', 'true')
  resetMockDb()
})
afterEach(() => vi.unstubAllEnvs())

describe('PendaftaranListPage', () => {
  it('koordinator: tabel berisi baris, filter status masuk ke URL dan kembali ke halaman 1', async () => {
    masukSebagai(1)
    const router = buka('/pendaftaran?page=2')
    expect(await screen.findByText(/Halaman 2/)).toBeInTheDocument()
    expect(screen.getAllByRole('row').length).toBeGreaterThan(1)

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'DIAJUKAN')
    expect(router.state.location.search).toContain('status=DIAJUKAN')
    expect(router.state.location.search).not.toContain('page=2')
  })

  it('pencarian nama lewat tombol Cari', async () => {
    masukSebagai(1)
    const router = buka('/pendaftaran')
    await userEvent.type(await screen.findByRole('searchbox'), 'Dimas')
    await userEvent.click(screen.getByRole('button', { name: 'Cari' }))
    expect(router.state.location.search).toContain('q=Dimas')
    expect(await screen.findByRole('link', { name: 'Dimas Saputra' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(2) // judul kolom + 1 baris
  })
})

describe('PendaftaranFormPage', () => {
  it('kirim tanpa memilih mitra → pesan "Pilih mitra", tidak pindah halaman', async () => {
    masukSebagai(11)
    const router = buka('/pendaftaran/baru')
    await userEvent.click(await screen.findByRole('button', { name: 'Kirim pendaftaran' }))
    expect(await screen.findByText('Pilih mitra')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pendaftaran/baru')
  })

  it('Budi memilih 2 mitra → masuk ke halaman detail berstatus Diajukan', async () => {
    masukSebagai(11)
    const router = buka('/pendaftaran/baru')
    const pilih1 = await screen.findByLabelText('Mitra pilihan 1')
    await screen.findByRole('option', { name: /PT Nusantara Digital/ })
    await userEvent.selectOptions(pilih1, '1')
    await userEvent.click(screen.getByRole('button', { name: /Tambah pilihan/ }))
    await userEvent.selectOptions(screen.getByLabelText('Mitra pilihan 2'), '2')
    await userEvent.click(screen.getByRole('button', { name: 'Kirim pendaftaran' }))

    expect(await screen.findByRole('heading', { name: 'Budi Santoso' })).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/pendaftaran\/\d+$/)
    const pilihan = screen.getByRole('region', { name: 'Pilihan mitra' })
    expect(within(pilihan).getByText('PT Nusantara Digital')).toBeInTheDocument()
    expect(within(pilihan).getByText('CV Kode Kreatif')).toBeInTheDocument()
  })
})

describe('PendaftaranDetailPage', () => {
  it('mahasiswa pemilik, DIAJUKAN: ada Ubah & Batalkan, tanpa tombol koordinator', async () => {
    masukSebagai(12)
    buka('/pendaftaran/1')
    expect(await screen.findByRole('link', { name: 'Ubah pilihan mitra' })).toHaveAttribute('href', '/pendaftaran/1/ubah')
    expect(screen.getByRole('button', { name: 'Batalkan pendaftaran' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Verifikasi berkas' })).not.toBeInTheDocument()
  })

  it('koordinator memverifikasi → status Diverifikasi + muncul di riwayat', async () => {
    masukSebagai(1)
    buka('/pendaftaran/1')
    await userEvent.click(await screen.findByRole('button', { name: 'Verifikasi berkas' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ya' }))
    expect(await screen.findByText(/Berkas diverifikasi/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Terima di PT Nusantara Digital/ })).toBeInTheDocument()
    expect(screen.getByText('Memverifikasi berkas')).toBeInTheDocument()
  })

  it('DIVERIFIKASI: tombol Terima nonaktif untuk mitra yang kuotanya penuh', async () => {
    masukSebagai(1)
    buka('/pendaftaran/2') // pilihan: PT Data Samudra (kuota 0) dan PT Nusantara Digital
    expect(await screen.findByRole('button', { name: 'Terima di PT Data Samudra' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Terima di PT Nusantara Digital' })).toBeEnabled()
  })

  it('DITERIMA: Mulai KP tanpa dosen → pesan di field, lalu dengan dosen → Berjalan + logbook tampil', async () => {
    masukSebagai(1)
    buka('/pendaftaran/3')
    const tombolMulai = await screen.findByRole('button', { name: 'Mulai KP' })
    await userEvent.click(tombolMulai)
    expect(screen.getByText('Pilih dosen pembimbing')).toBeInTheDocument()

    const dosen = screen.getByLabelText('Dosen pembimbing')
    await screen.findByRole('option', { name: 'Agus Prasetyo' })
    await userEvent.selectOptions(dosen, '2')
    await userEvent.click(tombolMulai)
    expect(await screen.findByText(/KP dimulai/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mulai KP' })).not.toBeInTheDocument()
    expect(screen.getByText('Memulai KP')).toBeInTheDocument()
  })

  it('id bukan angka → pesan alamat tidak valid', async () => {
    masukSebagai(1)
    buka('/pendaftaran/abc')
    expect(await screen.findByText('Alamat pendaftaran tidak valid')).toBeInTheDocument()
  })
})
