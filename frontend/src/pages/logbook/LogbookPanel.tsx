import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import type { Logbook, LogbookInput, NilaiInput, PendaftaranDetail, ReviewLogbookInput } from '../../types/api'

// Bagian logbook di halaman detail pendaftaran:
//   <LogbookPanel detail={data} onBerubah={reload} />
// Mahasiswa pemilik: isi logbook mingguan. Dosen pembimbing: setujui/minta revisi + beri nilai akhir.
const MIN_DISETUJUI = 8
const LABEL = 'text-xs font-semibold uppercase tracking-[0.06em] text-redup'

export function LogbookPanel({ detail, onBerubah }: { detail: PendaftaranDetail; onBerubah: () => void }) {
  const { user } = useAuth()
  const berjalan = detail.status === 'BERJALAN'
  const pemilik = user?.role === 'MAHASISWA' && user.id === detail.mahasiswa.id
  const pembimbing = user?.role === 'DOSEN' && user.id === detail.dosen?.id
  const disetujui = detail.logbook.filter((l) => l.status === 'DISETUJUI').length
  const persenProgress = Math.min(100, (disetujui / MIN_DISETUJUI) * 100)

  return (
    <section
      aria-labelledby="judul-logbook"
      className="grid gap-6 rounded-panel border border-garis bg-permukaan p-5 shadow-[0_1px_4px_rgba(18,123,190,0.06)] md:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-garis pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-its-biru-pucat px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-its-biru">
            Monitoring Mingguan
          </span>
          <h2 id="judul-logbook" className="mt-1.5 text-xl font-bold text-its-biru-tua">Logbook</h2>
        </div>

        <div className="grid min-w-36 justify-items-end gap-1.5">
          <p className="text-right">
            <span className={LABEL}>Disetujui</span>
            <span className="block text-3xl leading-none font-extrabold tracking-[-0.02em] text-its-biru-tua tabular-nums">
              {disetujui}<span className="font-semibold text-redup">/{MIN_DISETUJUI}</span>
            </span>
          </p>
          <span className="block h-1.5 w-32 overflow-hidden rounded-full bg-its-biru-pucat" aria-hidden="true">
            <span
              className={`block h-full rounded-full ${disetujui >= MIN_DISETUJUI ? 'bg-st-berhasil' : 'bg-its-biru'}`}
              style={{ width: `${persenProgress}%` }}
            />
          </span>
        </div>
      </div>

      {detail.logbook.length === 0 ? (
        <p className="rounded-kontrol bg-latar/70 px-4 py-5 text-center text-sm text-redup">Belum ada logbook.</p>
      ) : (
        <ol className="grid divide-y divide-garis">
          {detail.logbook.map((l) => (
            <BarisLogbook
              key={l.id}
              logbook={l}
              bisaReview={pembimbing && berjalan && l.status === 'MENUNGGU'}
              onBerubah={onBerubah}
            />
          ))}
        </ol>
      )}

      {pemilik && berjalan && <FormLogbook detail={detail} onBerubah={onBerubah} />}
      {pembimbing && berjalan && <FormNilai detail={detail} disetujui={disetujui} onBerubah={onBerubah} />}

      {detail.nilaiAkhir !== null && (
        <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-panel bg-gradient-to-r from-its-biru to-[#0E649C] px-5 py-4 text-white">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-its-kuning" aria-hidden="true" />
          <div className="pl-2">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-stempel-muda">Nilai akhir</span>
            <p className="text-sm text-white/90">Evaluasi akhir Kerja Praktik oleh dosen pembimbing</p>
          </div>
          <span className="block text-5xl leading-none font-extrabold tracking-[-0.02em] text-white tabular-nums">
            {detail.nilaiAkhir}
          </span>
        </div>
      )}
    </section>
  )
}

function BarisLogbook({ logbook: l, bisaReview, onBerubah }: { logbook: Logbook; bisaReview: boolean; onBerubah: () => void }) {
  const [revisi, setRevisi] = useState(false)
  const [catatan, setCatatan] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  async function review(body: ReviewLogbookInput) {
    setError(null)
    setMemproses(true)
    try {
      await api(`/logbook/${l.id}`, { method: 'PATCH', body })
      onBerubah()
    } catch (e) {
      setError(keApiError(e))
    } finally {
      setMemproses(false)
    }
  }

  return (
    <li className="grid gap-3 py-4 first:pt-1 last:pb-1 md:grid-cols-[7.5rem_1fr_auto]">
      <div>
        <span className="inline-flex rounded-kecil bg-its-biru-pucat px-2.5 py-1 font-mono text-xs font-bold text-its-biru-tua">
          MINGGU {String(l.mingguKe).padStart(2, '0')}
        </span>
      </div>
      <div className="grid gap-1.5">
        <p className="whitespace-pre-line text-tinta">{l.kegiatan}</p>
        {l.catatanDosen && (
          <p className="rounded-kontrol border-l-2 border-its-kuning bg-its-kuning-muda/70 px-3 py-1.5 text-sm text-tinta">
            <span className="font-semibold text-st-menunggu">Catatan dosen:</span> {l.catatanDosen}
          </p>
        )}
      </div>
      <div className="grid justify-items-start gap-2 md:justify-items-end">
        <StatusBadge status={l.status} />
        {bisaReview && !revisi && (
          <span className="flex flex-wrap gap-2">
            <button type="button" disabled={memproses} onClick={() => review({ status: 'DISETUJUI' })} className={TOMBOL.utama}>
              Setujui
            </button>
            <button type="button" disabled={memproses} onClick={() => setRevisi(true)} className={TOMBOL.garis}>
              Minta revisi
            </button>
          </span>
        )}
      </div>
      {revisi && (
        <form
          className="grid gap-3 rounded-kontrol border border-garis bg-latar/70 p-4 md:col-span-3"
          onSubmit={(e) => { e.preventDefault(); review({ status: 'REVISI', catatanDosen: catatan }) }}
        >
          <label className="grid gap-1.5">
            <span className={LABEL}>Catatan revisi</span>
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={2}
              className="rounded-kontrol border border-batas bg-permukaan p-2.5 text-sm text-tinta focus:border-its-biru"
            />
          </label>
          <span className="flex gap-2">
            <button type="submit" disabled={memproses} className={TOMBOL.bahaya}>Kirim revisi</button>
            <button type="button" onClick={() => setRevisi(false)} className={TOMBOL.garis}>Batal</button>
          </span>
        </form>
      )}
      {error && <div className="md:col-span-3"><ErrorAlert error={error} /></div>}
    </li>
  )
}

function FormLogbook({ detail, onBerubah }: { detail: PendaftaranDetail; onBerubah: () => void }) {
  const mingguBerikut = Math.max(0, ...detail.logbook.map((l) => l.mingguKe)) + 1
  const [isi, setIsi] = useState<LogbookInput>({ mingguKe: mingguBerikut, kegiatan: '' })
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMemproses(true)
    try {
      await api(`/pendaftaran/${detail.id}/logbook`, { method: 'POST', body: isi })
      setIsi({ mingguKe: isi.mingguKe + 1, kegiatan: '' })
      onBerubah()
    } catch (err) {
      setError(keApiError(err))
    } finally {
      setMemproses(false)
    }
  }

  return (
    <form onSubmit={kirim} className="grid gap-4 rounded-panel border border-garis bg-latar/70 p-5" noValidate>
      <p className="text-sm font-bold text-its-biru-tua">Isi logbook</p>
      <label className="grid max-w-36 gap-1.5">
        <span className={LABEL}>Minggu ke-</span>
        <input
          type="number"
          min={1}
          value={Number.isNaN(isi.mingguKe) ? '' : isi.mingguKe}
          onChange={(e) => setIsi({ ...isi, mingguKe: e.target.valueAsNumber })}
          className="h-10 rounded-kontrol border border-batas bg-permukaan px-3 font-mono text-tinta focus:border-its-biru"
        />
        {error?.errors.mingguKe && <span className="text-sm font-semibold text-bahaya">{error.errors.mingguKe}</span>}
      </label>
      <label className="grid gap-1.5">
        <span className={LABEL}>Kegiatan minggu ini</span>
        <textarea
          value={isi.kegiatan}
          onChange={(e) => setIsi({ ...isi, kegiatan: e.target.value })}
          rows={3}
          className="rounded-kontrol border border-batas bg-permukaan p-3 text-sm text-tinta focus:border-its-biru"
        />
        {error?.errors.kegiatan && <span className="text-sm font-semibold text-bahaya">{error.errors.kegiatan}</span>}
      </label>
      <ErrorAlert error={error} />
      <button type="submit" disabled={memproses} className={`${TOMBOL.utama} justify-self-start`}>
        {memproses ? 'Mengirim…' : 'Kirim logbook'}
      </button>
    </form>
  )
}

