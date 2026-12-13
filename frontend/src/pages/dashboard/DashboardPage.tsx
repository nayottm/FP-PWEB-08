import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { LABEL_STATUS } from '../../components/warnaStatus'
import { useFetch } from '../../lib/useFetch'
import { detailPath } from '../../paths'
import type {
  AktivitasTerbaru, DashboardRingkasan, KuotaMitra, LogbookTertinggal, MitraOption, StatusPendaftaran,
} from '../../types/api'

// /dashboard (milik D, hanya koordinator). Semua angka dari GET /dashboard/ringkasan (agregat di backend),
// bukan dihitung dari tabel di layar. Diperbarui otomatis tiap 10 detik.
// Gaya ala Anduril: angka besar + label kecil kapital, garis tipis 1px, bagian bernomor 01/02/03.

const INTERVAL_MS = 10_000
const URUTAN_STATUS: StatusPendaftaran[] = ['DIAJUKAN', 'DIVERIFIKASI', 'DITERIMA', 'BERJALAN', 'SELESAI', 'DITOLAK', 'DIBATALKAN']
const LABEL = 'text-xs font-semibold uppercase tracking-[0.04em] text-redup'

export function DashboardPage() {
  const [mitraId, setMitraId] = useState('')
  const [bidang, setBidang] = useState('')
  const { data, error, isLoading, reload } = useFetch<DashboardRingkasan>('/dashboard/ringkasan', { mitraId, bidang })
  const opsi = useFetch<MitraOption[]>('/mitra/options') // isi dropdown dari backend (ketentuan 4)

  // Auto-refresh: minta data lagi tiap 10 detik. Cleanup menghentikan timer saat halaman ditutup,
  // kalau tidak, timer terus jalan dan menumpuk setiap kali dashboard dibuka.
  useEffect(() => {
    const timer = setInterval(reload, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [reload])

  const daftarBidang = [...new Set((opsi.data ?? []).map((m) => m.bidang))].sort()

  return (
    <div className="grid gap-12">
      {/* Kepala halaman */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-6">
        <div>
          <p className={LABEL}>Koordinator KP</p>
          <h1 className="mt-1 text-4xl leading-[1.05] font-bold tracking-[-0.02em] md:text-5xl">Dashboard</h1>
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.04em] text-redup" aria-live="polite">
          {isLoading && data ? '● memuat… ' : ''}
          {data ? `diperbarui ${jam(new Date(data.waktu))}` : 'memuat…'}
        </p>
      </header>

      {/* Filter */}
      <div className="flex flex-wrap items-end gap-6">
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
          <button type="button" onClick={() => { setMitraId(''); setBidang('') }} className="h-10 text-sm font-bold text-stempel underline">
            Hapus filter
          </button>
        )}
      </div>

      <ErrorAlert error={error} onRetry={reload} />

      {/* Muat pertama: belum ada data sama sekali */}
      {!data && !error && <p className="text-redup motion-safe:animate-pulse">Memuat ringkasan…</p>}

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

/** Dropdown filter dengan label kecil kapital. */
function Pilih({ label, value, onChange, children }: {
  label: string; value: string; onChange: (v: string) => void; children: ReactNode
}) {
  return (
    <label className="grid gap-1">
      <span className={LABEL}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 min-w-48 border border-batas bg-permukaan px-2 text-tinta"
      >
        {children}
      </select>
    </label>
  )
}

/** Baris angka besar: total + satu kolom per status, dipisah garis tipis. */
function KartuStatus({ data }: { data: DashboardRingkasan }) {
  return (
    <section aria-label="Jumlah pendaftaran per status" className="grid grid-cols-2 border-t border-l border-garis sm:grid-cols-4 xl:grid-cols-8">
      <Angka label="Total" nilai={data.total} tebal />
      {URUTAN_STATUS.map((s) => (
        <Angka key={s} label={LABEL_STATUS[s]} nilai={data.perStatus[s]} />
      ))}
    </section>
  )
}

function Angka({ label, nilai, tebal = false }: { label: string; nilai: number; tebal?: boolean }) {
  return (
    <div className="border-r border-b border-garis p-4">
      <p className={LABEL}>{label}</p>
      <p className={`mt-3 text-5xl leading-none tracking-[-0.02em] tabular-nums ${tebal ? 'font-bold text-stempel' : 'font-light'}`}>
        {nilai}
      </p>
    </div>
  )
}

/** Bagian bernomor: "01 — Judul", garis atas tipis. */
function Bagian({ nomor, judul, jumlah, children }: { nomor: string; judul: string; jumlah?: number; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-tinta pt-4 md:grid-cols-[14rem_1fr]">
      <div>
        <p className="font-mono text-xs text-redup">{nomor}</p>
        <h2 className="mt-1 text-xl leading-tight tracking-[-0.01em]">
          {judul}
          {jumlah !== undefined && <span className="ml-2 font-mono text-base text-redup tabular-nums">({jumlah})</span>}
        </h2>
      </div>
      <div>{children}</div>
    </section>
  )
}

/** Grafik batang dari div biasa: bagian terisi (warna stempel) vs sisa (garis). */
function GrafikKuota({ mitra }: { mitra: KuotaMitra[] }) {
  if (mitra.length === 0) return <p className="text-redup">Tidak ada mitra yang cocok dengan filter.</p>
  return (
    <ul className="grid">
      {mitra.map((m) => {
        const terisi = m.kuota - m.sisaKuota
        const persen = m.kuota === 0 ? 0 : (terisi / m.kuota) * 100
        const penuh = m.sisaKuota === 0
        return (
          <li key={m.id} className="grid gap-2 border-b border-garis py-3 md:grid-cols-[16rem_1fr_9rem] md:items-center md:gap-4">
            <div>
              <p className="font-bold">{m.nama}</p>
              <p className="text-sm text-redup">{m.bidang}</p>
            </div>
            <div
              className="h-3 bg-garis"
              role="img"
              aria-label={`${m.nama}: ${terisi} terisi dari ${m.kuota}, sisa ${m.sisaKuota}`}
            >
              <div className="h-full bg-stempel" style={{ width: `${persen}%` }} />
            </div>
            <p className="font-mono text-sm tabular-nums md:text-right">
              {terisi}/{m.kuota} · <span className={penuh ? 'font-bold text-bahaya' : ''}>{penuh ? 'penuh' : `sisa ${m.sisaKuota}`}</span>
            </p>
          </li>
        )
      })}
    </ul>
  )
}

function DaftarTertinggal({ rows }: { rows: LogbookTertinggal[] }) {
  if (rows.length === 0) return <p className="text-redup">Semua mahasiswa yang sedang KP mengisi logbook dalam 7 hari terakhir.</p>
  return (
    <ul className="grid">
      {rows.map((r) => (
        <li key={r.pendaftaranId} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-garis py-3">
          <Link to={detailPath(r.pendaftaranId)} className="font-bold text-stempel hover:underline">
            {r.mahasiswa.nama} <span className="font-mono text-sm font-normal text-redup">{r.mahasiswa.nrpNip}</span>
          </Link>
          <span className="text-sm text-redup">{r.mitra?.nama ?? '—'}</span>
          <span className="font-mono text-sm font-bold text-bahaya tabular-nums">{r.hari} hari tanpa logbook</span>
        </li>
      ))}
    </ul>
  )
}

function DaftarAktivitas({ rows }: { rows: AktivitasTerbaru[] }) {
  if (rows.length === 0) return <p className="text-redup">Belum ada aktivitas.</p>
  return (
    <ol className="grid">
      {rows.map((a) => (
        <li key={a.id} className="grid gap-1 border-b border-garis py-3 md:grid-cols-[9rem_1fr_auto] md:items-center md:gap-4">
          <time dateTime={a.createdAt} className="font-mono text-xs text-redup tabular-nums">{tanggalJam(a.createdAt)}</time>
          <p>
            <span className="font-bold">{a.user.nama}</span>{' '}
            <span className="font-mono text-xs uppercase tracking-[0.04em] text-redup">{a.aksi}</span>{' · '}
            <Link to={detailPath(a.pendaftaranId)} className="text-stempel hover:underline">{a.mahasiswa.nama}</Link>
          </p>
          <span className="flex items-center gap-2">
            {a.statusDari && <StatusBadge status={a.statusDari} />}
            {a.statusDari && <span aria-hidden="true">→</span>}
            {a.statusKe && <StatusBadge status={a.statusKe} />}
          </span>
        </li>
      ))}
    </ol>
  )
}

const dua = (n: number) => String(n).padStart(2, '0')

/** "hh:mm:ss" sesuai brief. */
function jam(d: Date): string {
  return `${dua(d.getHours())}:${dua(d.getMinutes())}:${dua(d.getSeconds())}`
}

/** "dd/mm hh:mm" untuk daftar aktivitas. */
function tanggalJam(iso: string): string {
  const d = new Date(iso)
  return `${dua(d.getDate())}/${dua(d.getMonth() + 1)} ${dua(d.getHours())}:${dua(d.getMinutes())}`
}
