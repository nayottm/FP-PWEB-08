import { useState } from 'react'
import { Link } from 'react-router'
import { DataTable, type Column } from '../../components/DataTable'
import { ErrorAlert } from '../../components/ErrorAlert'
import { LABEL_ROLE } from '../../components/shell/menu'
import { TOMBOL } from '../../components/tombol'
import { useFetch } from '../../lib/useFetch'
import { PATHS } from '../../paths'
import type { Role, UserAkun } from '../../types/api'

const WARNA_PERAN: Record<Role, string> = {
  MAHASISWA: 'border-its-biru/30 bg-its-biru-pucat text-its-biru-tua',
  DOSEN: 'border-its-biru-tua/30 bg-st-proses-latar text-its-biru-tua',
  KOORDINATOR: 'border-its-kuning bg-its-kuning-muda text-st-menunggu',
}

// /pengguna (khusus koordinator): daftar akun + pencarian + filter peran + tombol buat akun baru.
export function PenggunaListPage() {
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const { data, error, isLoading, reload } = useFetch<UserAkun[]>('/users', { q, role })

  const kolom: Column<UserAkun>[] = [
    {
      header: 'Nama',
      render: (u) => <span className="font-bold text-tinta">{u.nama}</span>,
    },
    {
      header: 'NRP / NIP',
      render: (u) => <span className="font-mono text-sm text-tinta tabular-nums">{u.nrpNip}</span>,
    },
    {
      header: 'Email',
      render: (u) => <span className="text-sm text-redup">{u.email}</span>,
    },
    {
      header: 'Peran',
      render: (u) => (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${WARNA_PERAN[u.role]}`}>
          {LABEL_ROLE[u.role]}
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
            Manajemen Akun
          </span>
          <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
            <span className="tabular-nums">{data ? data.length : '–'}</span> Pengguna
          </h1>
        </div>
        <Link to={PATHS.penggunaBaru} className={TOMBOL.utama}>+ Tambah akun</Link>
      </header>

      <div className="flex flex-wrap items-end gap-4 rounded-panel border border-garis bg-permukaan p-4 shadow-[0_1px_3px_rgba(18,123,190,0.05)]">
        <label className="grid min-w-60 flex-1 max-w-md gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-redup">Cari</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nama, email, atau NRP/NIP"
            className="h-10 rounded-kontrol border border-batas bg-latar/40 px-3.5 text-sm text-tinta transition-colors placeholder:text-redup/60 focus:border-its-biru focus:bg-permukaan"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-redup">Peran</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-10 min-w-48 rounded-kontrol border border-batas bg-latar/40 px-3 text-sm font-medium text-tinta transition-colors focus:border-its-biru focus:bg-permukaan"
          >
            <option value="">Semua peran</option>
            <option value="MAHASISWA">Mahasiswa</option>
            <option value="DOSEN">Dosen pembimbing</option>
            <option value="KOORDINATOR">Koordinator KP</option>
          </select>
        </label>

        {(q || role) && (
          <button
            type="button"
            onClick={() => { setQ(''); setRole('') }}
            className="h-10 cursor-pointer rounded-kontrol px-3 text-sm font-semibold text-its-biru transition-colors hover:bg-its-biru-pucat hover:text-its-biru-tua"
          >
            Hapus filter
          </button>
        )}
      </div>

      {error ? (
        <ErrorAlert error={error} onRetry={reload} />
      ) : (
        <DataTable
          columns={kolom}
          rows={data ?? []}
          getRowKey={(u) => u.id}
          isLoading={isLoading && !data}
          emptyText={q || role ? 'Tidak ada pengguna yang cocok.' : 'Belum ada pengguna.'}
        />
      )}
    </div>
  )
}
