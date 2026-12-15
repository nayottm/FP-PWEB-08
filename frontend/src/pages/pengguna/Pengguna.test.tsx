import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../auth/AuthContext'
import { api } from '../../lib/api'
import { setAuth } from '../../lib/auth-storage'
import { resetMockDb } from '../../mock/db'
import type { LoginResponse } from '../../types/api'
import { PenggunaFormPage } from './PenggunaFormPage'
import { PenggunaListPage } from './PenggunaListPage'

const KOORDINATOR = {
  id: 1,
  nama: 'Rina Wulandari',
  email: 'koordinator@sikap.test',
  role: 'KOORDINATOR' as const,
  nrpNip: '198001012005012001',
}

function buka(awal: '/pengguna' | '/pengguna/baru') {
  setAuth({ token: 'mock-token-1', user: KOORDINATOR })
  const router = createMemoryRouter(
    [
      { path: '/pengguna', element: <PenggunaListPage /> },
      { path: '/pengguna/baru', element: <PenggunaFormPage /> },
    ],
    { initialEntries: [awal] },
  )
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK', 'true')
  resetMockDb()
})

afterEach(() => vi.unstubAllEnvs())

describe('Manajemen Akun Pengguna (Koordinator)', () => {
  it('daftar pengguna tampil dan bisa difilter berdasarkan peran', async () => {
    buka('/pengguna')
    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument()
    expect(screen.getByText('Agus Prasetyo')).toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Peran'), 'DOSEN')
    expect(await screen.findByText('Agus Prasetyo')).toBeInTheDocument()
    expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument()
  })

  it('buat akun dosen baru → tersimpan, kembali ke daftar, dan bisa langsung login', async () => {
    const router = buka('/pengguna/baru')
    await userEvent.selectOptions(screen.getByLabelText('Peran'), 'DOSEN')
    expect(screen.getByLabelText('NIP')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Nama lengkap'), 'Dr. Hendra Kusuma')
    await userEvent.type(screen.getByLabelText('NIP'), '198501012010121009')
    await userEvent.type(screen.getByLabelText('Email'), 'hendra.dosen@sikap.test')
    await userEvent.type(screen.getByLabelText('Password'), 'rahasia123')
    await userEvent.type(screen.getByLabelText('Konfirmasi password'), 'rahasia123')
    await userEvent.click(screen.getByRole('button', { name: 'Buat akun' }))

    expect(await screen.findByText('Dr. Hendra Kusuma')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pengguna')

    // Pastikan akun baru bisa langsung login dengan password yang dibuat koordinator
    const loginRes = await api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { email: 'hendra.dosen@sikap.test', password: 'rahasia123' },
    })
    expect(loginRes.user.role).toBe('DOSEN')
    expect(loginRes.user.nama).toBe('Dr. Hendra Kusuma')
  })

  it('konfirmasi password tidak cocok → tampil pesan error', async () => {
    buka('/pengguna/baru')
    await userEvent.type(screen.getByLabelText('Nama lengkap'), 'Raka Pratama')
    await userEvent.type(screen.getByLabelText('NRP'), '5027259099')
    await userEvent.type(screen.getByLabelText('Email'), 'raka@sikap.test')
    await userEvent.type(screen.getByLabelText('Password'), 'rahasia123')
    await userEvent.type(screen.getByLabelText('Konfirmasi password'), 'beda123')
    await userEvent.click(screen.getByRole('button', { name: 'Buat akun' }))

    expect(screen.getByText('Konfirmasi password tidak cocok')).toBeInTheDocument()
  })

  it('email & NRP duplikat → tampil pesan konflik per field', async () => {
    buka('/pengguna/baru')
    await userEvent.type(screen.getByLabelText('Nama lengkap'), 'Duplikat')
    await userEvent.type(screen.getByLabelText('NRP'), '5027251001')
    await userEvent.type(screen.getByLabelText('Email'), 'budi@sikap.test')
    await userEvent.type(screen.getByLabelText('Password'), 'rahasia123')
    await userEvent.type(screen.getByLabelText('Konfirmasi password'), 'rahasia123')
    await userEvent.click(screen.getByRole('button', { name: 'Buat akun' }))

    expect(await screen.findByText('Email sudah terdaftar')).toBeInTheDocument()
    expect(screen.getByText('NRP sudah terdaftar')).toBeInTheDocument()
  })
})
