import { describe, expect, it } from 'vitest'
import { detailPath, PATHS, ubahPath } from './paths'

describe('paths', () => {
  it('detailPath membuat path detail dari id', () => {
    expect(detailPath(7)).toBe('/pendaftaran/7')
  })

  it('ubahPath membuat path formulir ubah dari id', () => {
    expect(ubahPath(7)).toBe('/pendaftaran/7/ubah')
  })

  it('PATHS berisi path pendaftaran sesuai rancangan', () => {
    expect(PATHS.pendaftaranList).toBe('/pendaftaran')
    expect(PATHS.pendaftaranBaru).toBe('/pendaftaran/baru')
  })
})
