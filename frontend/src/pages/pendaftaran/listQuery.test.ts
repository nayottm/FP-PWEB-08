import { describe, expect, it } from 'vitest'
import { adaFilter, gantiFilter, gantiSort, parseListQuery, toSearchParams } from './listQuery'

const parse = (s: string) => parseListQuery(new URLSearchParams(s))

describe('parseListQuery', () => {
  it('URL kosong → default page 1, urut createdAt terbaru', () => {
    expect(parse('')).toEqual({ page: 1, sort: 'createdAt', order: 'desc' })
  })

  it('membaca semua filter yang sah', () => {
    expect(parse('q=budi&status=DITERIMA&mitraId=2&sort=nama&order=asc&page=3')).toEqual({
      q: 'budi', status: 'DITERIMA', mitraId: 2, sort: 'nama', order: 'asc', page: 3,
    })
  })

  it('page rusak (abc, 0, -2, 1.5) → 1', () => {
    for (const page of ['abc', '0', '-2', '1.5']) expect(parse(`page=${page}`).page).toBe(1)
  })

  it('status/sort/order tak dikenal → dibuang/default, bukan error', () => {
    expect(parse('status=XYZ&sort=password&order=naik')).toEqual({ page: 1, sort: 'createdAt', order: 'desc' })
  })

  it('mitraId bukan angka → dibuang', () => {
    expect(parse('mitraId=abc').mitraId).toBeUndefined()
  })

  it('q hanya spasi → dibuang', () => {
    expect(parse('q=%20%20').q).toBeUndefined()
  })
})

describe('toSearchParams', () => {
  it('membuang nilai kosong', () => {
    const sp = toSearchParams({ q: '', status: undefined, page: 2, sort: 'nama', order: 'asc' })
    expect(sp.toString()).toBe('sort=nama&order=asc&page=2')
  })

  it('bolak-balik parse → to → parse hasilnya sama', () => {
    const awal = parse('q=citra&status=DIAJUKAN&mitraId=4&sort=nrp&order=asc&page=2')
    expect(parseListQuery(toSearchParams(awal))).toEqual(awal)
  })
})

describe('gantiFilter', () => {
  it('mengganti filter dan kembali ke halaman 1', () => {
    const awal = parse('q=budi&page=4')
    expect(gantiFilter(awal, { status: 'DITERIMA' })).toMatchObject({ q: 'budi', status: 'DITERIMA', page: 1 })
  })

  it('undefined menghapus filter dari URL', () => {
    const hasil = gantiFilter(parse('status=DITERIMA'), { status: undefined })
    expect(toSearchParams(hasil).has('status')).toBe(false)
  })
})

describe('gantiSort', () => {
  it('kolom sama → arah dibalik, halaman 1', () => {
    expect(gantiSort(parse('sort=nama&order=asc&page=3'), 'nama')).toMatchObject({ sort: 'nama', order: 'desc', page: 1 })
  })

  it('kolom baru → asc (A→Z)', () => {
    expect(gantiSort(parse(''), 'nrp')).toMatchObject({ sort: 'nrp', order: 'asc' })
  })

  it('kembali ke tanggal → desc (terbaru dulu)', () => {
    expect(gantiSort(parse('sort=nama'), 'createdAt')).toMatchObject({ sort: 'createdAt', order: 'desc' })
  })
})

describe('adaFilter', () => {
  it('sort dan page bukan filter', () => {
    expect(adaFilter(parse('sort=nama&page=2'))).toBe(false)
    expect(adaFilter(parse('mitraId=1'))).toBe(true)
  })
})
