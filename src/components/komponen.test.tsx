import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../lib/api-error'
import { DataTable, type Column } from './DataTable'
import { ErrorAlert } from './ErrorAlert'
import { Pagination } from './Pagination'
import { StatusBadge } from './StatusBadge'
import { LABEL_STATUS, WARNA_STATUS, type SemuaStatus } from './warnaStatus'

describe('StatusBadge', () => {
  const semua = Object.keys(LABEL_STATUS) as SemuaStatus[]

  it.each(semua)('%s punya label dan warna sendiri', (status) => {
    render(<StatusBadge status={status} />)
    const cap = screen.getByText(LABEL_STATUS[status])
    expect(WARNA_STATUS[status]).toMatch(/text-st-/)
    expect(cap.className).toContain(WARNA_STATUS[status])
  })

  it('status final bergaris putus-putus, status aktif tidak', () => {
    for (const s of ['SELESAI', 'DITOLAK', 'DIBATALKAN', 'GUGUR'] as const) expect(WARNA_STATUS[s]).toContain('border-dashed')
    for (const s of ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN'] as const) expect(WARNA_STATUS[s]).not.toContain('border-dashed')
  })
})

describe('ErrorAlert', () => {
  it('error null → tidak merender apa pun', () => {
    const { container } = render(<ErrorAlert error={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('ada error → role="alert" berisi message + petunjuk', () => {
    render(<ErrorAlert error={new ApiError(409, 'Kuota penuh')} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Kuota penuh')
    expect(alert).toHaveTextContent('Data di halaman ini sudah dimuat ulang.')
    expect(screen.queryByRole('button', { name: 'Coba lagi' })).not.toBeInTheDocument()
  })

  it('klik "Coba lagi" memanggil onRetry', async () => {
    const onRetry = vi.fn()
    render(<ErrorAlert error={new ApiError(0, 'Tidak bisa terhubung ke server')} onRetry={onRetry} />)
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('Pagination', () => {
  it('halaman 1 → Sebelumnya nonaktif; teks posisi tampil', () => {
    render(<Pagination page={1} totalPages={3} total={25} onPageChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeEnabled()
    expect(screen.getByText('Halaman 1 dari 3 (25 data)')).toBeInTheDocument()
  })

  it('halaman terakhir → Berikutnya nonaktif', () => {
    render(<Pagination page={3} totalPages={3} total={25} onPageChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled()
  })

  it('totalPages 1 → tidak tampil', () => {
    const { container } = render(<Pagination page={1} totalPages={1} total={4} onPageChange={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('klik Berikutnya → onPageChange(page + 1)', async () => {
    const onPageChange = vi.fn()
    render(<Pagination page={2} totalPages={3} total={25} onPageChange={onPageChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Berikutnya' }))
    expect(onPageChange).toHaveBeenCalledWith(3)
  })
})

describe('DataTable', () => {
  interface Baris { id: number; nama: string; nrp: string }
  const kolom: Column<Baris>[] = [
    { header: 'NRP', render: (r) => r.nrp, sortKey: 'nrp' },
    { header: 'Nama', render: (r) => r.nama, sortKey: 'nama' },
    { header: 'Catatan', render: () => '-' },
  ]
  const data: Baris[] = [{ id: 1, nama: 'Budi', nrp: '111' }, { id: 2, nama: 'Citra', nrp: '222' }]
  const dasar = { columns: kolom, getRowKey: (r: Baris) => r.id, emptyText: 'Belum ada pendaftaran' }

  it('isLoading → 5 baris skeleton, data tidak tampil', () => {
    render(<DataTable {...dasar} rows={data} isLoading />)
    expect(screen.getAllByRole('row', { hidden: true })).toHaveLength(1 + 5)
    expect(screen.queryByText('Budi')).not.toBeInTheDocument()
  })

  it('rows kosong → emptyText', () => {
    render(<DataTable {...dasar} rows={[]} isLoading={false} />)
    expect(screen.getByText('Belum ada pendaftaran')).toBeInTheDocument()
  })

  it('klik header ber-sortKey → onSortChange("nama"); aria-sort sesuai', async () => {
    const onSortChange = vi.fn()
    render(<DataTable {...dasar} rows={data} isLoading={false} sort={{ by: 'nama', order: 'asc' }} onSortChange={onSortChange} />)
    expect(screen.getByRole('columnheader', { name: /Nama/ })).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('columnheader', { name: /NRP/ })).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: 'Catatan' })).not.toHaveAttribute('aria-sort')
    await userEvent.click(screen.getByRole('button', { name: /Nama/ }))
    expect(onSortChange).toHaveBeenCalledWith('nama')
  })

  it('order desc → aria-sort descending; klik baris memanggil onRowClick', async () => {
    const onRowClick = vi.fn()
    render(<DataTable {...dasar} rows={data} isLoading={false} sort={{ by: 'nrp', order: 'desc' }} onSortChange={vi.fn()} onRowClick={onRowClick} />)
    expect(screen.getByRole('columnheader', { name: /NRP/ })).toHaveAttribute('aria-sort', 'descending')
    await userEvent.click(within(screen.getAllByRole('row')[2]).getByText('Citra'))
    expect(onRowClick).toHaveBeenCalledWith(data[1])
  })
})
