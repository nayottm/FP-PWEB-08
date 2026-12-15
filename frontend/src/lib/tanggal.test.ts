import { describe, expect, it } from 'vitest'
import { formatTanggal, formatWaktu, hariIniWib } from './tanggal'

describe('tanggal', () => {
  it('formatTanggal memakai WIB: 1 Okt 23.00 UTC = 2 Okt WIB', () => {
    expect(formatTanggal('2026-10-01T23:00:00.000Z')).toBe('2 Okt 2026')
  })

  it('formatWaktu menambah jam WIB', () => {
    expect(formatWaktu('2026-10-01T03:00:00.000Z')).toBe('1 Okt 2026, 10.00')
  })

  it('nilai kosong atau rusak → "–"', () => {
    expect(formatTanggal(null)).toBe('–')
    expect(formatTanggal('bukan tanggal')).toBe('–')
    expect(formatWaktu(undefined)).toBe('–')
  })

  it('hariIniWib: 31 Des 20.00 UTC sudah 1 Jan di WIB', () => {
    expect(hariIniWib(new Date('2026-12-31T20:00:00.000Z'))).toBe('2027-01-01')
  })
})
