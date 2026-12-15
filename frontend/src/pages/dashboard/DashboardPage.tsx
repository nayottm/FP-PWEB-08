import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { LABEL_AKSI, LABEL_STATUS } from '../../components/warnaStatus'
import { useFetch } from '../../lib/useFetch'
import { detailPath } from '../../paths'
import type {
  AktivitasTerbaru, DashboardRingkasan, KuotaMitra, LogbookTertinggal, MitraOption, StatusPendaftaran,
} from '../../types/api'

// /dashboard (hanya koordinator). Semua angka dari GET /dashboard/ringkasan (agregat di backend),
// diperbarui otomatis tiap 10 detik.
const INTERVAL_MS = 10_000
const URUTAN_STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const LABEL = 'text-sm font-semibold text-redup'

export function DashboardPage() {
  const [mitraId, setMitraId] = useState('')
  const [bidang, setBidang] = useState('')
  const { data, error, isLoading, reload } = useFetch<DashboardRingkasan>('/dashboard/ringkasan', { mitraId, bidang })
  const opsi = useFetch<MitraOption[]>('/mitra/options')

  useEffect(() => {
    const timer = setInterval(reload, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [reload])

  const daftarBidang = [...new Set((opsi.data ?? []).map((m) => m.bidang))].sort()

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
          Dashboard
        </h1>
        <p className="text-sm text-redup tabular-nums" aria-live="polite">
          {data && !isLoading ? `Diperbarui pukul ${jam(new Date(data.waktu))}` : 'Memuat…'}
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-4">
        <Pilih label="Mitra" value={mitraId} onChange={setMitraId}>
          <option value="">Semua mitra</option>
          {(opsi.data ?? []).map((m) => (
            <option key={m.id} value={m.id}>{m.nama}</option>
          ))}
        </Pilih>
        <Pilih label="Bidang" value={bidang} onChange={setBidang}>
          <option value="">Semua bidang</option>
          {daftarBidang.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </Pilih>
        {(mitraId || bidang) && (
          <button
            type="button"
            onClick={() => { setMitraId(''); setBidang('') }}
            className="h-10 cursor-pointer rounded-kontrol px-3 text-sm font-semibold text-its-biru transition-colors hover:bg-its-biru-pucat hover:text-its-biru-tua"
          >
            Hapus filter
          </button>
        )}
      </div>

      <ErrorAlert error={error} onRetry={reload} />

      {!data && !error && <p className="py-8 text-center text-redup motion-safe:animate-pulse">Memuat ringkasan…</p>}

      {data && (
        <>
          <AngkaStatus data={data} />
          <Bagian judul="Kuota per mitra">
            <GrafikKuota mitra={data.kuotaMitra} />
          </Bagian>
          <Bagian judul="Logbook tertinggal" jumlah={data.logbookTertinggal.length}>
            <DaftarTertinggal rows={data.logbookTertinggal} />
          </Bagian>
          <Bagian judul="10 aktivitas terakhir">
            <DaftarAktivitas rows={data.aktivitasTerbaru} />
          </Bagian>
        </>
      )}
    </div>
  )
}

function Pilih({ label, value, onChange, children }: {
  label: string; value: string; onChange: (v: string) => void; children: ReactNode
}) {
  return (
    <label className="grid gap-1.5">
      <span className={LABEL}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 min-w-52 rounded-kontrol border border-batas bg-permukaan px-3 text-sm font-medium text-tinta transition-colors focus:border-its-biru"
      >
        {children}
      </select>
    </label>
  )
}

/** Deretan angka per status dalam satu pita bergaris, tanpa kotak per angka. Total paling kiri dan paling besar. */
function AngkaStatus({ data }: { data: DashboardRingkasan }) {
  return (
    <section aria-label="Jumlah pendaftaran per status" className="border-y border-garis py-5">
      <dl className="grid grid-cols-2 gap-y-5 sm:grid-cols-4 xl:grid-cols-8 xl:divide-x xl:divide-garis">
        <div className="pr-4">
          <dt className="text-sm font-semibold text-its-biru">Total</dt>
          <dd className="mt-1 text-5xl leading-none font-extrabold tracking-[-0.03em] text-its-biru-tua tabular-nums">
            {data.total}
          </dd>
        </div>
        {URUTAN_STATUS.map((s) => (
          <div key={s} className="xl:px-4">
            <dt className={LABEL}>{LABEL_STATUS[s]}</dt>
            <dd className="mt-1 text-3xl leading-none font-bold tracking-[-0.02em] text-tinta tabular-nums">
              {data.perStatus[s]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Satu bagian dashboard: judul + isi, dipisah garis atas (bukan kartu). */
function Bagian({ judul, jumlah, children }: { judul: string; jumlah?: number; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-its-biru-tua pb-2">
        <h2 className="text-xl font-bold tracking-[-0.01em] text-its-biru-tua">{judul}</h2>
        {jumlah !== undefined && <span className="text-sm text-redup tabular-nums">{jumlah} mahasiswa</span>}
      </div>
      {children}
    </section>
  )
}

/** Grafik batang kuota: terisi (Biru ITS / Fire Bricks saat penuh) vs sisa (Biru pucat). */
function GrafikKuota({ mitra }: { mitra: KuotaMitra[] }) {
  if (mitra.length === 0) return <p className="py-2 text-sm text-redup">Tidak ada mitra yang cocok dengan filter.</p>
  return (
    <ul className="grid divide-y divide-garis">
      {mitra.map((m) => {
        const terisi = m.kuota - m.sisaKuota
        const persen = m.kuota === 0 ? 0 : (terisi / m.kuota) * 100
        const penuh = m.sisaKuota === 0
        const hampirPenuh = !penuh && persen >= 80
        const warnaBatang = penuh ? 'bg-bahaya' : hampirPenuh ? 'bg-its-kuning' : 'bg-its-biru'
        return (
          <li key={m.id} className="grid gap-2.5 py-3.5 md:grid-cols-[16rem_1fr_10rem] md:items-center md:gap-5">
            <div>
              <p className="font-bold text-tinta">{m.nama}</p>
              <p className="text-xs font-medium text-redup">{m.bidang}</p>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-its-biru-pucat"
              role="img"
              aria-label={`${m.nama}: ${terisi} terisi dari ${m.kuota}, sisa ${m.sisaKuota}`}
            >
              <div className={`h-full rounded-full transition-all ${warnaBatang}`} style={{ width: `${persen}%` }} />
            </div>
            <p className="text-sm tabular-nums md:text-right">
              <span className="font-semibold text-tinta">{terisi} dari {m.kuota}</span>
              {', '}
              <span className={penuh ? 'font-bold text-bahaya' : 'text-redup'}>
                {penuh ? 'penuh' : `sisa ${m.sisaKuota}`}
              </span>
            </p>
          </li>
        )
      })}
    </ul>
  )
}

function DaftarTertinggal({ rows }: { rows: LogbookTertinggal[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-2 text-sm font-medium text-st-berhasil">
        Semua mahasiswa yang sedang KP mengisi logbook dalam 7 hari terakhir.
      </p>
    )
  }
  return (
    <ul className="grid divide-y divide-garis">
      {rows.map((r) => (
        <li key={r.pendaftaranId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
          <Link to={detailPath(r.pendaftaranId)} className="font-bold text-its-biru hover:text-its-biru-tua hover:underline">
            {r.mahasiswa.nama}{' '}
            <span className="ml-1 font-mono text-xs font-normal text-redup">{r.mahasiswa.nrpNip}</span>
          </Link>
          <span className="text-sm text-redup">{r.mitra?.nama ?? '—'}</span>
          <span className="text-sm font-bold text-bahaya tabular-nums">{r.hari} hari tanpa logbook</span>
        </li>
      ))}
    </ul>
  )
}

function DaftarAktivitas({ rows }: { rows: AktivitasTerbaru[] }) {
  if (rows.length === 0) return <p className="py-2 text-sm text-redup">Belum ada aktivitas.</p>
  return (
    <ol className="grid divide-y divide-garis">
      {rows.map((a) => (
        <li key={a.id} className="grid gap-1.5 py-3.5 md:grid-cols-[8.5rem_1fr_auto] md:items-center md:gap-4">
          <time dateTime={a.createdAt} className="font-mono text-xs font-medium text-redup tabular-nums">
            {tanggalJam(a.createdAt)}
          </time>
          <p className="text-sm text-tinta">
            <span className="font-bold">{a.user.nama}</span>{' '}
            {(LABEL_AKSI[a.aksi] ?? a.aksi).toLowerCase()}{', pendaftaran '}
            <Link to={detailPath(a.pendaftaranId)} className="font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
              {a.mahasiswa.nama}
            </Link>
          </p>
          <span className="flex items-center gap-1.5 text-xs text-redup">
            {a.statusDari && <StatusBadge status={a.statusDari} />}
            {a.statusDari && a.statusKe && <span>ke</span>}
            {a.statusKe && <StatusBadge status={a.statusKe} />}
          </span>
        </li>
      ))}
    </ol>
  )
}

const dua = (n: number) => String(n).padStart(2, '0')

function jam(d: Date): string {
  return `${dua(d.getHours())}.${dua(d.getMinutes())}.${dua(d.getSeconds())}`
}

function tanggalJam(iso: string): string {
  const d = new Date(iso)
  return `${dua(d.getDate())}/${dua(d.getMonth() + 1)} ${dua(d.getHours())}:${dua(d.getMinutes())}`
}
