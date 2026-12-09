import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from './routes'

// Membuka route di "browser tiruan" (memory router) tanpa server.
function bukaHalaman(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('routes', () => {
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

  it('alamat tak dikenal menampilkan "Halaman tidak ditemukan"', async () => {
    bukaHalaman('/xyz')
    expect(await screen.findByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeInTheDocument()
  })
})
