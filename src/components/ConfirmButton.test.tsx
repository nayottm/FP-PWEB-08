import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmButton } from './ConfirmButton'

// onConfirm yang baru selesai saat kita panggil selesai(), supaya keadaan "Memproses…" bisa diperiksa.
function janjiTertunda() {
  let selesai = () => {}
  const fn = vi.fn(() => new Promise<void>((resolve) => { selesai = resolve }))
  return { fn, selesai: () => selesai() }
}

describe('ConfirmButton', () => {
  it('klik → konfirmasi tampil, fokus di Ya', async () => {
    render(<ConfirmButton label="Verifikasi" confirmText="Verifikasi berkas Budi?" onConfirm={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Verifikasi' }))
    expect(screen.getByText('Verifikasi berkas Budi?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ya' })).toHaveFocus()
  })

  it('Batal → kembali ke tombol awal tanpa memanggil onConfirm, fokus kembali', async () => {
    const onConfirm = vi.fn()
    render(<ConfirmButton label="Verifikasi" confirmText="Yakin?" onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Verifikasi' }))
    await userEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(screen.queryByText('Yakin?')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Verifikasi' })).toHaveFocus()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('Ya diklik dua kali cepat → onConfirm hanya dipanggil sekali', async () => {
    const { fn, selesai } = janjiTertunda()
    render(<ConfirmButton label="Terima di Mitra A" confirmText="Yakin?" onConfirm={fn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Terima di Mitra A' }))
    const ya = screen.getByRole('button', { name: 'Ya' })
    await userEvent.dblClick(ya)
    expect(fn).toHaveBeenCalledTimes(1)
    selesai()
    expect(await screen.findByRole('button', { name: 'Terima di Mitra A' })).toBeInTheDocument()
  })

  it('selama proses: tombol nonaktif "Memproses…" dan Batal hilang', async () => {
    const { fn, selesai } = janjiTertunda()
    render(<ConfirmButton label="Verifikasi" confirmText="Yakin?" onConfirm={fn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Verifikasi' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ya' }))
    expect(screen.getByRole('button', { name: 'Memproses…' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Batal' })).not.toBeInTheDocument()
    selesai()
    expect(await screen.findByRole('button', { name: 'Verifikasi' })).toBeEnabled()
  })

  it('disabled + keterangan → tombol nonaktif dan alasannya terhubung lewat aria-describedby', async () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmButton label="Terima di Mitra B" confirmText="Yakin?" onConfirm={onConfirm} disabled
        keterangan="Kuota penuh. Tolak pilihan ini, atau tambah kuota Mitra B di halaman Mitra." />,
    )
    const tombol = screen.getByRole('button', { name: 'Terima di Mitra B' })
    expect(tombol).toBeDisabled()
    expect(tombol).toHaveAccessibleDescription('Kuota penuh. Tolak pilihan ini, atau tambah kuota Mitra B di halaman Mitra.')
    await userEvent.click(tombol)
    expect(screen.queryByText('Yakin?')).not.toBeInTheDocument()
  })
})
