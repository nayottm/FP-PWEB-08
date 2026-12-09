import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { setAuth } from '../lib/auth-storage'
import type { Role } from '../types/api'
import { AuthProvider } from './AuthContext'
import { RequireRole } from './RequireRole'

function bukaDashboard() {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <h1>Halaman Login</h1> },
      { path: '/dashboard', element: <RequireRole roles={['KOORDINATOR']}><h1>Dashboard</h1></RequireRole> },
    ],
    { initialEntries: ['/dashboard'] },
  )
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

function loginSebagai(role: Role) {
  setAuth({ token: 't', user: { id: 1, nama: 'Uji', email: 'u@x', role, nrpNip: '1' } })
}

describe('RequireRole', () => {
  it('tanpa sesi → diarahkan ke /login', async () => {
    const router = bukaDashboard()
    expect(await screen.findByRole('heading', { name: 'Halaman Login' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('role salah → pesan tidak punya akses', async () => {
    loginSebagai('MAHASISWA')
    bukaDashboard()
    expect(await screen.findByText('Kamu tidak punya akses ke halaman ini')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument()
  })

  it('role sesuai → isi halaman tampil', async () => {
    loginSebagai('KOORDINATOR')
    bukaDashboard()
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })
})
