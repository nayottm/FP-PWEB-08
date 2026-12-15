import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { DataTable, type Column } from '../../components/DataTable'
import { ErrorAlert } from '../../components/ErrorAlert'
import { Pagination } from '../../components/Pagination'
import { StatusBadge } from '../../components/StatusBadge'
import { TOMBOL } from '../../components/tombol'
import { LABEL_STATUS } from '../../components/warnaStatus'
import { formatTanggal } from '../../lib/tanggal'
import { useFetch } from '../../lib/useFetch'
import { detailPath, PATHS } from '../../paths'
import type { MitraOption, Paginated, PendaftaranListQuery, PendaftaranRingkas, Role, StatusPendaftaran } from '../../types/api'
import { adaFilter, gantiFilter, gantiSort, parseListQuery, toSearchParams } from './listQuery'

const SEMUA_STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const LABEL = 'text-xs font-semibold uppercase tracking-[0.06em] text-redup'
const KONTROL =
  'h-10 rounded-kontrol border border-batas bg-latar/40 px-3 text-sm text-tinta transition-colors focus:border-its-biru focus:bg-permukaan'

// /pendaftaran (semua peran). Backend yang membatasi isi: mahasiswa hanya miliknya, dosen hanya bimbingannya.
// Filter, urutan, dan halaman disimpan di URL (lihat listQuery.ts), jadi bisa di-refresh dan dibagikan.
export function PendaftaranListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = parseListQuery(searchParams)

  // Data tabel. Objek query yang sama dengan URL langsung dikirim sebagai query string ke backend.
  const { data, error, isLoading, reload } = useFetch<Paginated<PendaftaranRingkas>>('/pendaftaran', { ...query })
  // Pilihan dropdown filter mitra. Mahasiswa tidak perlu filter ini (datanya hanya miliknya sendiri).
  const bisaFilterMitra = user?.role !== 'MAHASISWA'
  const mitra = useFetch<MitraOption[]>(bisaFilterMitra ? '/mitra/options' : null)

  function pakai(baru: PendaftaranListQuery) {
    setSearchParams(toSearchParams(baru))
  }

  const kolom: Column<PendaftaranRingkas>[] = [
    {
      header: 'Mahasiswa',
      sortKey: 'nama',
      render: (p) => (
        // Link tetap ada (bisa dibuka di tab baru dan dipakai keyboard), walau seluruh baris juga bisa diklik.
        <Link
          to={detailPath(p.id)}
          onClick={(e) => e.stopPropagation()}
          className="font-bold text-its-biru hover:text-its-biru-tua hover:underline"
        >
          {p.mahasiswa.nama}
        </Link>
      ),
    },
    { header: 'NRP', sortKey: 'nrp', render: (p) => <span className="font-mono text-sm tabular-nums">{p.mahasiswa.nrpNip}</span> },
    {
      header: 'Mitra',
      render: (p) =>
        p.mitraDiterima ? (
          <span className="font-semibold text-tinta">{p.mitraDiterima.nama}</span>
        ) : (
          <span className="text-redup">{p.jumlahPilihan} pilihan</span>
        ),
    },
    { header: 'Status', sortKey: 'status', render: (p) => <StatusBadge status={p.status} /> },
    {
      header: 'Tanggal daftar',
      sortKey: 'createdAt',
      render: (p) => <span className="text-sm whitespace-nowrap text-redup tabular-nums">{formatTanggal(p.createdAt)}</span>,
    },
  ]

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-its-biru-pucat px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-its-biru">
            <span className="size-1.5 rounded-full bg-its-kuning" aria-hidden="true" />
            Kerja Praktik
          </span>
          <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
            Daftar Pendaftaran
          </h1>
          <p className="mt-1 text-sm text-redup tabular-nums" aria-live="polite">
            {data ? `${data.total} pendaftaran${adaFilter(query) ? ' cocok dengan filter' : ''}` : 'Memuat…'}
          </p>
        </div>
        {user?.role === 'MAHASISWA' && (
          <Link to={PATHS.pendaftaranBaru} className={TOMBOL.utama}>+ Daftar KP baru</Link>
        )}
      </header>

      <div className="flex flex-wrap items-end gap-4 rounded-panel border border-garis bg-permukaan p-4 shadow-[0_1px_3px_rgba(18,123,190,0.05)]">
        {/* key: kotak cari diisi ulang dari URL saat filter dihapus atau tombol Back ditekan. */}
        <KotakCari key={query.q ?? ''} awal={query.q ?? ''} onCari={(q) => pakai(gantiFilter(query, { q }))} />

        <Pilih
          label="Status"
          value={query.status ?? ''}
          onChange={(v) => pakai(gantiFilter(query, { status: (v || undefined) as StatusPendaftaran | undefined }))}
        >
          <option value="">Semua status</option>
          {SEMUA_STATUS.map((s) => <option key={s} value={s}>{LABEL_STATUS[s]}</option>)}
        </Pilih>

        {bisaFilterMitra && (
          <Pilih
            label="Mitra"
            value={query.mitraId ? String(query.mitraId) : ''}
            onChange={(v) => pakai(gantiFilter(query, { mitraId: v ? Number(v) : undefined }))}
          >
            <option value="">Semua mitra</option>
            {(mitra.data ?? []).map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
          </Pilih>
        )}

        {adaFilter(query) && (
          <button
            type="button"
            className={TOMBOL.garis}
            onClick={() => pakai(gantiFilter(query, { q: undefined, status: undefined, mitraId: undefined }))}
          >
            Hapus filter
          </button>
        )}
      </div>

      {/* Gagal memuat daftar mitra tidak menghentikan tabel; cukup diberi tahu. */}
      <ErrorAlert error={mitra.error} onRetry={mitra.reload} />

      {error ? (
        <ErrorAlert error={error} onRetry={reload} />
      ) : (
        // Saat ganti filter, data lama tetap tampil agak pudar (tidak berkedip kosong).
        <div className={`grid gap-4 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`} aria-busy={isLoading}>
          <DataTable
            columns={kolom}
            rows={data?.data ?? []}
            getRowKey={(p) => p.id}
            isLoading={isLoading && !data}
            emptyText={teksKosong(query, user?.role)}
            sort={{ by: query.sort ?? 'createdAt', order: query.order ?? 'desc' }}
            onSortChange={(by) => pakai(gantiSort(query, by))}
            onRowClick={(p) => navigate(detailPath(p.id))}
          />
          {data && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPageChange={(page) => pakai({ ...query, page })}
            />
          )}
        </div>
      )}
    </div>
  )
}