function FormNilai({ detail, disetujui, onBerubah }: { detail: PendaftaranDetail; disetujui: number; onBerubah: () => void }) {
  const [nilai, setNilai] = useState<number>(NaN)
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)
  const kurang = disetujui < MIN_DISETUJUI

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMemproses(true)
    try {
      await api(`/pendaftaran/${detail.id}/selesai`, { method: 'POST', body: { nilai } satisfies NilaiInput })
      onBerubah()
    } catch (err) {
      setError(keApiError(err))
    } finally {
      setMemproses(false)
    }
  }

  return (
    <form onSubmit={kirim} className="grid gap-4 rounded-panel border border-garis bg-latar/70 p-5" noValidate>
      <p className="text-sm font-bold text-its-biru-tua">Nilai akhir</p>
      <label className="grid max-w-36 gap-1.5">
        <span className={LABEL}>Nilai (0–100)</span>
        <input
          type="number"
          min={0}
          max={100}
          value={Number.isNaN(nilai) ? '' : nilai}
          onChange={(e) => setNilai(e.target.valueAsNumber)}
          className="h-10 rounded-kontrol border border-batas bg-permukaan px-3 font-mono text-tinta focus:border-its-biru"
        />
        {error?.errors.nilai && <span className="text-sm font-semibold text-bahaya">{error.errors.nilai}</span>}
      </label>
      <ErrorAlert error={error} />
      {/* Tidak dinonaktifkan: skenario uji 4 butuh bukti backend menolak (409) saat logbook baru 5. */}
      <span className="grid justify-items-start gap-1.5">
        <button type="submit" disabled={memproses} className={TOMBOL.utama}>
          {memproses ? 'Menyimpan…' : 'Beri nilai & selesaikan'}
        </button>
        {kurang && (
          <span className="text-sm font-semibold text-bahaya">
            Baru {disetujui} logbook disetujui; backend akan menolak bila kurang dari {MIN_DISETUJUI}.
          </span>
        )}
      </span>
    </form>
  )
}

function keApiError(e: unknown): ApiError {
  return e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan')
}
