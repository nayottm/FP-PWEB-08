import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { getAuth, setAuth } from '../lib/auth-storage'
import type { AuthUser, Role } from '../types/api'
import { AppLayout } from './AppLayout'

const AKUN: Record<Role, AuthUser> = {
  MAHASISWA: { id: 12, nama: 'Budi Santoso', email: 'b@x', role: 'MAHASISWA', nrpNip: '1' },
  KOORDINATOR: { id: 1, nama: 'Siti Rahma', email: 's@x', role: 'KOORDINATOR', nrpNip: '2' },
  DOSEN: { id: 3, nama: 'Andi Wijaya', email: 'a@x', role: 'DOSEN', nrpNip: '3' },
}

// Kerangka + satu halaman isi; /login sebagai tujuan setelah Keluar.
function bukaShell(role: Role, path = '/pendaftaran') {
  setAuth({ token: 't', user: AKUN[role] })
  const router = createMemoryRouter(
    [
      { path: '/login', element: <h1>Halaman login</h1> },
      { element: <AppLayout />, children: [{ path: '*', element: <h1>Isi halaman</h1> }] },
    ],
    { initialEntries: [path] },
  )
  render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
  return router
}

function namaMenu(): string[] {
  const nav = screen.getByRole('navigation', { name: 'Menu utama' })
  return within(nav).getAllByRole('link').map((a) => a.textContent ?? '')
}

describe('AppLayout (app shell)', () => {
  it('mahasiswa hanya melihat menu mahasiswa', () => {
    bukaShell('MAHASISWA')
    expect(namaMenu()).toEqual(['Pendaftaran saya', 'Daftar KP'])
  })

  it('koordinator melihat Dashboard, Pendaftaran, Mitra, Pengguna', () => {
    bukaShell('KOORDINATOR')
    expect(namaMenu()).toEqual(['Dashboard', 'Pendaftaran', 'Mitra', 'Pengguna'])
  })

  it('dosen hanya melihat Mahasiswa bimbingan', () => {
    bukaShell('DOSEN')
    expect(namaMenu()).toEqual(['Mahasiswa bimbingan'])
  })

  it('menu yang sedang dibuka ditandai aria-current="page"', () => {
    bukaShell('MAHASISWA', '/pendaftaran/baru')
    expect(screen.getByRole('link', { name: 'Daftar KP' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Pendaftaran saya' })).not.toHaveAttribute('aria-current')
  })

  it('topbar menampilkan nama dan peran', () => {
    bukaShell('KOORDINATOR')
    expect(screen.getByText('Siti Rahma')).toBeInTheDocument()
    expect(screen.getByText('Koordinator KP')).toBeInTheDocument()
  })

  it('Keluar menghapus sesi dan pindah ke /login', async () => {
    const router = bukaShell('MAHASISWA')
    await userEvent.click(screen.getByRole('button', { name: 'Keluar' }))
    expect(getAuth()).toBeNull()
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByRole('heading', { name: 'Halaman login' })).toBeInTheDocument()
  })

  it('hamburger membuka laci menu, tombol Tutup menu menutupnya', async () => {
    bukaShell('MAHASISWA')
    const hamburger = screen.getByRole('button', { name: 'Buka menu' })
    expect(hamburger).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(hamburger)
    expect(hamburger).toHaveAttribute('aria-expanded', 'true')
    const tutup = screen.getByRole('button', { name: 'Tutup menu' })
    expect(tutup).toHaveFocus()

    await userEvent.click(tutup)
    expect(hamburger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Tutup menu' })).not.toBeInTheDocument()
    expect(hamburger).toHaveFocus()
  })

  it('laci menu tertutup dengan Esc dan saat item menu diklik', async () => {
    bukaShell('MAHASISWA')
    const hamburger = screen.getByRole('button', { name: 'Buka menu' })

    await userEvent.click(hamburger)
    await userEvent.keyboard('{Escape}')
    expect(hamburger).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(hamburger)
    await userEvent.click(screen.getByRole('link', { name: 'Daftar KP' }))
    expect(hamburger).toHaveAttribute('aria-expanded', 'false')
  })

  it('tanpa sesi diarahkan ke /login', () => {
    const router = createMemoryRouter(
      [
        { path: '/login', element: <h1>Halaman login</h1> },
        { element: <AppLayout />, children: [{ path: '*', element: <h1>Isi</h1> }] },
      ],
      { initialEntries: ['/pendaftaran'] },
    )
    render(<AuthProvider><RouterProvider router={router} /></AuthProvider>)
    expect(router.state.location.pathname).toBe('/login')
  })
})