/** Kotak cari nama/NRP. Dikirim saat Enter atau tombol Cari, bukan setiap huruf (hemat request). */
function KotakCari({ awal, onCari }: { awal: string; onCari: (q: string | undefined) => void }) {
  const [teks, setTeks] = useState(awal)

  function kirim(e: FormEvent) {
    e.preventDefault()
    onCari(teks.trim() || undefined)
  }

  return (
    <form role="search" onSubmit={kirim} className="flex min-w-64 flex-1 items-end gap-2">
      <label className="grid flex-1 gap-1.5">
        <span className={LABEL}>Cari</span>
        <input
          type="search"
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Nama atau NRP mahasiswa"
          className={`${KONTROL} w-full px-3.5 placeholder:text-redup/60`}
        />
      </label>
      <button type="submit" className={TOMBOL.garis}>Cari</button>
    </form>
  )
}

function Pilih({ label, value, onChange, children }: {
  label: string; value: string; onChange: (v: string) => void; children: ReactNode
}) {
  return (
    <label className="grid gap-1.5">
      <span className={LABEL}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${KONTROL} min-w-44 font-medium`}>
        {children}
      </select>
    </label>
  )
}

/** Teks tabel kosong: bedakan "filter tidak cocok" dengan "memang belum ada data". */
function teksKosong(query: PendaftaranListQuery, role?: Role): string {
  if (adaFilter(query)) return 'Tidak ada pendaftaran yang cocok dengan filter ini.'
  if (role === 'MAHASISWA') return 'Kamu belum mendaftar KP. Tekan "Daftar KP baru" untuk memilih mitra.'
  if (role === 'DOSEN') return 'Belum ada mahasiswa bimbingan.'
  return 'Belum ada pendaftaran.'
}
