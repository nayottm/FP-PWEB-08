import { describe, expect, it } from 'vitest'
import type { PilihanMitra } from '../../types/api'
import { barisDariDetail, cekBaris, keBody, MAKS_PILIHAN, naikkan, type BarisPilihan } from './formPilihan'

const baris = (mitraId: number | '', posisi = '', kunci = Math.random()): BarisPilihan => ({ kunci, mitraId, posisi })

describe('cekBaris (cek cepat sebelum kirim; backend tetap memeriksa ulang)', () => {
  it('satu mitra terpilih → tidak ada error', () => {
    expect(cekBaris([baris(1)])).toEqual({})
  })

  it('tidak ada baris → pesan di field "pilihan"', () => {
    expect(cekBaris([])).toEqual({ pilihan: 'Pilih minimal 1 mitra' })
  })

  it('baris tanpa mitra → pesan di baris itu, kunci sama dengan backend', () => {
    expect(cekBaris([baris(1), baris('')])).toEqual({ 'pilihan.1.mitraId': 'Pilih mitra' })
  })

  it('mitra dobel → pesan di baris kedua', () => {
    expect(cekBaris([baris(2), baris(2)])).toEqual({ 'pilihan.1.mitraId': 'Mitra tidak boleh sama' })
  })

  it(`lebih dari ${MAKS_PILIHAN} → ditolak`, () => {
    expect(cekBaris([baris(1), baris(2), baris(3), baris(4)])).toEqual({ pilihan: 'Maksimal 3 pilihan mitra' })
  })

  it('posisi lebih dari 100 huruf → ditolak', () => {
    expect(cekBaris([baris(1, 'x'.repeat(101))])).toEqual({ 'pilihan.0.posisi': 'Posisi maksimal 100 karakter' })
  })
})

describe('keBody', () => {
  it('urutan baris = prioritas; posisi kosong → tidak dikirim', () => {
    expect(keBody([baris(3, ' Backend '), baris(1, '  ')])).toEqual({
      pilihan: [
        { mitraId: 3, prioritas: 1, posisi: 'Backend' },
        { mitraId: 1, prioritas: 2 },
      ],
    })
  })
})

describe('naikkan', () => {
  it('menukar baris dengan baris di atasnya', () => {
    const awal = [baris(1, '', 1), baris(2, '', 2), baris(3, '', 3)]
    expect(naikkan(awal, 2).map((b) => b.mitraId)).toEqual([1, 3, 2])
  })

  it('baris pertama tidak bisa naik', () => {
    const awal = [baris(1), baris(2)]
    expect(naikkan(awal, 0)).toBe(awal)
  })
})

describe('barisDariDetail (mode ubah)', () => {
  it('mengurutkan dari prioritas dan menyalin posisi', () => {
    const pilihan = [
      { id: 9, prioritas: 2, posisi: null, status: 'MENUNGGU', mitra: { id: 4, nama: 'B', bidang: '', kota: '', sisaKuota: 1 } },
      { id: 8, prioritas: 1, posisi: 'Frontend', status: 'MENUNGGU', mitra: { id: 7, nama: 'A', bidang: '', kota: '', sisaKuota: 1 } },
    ] as PilihanMitra[]
    expect(barisDariDetail(pilihan).map(({ mitraId, posisi }) => ({ mitraId, posisi }))).toEqual([
      { mitraId: 7, posisi: 'Frontend' },
      { mitraId: 4, posisi: '' },
    ])
  })
})
