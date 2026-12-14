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

// /mitra (hanya koordinator): daftar mitra + cari + hapus. Tambah/ubah di MitraFormPage.
export function MitraListPage() {
  const [q, setQ] = useState('')
  const { data, error, isLoading, reload } = useFetch<Mitra[]>('/mitra', { q })
  const [errorAksi, setErrorAksi] = useState<ApiError | null>(null)

  async function hapus(m: Mitra) {
    setErrorAksi(null)
    try {
      await api(`/mitra/${m.id}`, { method: 'DELETE' })
    } catch (e) {
      setErrorAksi(e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan'))
    }
    reload()
  }

  const kolom: Column<Mitra>[] = [
    {
      header: 'Nama',
      render: (m) => (
        <Link to={mitraEditPath(m.id)} className="font-bold text-its-biru hover:text-its-biru-tua hover:underline">
          {m.nama}
        </Link>
      ),
    },
    {
      header: 'Bidang',
      render: (m) => (
        <span className="inline-flex rounded-full bg-its-biru-pucat px-2.5 py-0.5 text-xs font-semibold text-its-biru-tua">
          {m.bidang}
        </span>
      ),
    },
    { header: 'Kota', render: (m) => <span className="text-tinta">{m.kota}</span> },
    {
      header: 'Kuota',
      render: (m) => {
        const terisi = m.kuota - m.sisaKuota
        const persen = m.kuota === 0 ? 0 : (terisi / m.kuota) * 100
        const penuh = m.sisaKuota === 0
        return (
          <div className="grid min-w-36 gap-1">
            <span className="font-mono text-sm whitespace-nowrap tabular-nums">
              <span className="font-semibold text-tinta">{terisi}/{m.kuota}</span>{' '}
              <span className="text-redup">·</span>{' '}
              <span className={penuh ? 'font-bold text-bahaya' : 'text-redup'}>
                {penuh ? 'penuh' : `sisa ${m.sisaKuota}`}
              </span>
            </span>
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-its-biru-pucat" aria-hidden="true">
              <span
                className={`block h-full rounded-full ${penuh ? 'bg-bahaya' : 'bg-its-biru'}`}
                style={{ width: `${persen}%` }}
              />
            </span>
          </div>
        )
      },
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
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-its-biru-pucat px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-its-biru">
            <span className="size-1.5 rounded-full bg-its-kuning" aria-hidden="true" />
            Mitra KP
          </span>
          <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
            <span className="tabular-nums">{data ? data.length : '–'}</span> Mitra
          </h1>
        </div>
        <Link to={PATHS.mitraBaru} className={TOMBOL.utama}>+ Tambah mitra</Link>
      </header>

      <div className="rounded-panel border border-garis bg-permukaan p-4 shadow-[0_1px_3px_rgba(18,123,190,0.05)]">
        <label className="grid max-w-md gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-redup">Cari</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nama, bidang, atau kota"
            className="h-10 rounded-kontrol border border-batas bg-latar/40 px-3.5 text-sm text-tinta transition-colors placeholder:text-redup/60 focus:border-its-biru focus:bg-permukaan"
          />
        </label>
      </div>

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
