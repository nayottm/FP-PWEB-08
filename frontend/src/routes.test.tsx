import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from './auth/AuthContext'
import { setAuth } from './lib/auth-storage'
import { routes } from './routes'

// Membuka route di "browser tiruan" (memory router) tanpa server.
function bukaHalaman(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

describe('routes', () => {
  // Halaman pendaftaran butuh login; anggap mahasiswa sudah login.
  beforeEach(() => {
    setAuth({ token: 't', user: { id: 12, nama: 'Budi', email: 'b@x', role: 'MAHASISWA', nrpNip: '1' } })
  })

  it('/pendaftaran menampilkan halaman daftar', async () => {
    bukaHalaman('/pendaftaran')
    expect(await screen.findByRole('heading', { name: 'Daftar Pendaftaran' })).toBeInTheDocument()
  })

  it('/pendaftaran/baru membuka formulir, bukan detail', async () => {
    bukaHalaman('/pendaftaran/baru')
    expect(await screen.findByRole('heading', { name: 'Daftar KP' })).toBeInTheDocument()
  })

  it('/ diarahkan ke /pendaftaran', async () => {
    const router = bukaHalaman('/')
    await screen.findByRole('heading', { name: 'Daftar Pendaftaran' })
    expect(router.state.location.pathname).toBe('/pendaftaran')
  })

  it('mahasiswa membuka /dashboard → pesan tidak punya akses', async () => {
    bukaHalaman('/dashboard')
    expect(await screen.findByText('Kamu tidak punya akses ke halaman ini')).toBeInTheDocument()
  })

  it('alamat tak dikenal menampilkan "Halaman tidak ditemukan"', async () => {
    bukaHalaman('/xyz')
    expect(await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeInTheDocument()
  })
})
