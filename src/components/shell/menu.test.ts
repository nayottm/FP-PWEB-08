import { describe, expect, it } from 'vitest'
import { inisial, MENU_PER_ROLE, menuAktif } from './menu'

describe('menuAktif', () => {
  const mhs = MENU_PER_ROLE.MAHASISWA

  it.each([
    ['/pendaftaran', '/pendaftaran'],
    ['/pendaftaran/7', '/pendaftaran'],        // detail tetap di "Pendaftaran saya"
    ['/pendaftaran/baru', '/pendaftaran/baru'], // yang paling panjang menang
    ['/xyz', null],
  ])('%s → %s', (pathname, harapan) => {
    expect(menuAktif(mhs, pathname)).toBe(harapan)
  })

  it('"/pendaftaranX" tidak dianggap cocok dengan "/pendaftaran"', () => {
    expect(menuAktif(mhs, '/pendaftaranX')).toBeNull()
  })
})

describe('inisial', () => {
  it.each([
    ['Budi Santoso', 'BS'],
    ['siti', 'S'],
    ['Andi Budi Wijaya', 'AB'],
    ['  Citra   Lestari ', 'CL'],
  ])('%s → %s', (nama, harapan) => {
    expect(inisial(nama)).toBe(harapan)
  })
})
