import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { getAuth } from '../lib/auth-storage'
import { DevRoleSwitcher } from './DevRoleSwitcher'

function tampilkan() {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <DevRoleSwitcher /> },
      { path: '/pendaftaran', element: <h1>Daftar</h1> },
    ],
    { initialEntries: ['/login'] },
  )
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

afterEach(() => vi.unstubAllEnvs())

describe('DevRoleSwitcher', () => {
  it('mock mati → tidak tampil', () => {
    vi.stubEnv('VITE_USE_MOCK', 'false')
    tampilkan()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('mock aktif → pilih akun menyimpan sesi dan pindah ke /pendaftaran', async () => {
    vi.stubEnv('VITE_USE_MOCK', 'true')
    const router = tampilkan()
    await userEvent.selectOptions(screen.getByRole('combobox'), 'Budi Santoso · MAHASISWA')
    expect(getAuth()?.user.nama).toBe('Budi Santoso')
    expect(router.state.location.pathname).toBe('/pendaftaran')
  })
})
