import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ItsKeyGraphicPattern } from '../../components/brand/ItsBrand'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { LABEL_STATUS } from '../../components/warnaStatus'
import { useFetch } from '../../lib/useFetch'
import { detailPath } from '../../paths'
import type {
  AktivitasTerbaru, DashboardRingkasan, KuotaMitra, LogbookTertinggal, MitraOption, StatusPendaftaran,
} from '../../types/api'

// /dashboard (hanya koordinator). Semua angka dari GET /dashboard/ringkasan (agregat di backend),
// diperbarui otomatis tiap 10 detik.
const INTERVAL_MS = 10_000
const URUTAN_STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const LABEL = 'text-xs font-semibold uppercase tracking-[0.06em] text-redup'

const AKSEN_STATUS: Record<StatusPendaftaran, string> = {
  DIAJUKAN: 'bg-its-kuning',
  DIVERIFIKASI: 'bg-its-biru-tua',
  DITERIMA: 'bg-its-tosca',
  BERJALAN: 'bg-its-biru',
  SELESAI: 'bg-st-berhasil',
  DITOLAK: 'bg-bahaya',
  DIBATALKAN: 'bg-st-netral',
}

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
    <div className="grid gap-7">
      {/* Kepala halaman */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-its-biru-pucat px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-its-biru">
            <span className="size-1.5 rounded-full bg-its-kuning" aria-hidden="true" />
            Koordinator KP
          </span>
          <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
            Dashboard
          </h1>
        </div>
        <p
          className="inline-flex items-center gap-2 rounded-full border border-garis bg-permukaan px-3.5 py-1.5 font-mono text-xs font-medium text-redup shadow-2xs"
          aria-live="polite"
        >
          <span
            className={`size-2 rounded-full ${isLoading && data ? 'bg-its-kuning motion-safe:animate-pulse' : 'bg-its-biru'}`}
            aria-hidden="true"
          />
          {isLoading && data ? 'memuat… ' : ''}
          {data ? `diperbarui ${jam(new Date(data.waktu))}` : 'memuat…'}
        </p>
      </header>

      {/* Filter dalam kartu putih bersih */}
      <div className="flex flex-wrap items-end gap-4 rounded-panel border border-garis bg-permukaan p-4 shadow-[0_1px_3px_rgba(18,123,190,0.05)]">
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

      {/* Muat pertama */}
      {!data && !error && (
        <div className="rounded-panel border border-garis bg-permukaan p-8 text-center text-redup motion-safe:animate-pulse">
          Memuat ringkasan…
        </div>
      )}

      {data && (
        <>
          <KartuStatus data={data} />
          <Bagian nomor="01" judul="Kuota per mitra">
            <GrafikKuota mitra={data.kuotaMitra} />
          </Bagian>
          <Bagian nomor="02" judul="Logbook tertinggal" jumlah={data.logbookTertinggal.length}>
            <DaftarTertinggal rows={data.logbookTertinggal} />
          </Bagian>
          <Bagian nomor="03" judul="10 aktivitas terakhir">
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
        className="h-10 min-w-52 rounded-kontrol border border-batas bg-latar/40 px-3 text-sm font-medium text-tinta transition-colors focus:border-its-biru focus:bg-permukaan"
      >
        {children}
      </select>
    </label>
  )
}

/** Kartu KPI: Total menonjol dalam Biru Tua Lambang ITS + satu kartu per status. */
function KartuStatus({ data }: { data: DashboardRingkasan }) {
  return (
    <section aria-label="Jumlah pendaftaran per status" className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      <div className="relative overflow-hidden rounded-panel bg-gradient-to-br from-its-biru to-[#0E649C] p-4 text-white shadow-[0_3px_10px_rgba(18,123,190,0.22)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-its-kuning" aria-hidden="true" />
        <ItsKeyGraphicPattern
          varian="outline"
          ukuran={46}
          className="pointer-events-none absolute inset-0 h-full w-full text-white opacity-[0.12]"
        />
        <p className="relative z-10 text-xs font-semibold uppercase tracking-[0.06em] text-stempel-muda">Total</p>
        <p className="relative z-10 mt-3 text-4xl leading-none font-extrabold tracking-[-0.02em] tabular-nums">
          {data.total}
        </p>
      </div>

      {URUTAN_STATUS.map((s) => (
        <div
          key={s}
          className="relative overflow-hidden rounded-panel border border-garis bg-permukaan p-4 shadow-[0_1px_3px_rgba(18,123,190,0.05)] transition-shadow hover:shadow-[0_4px_12px_rgba(18,123,190,0.1)]"
        >
          <div className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${AKSEN_STATUS[s]}`} aria-hidden="true" />
          <p className={LABEL}>{LABEL_STATUS[s]}</p>
          <p className="mt-3 text-4xl leading-none font-bold tracking-[-0.02em] text-tinta tabular-nums">
            {data.perStatus[s]}
          </p>
        </div>
      ))}
    </section>
  )
}

/** Panel bagian bernomor: 01 / 02 / 03 dalam kartu putih bersih bergaya ITS. */
function Bagian({ nomor, judul, jumlah, children }: { nomor: string; judul: string; jumlah?: number; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-garis bg-permukaan p-5 shadow-[0_1px_4px_rgba(18,123,190,0.06)] md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-garis pb-3.5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 items-center justify-center rounded-kecil bg-its-biru-pucat px-2 font-mono text-xs font-bold text-its-biru">
            {nomor}
          </span>
          <h2 className="text-lg font-bold tracking-[-0.01em] text-its-biru-tua md:text-xl">
            {judul}
          </h2>
        </div>
        {jumlah !== undefined && (
          <span className="rounded-full bg-latar px-2.5 py-0.5 font-mono text-xs font-bold text-redup tabular-nums">
            {jumlah} data
          </span>
        )}
      </div>
      <div>{children}</div>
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
          <li key={m.id} className="grid gap-2.5 py-3.5 first:pt-1 last:pb-1 md:grid-cols-[16rem_1fr_9.5rem] md:items-center md:gap-5">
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
            <p className="font-mono text-sm tabular-nums md:text-right">
              <span className="font-semibold text-tinta">{terisi}/{m.kuota}</span>{' '}
              <span className="text-redup">·</span>{' '}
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
      <p className="rounded-kontrol bg-st-berhasil-latar/60 px-4 py-3 text-sm font-medium text-st-berhasil">
        Semua mahasiswa yang sedang KP mengisi logbook dalam 7 hari terakhir.
      </p>
    )
  }
  return (
    <ul className="grid divide-y divide-garis">
      {rows.map((r) => (
        <li key={r.pendaftaranId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5 first:pt-1 last:pb-1">
          <Link to={detailPath(r.pendaftaranId)} className="font-bold text-its-biru hover:text-its-biru-tua hover:underline">
            {r.mahasiswa.nama}{' '}
            <span className="ml-1 font-mono text-xs font-normal text-redup">{r.mahasiswa.nrpNip}</span>
          </Link>
          <span className="text-sm text-redup">{r.mitra?.nama ?? '—'}</span>
          <span className="rounded-full bg-st-gagal-latar px-3 py-0.5 font-mono text-xs font-bold text-bahaya tabular-nums">
            {r.hari} hari tanpa logbook
          </span>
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
        <li key={a.id} className="grid gap-1.5 py-3.5 first:pt-1 last:pb-1 md:grid-cols-[8.5rem_1fr_auto] md:items-center md:gap-4">
          <time dateTime={a.createdAt} className="font-mono text-xs font-medium text-redup tabular-nums">
            {tanggalJam(a.createdAt)}
          </time>
          <p className="text-sm text-tinta">
            <span className="font-bold">{a.user.nama}</span>{' '}
            <span className="rounded-kecil bg-latar px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-redup">
              {a.aksi}
            </span>
            {' · '}
            <Link to={detailPath(a.pendaftaranId)} className="font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
              {a.mahasiswa.nama}
            </Link>
          </p>
          <span className="flex items-center gap-1.5">
            {a.statusDari && <StatusBadge status={a.statusDari} />}
            {a.statusDari && <span aria-hidden="true" className="text-xs text-redup">→</span>}
            {a.statusKe && <StatusBadge status={a.statusKe} />}
          </span>
        </li>
      ))}
    </ol>
  )
}

const dua = (n: number) => String(n).padStart(2, '0')

function jam(d: Date): string {
  return `${dua(d.getHours())}:${dua(d.getMinutes())}:${dua(d.getSeconds())}`
}

function tanggalJam(iso: string): string {
  const d = new Date(iso)
  return `${dua(d.getDate())}/${dua(d.getMonth() + 1)} ${dua(d.getHours())}:${dua(d.getMinutes())}`
}
