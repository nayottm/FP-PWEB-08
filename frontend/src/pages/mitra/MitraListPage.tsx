import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmButton } from '../../components/ConfirmButton'
import { DataTable, type Column } from '../../components/DataTable'
import { ErrorAlert } from '../../components/ErrorAlert'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import { useFetch } from '../../lib/useFetch'
import { mitraEditPath, PATHS } from '../../paths'
import type { Mitra } from '../../types/api'

// /mitra (milik D, hanya koordinator): daftar mitra + cari + hapus. Tambah/ubah di MitraFormPage.
export function MitraListPage() {
  const [q, setQ] = useState('')
  const { data, error, isLoading, reload } = useFetch<Mitra[]>('/mitra', { q })
  const [errorAksi, setErrorAksi] = useState<ApiError | null>(null)

  async function hapus(m: Mitra) {
    setErrorAksi(null)
    try {
      await api(`/mitra/${m.id}`, { method: 'DELETE' })
    } catch (e) {
      // Mis. 409 "Mitra sudah dipakai pendaftaran": tampilkan, data tidak berubah.
      setErrorAksi(e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan'))
    }
    reload()
  }

  const kolom: Column<Mitra>[] = [
    {
      header: 'Nama',
      render: (m) => <Link to={mitraEditPath(m.id)} className="font-bold text-stempel hover:underline">{m.nama}</Link>,
    },
    { header: 'Bidang', render: (m) => m.bidang },
    { header: 'Kota', render: (m) => m.kota },
    {
      header: 'Kuota',
      render: (m) => (
        <span className="font-mono whitespace-nowrap tabular-nums">
          {m.kuota - m.sisaKuota}/{m.kuota} ·{' '}
          <span className={m.sisaKuota === 0 ? 'font-bold text-bahaya' : ''}>{m.sisaKuota === 0 ? 'penuh' : `sisa ${m.sisaKuota}`}</span>
        </span>
      ),
    },
    {
      header: 'Aksi',
      render: (m) => (
        <span className="flex flex-wrap items-start gap-2">
          <Link to={mitraEditPath(m.id)} className={TOMBOL.garis}>Ubah</Link>
          <ConfirmButton
            label="Hapus"
            variant="danger"
            confirmText={`Hapus ${m.nama}? Mitra yang sudah dipakai pendaftaran tidak bisa dihapus.`}
            onConfirm={() => hapus(m)}
          />
        </span>
      ),
    },
  ]

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.04em] text-redup">Mitra KP</p>
          <h1 className="mt-1 text-4xl leading-[1.05] font-bold tracking-[-0.02em] md:text-5xl">
            <span className="tabular-nums">{data ? data.length : '–'}</span> Mitra
          </h1>
        </div>
        <Link to={PATHS.mitraBaru} className={TOMBOL.utama}>+ Tambah mitra</Link>
      </header>

      <label className="grid max-w-md gap-1">
        <span className="text-xs font-semibold uppercase tracking-[0.04em] text-redup">Cari</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nama, bidang, atau kota"
          className="h-10 border border-batas bg-permukaan px-3"
        />
      </label>

      <ErrorAlert error={errorAksi} />

      {error ? (
        <ErrorAlert error={error} onRetry={reload} />
      ) : (
        <DataTable
          columns={kolom}
          rows={data ?? []}
          getRowKey={(m) => m.id}
          isLoading={isLoading && !data}
          emptyText={q ? 'Tidak ada mitra yang cocok.' : 'Belum ada mitra.'}
        />
      )}
    </div>
  )
}
