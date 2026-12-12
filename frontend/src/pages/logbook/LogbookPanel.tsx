import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import type { Logbook, LogbookInput, NilaiInput, PendaftaranDetail, ReviewLogbookInput } from '../../types/api'

// Bagian logbook di halaman detail pendaftaran (milik D, dipasang C di PendaftaranDetailPage):
//   <LogbookPanel detail={data} onBerubah={reload} />
// Mahasiswa pemilik: isi logbook mingguan. Dosen pembimbing: setujui/minta revisi + beri nilai akhir.
// Aturan sebenarnya (minggu ganda, ≥ 8 disetujui) dicek backend; di sini hanya tampilan dan petunjuk.

const MIN_DISETUJUI = 8
const LABEL = 'text-xs font-semibold uppercase tracking-[0.04em] text-redup'

export function LogbookPanel({ detail, onBerubah }: { detail: PendaftaranDetail; onBerubah: () => void }) {
  const { user } = useAuth()
  const berjalan = detail.status === 'BERJALAN'
  const pemilik = user?.role === 'MAHASISWA' && user.id === detail.mahasiswa.id
  const pembimbing = user?.role === 'DOSEN' && user.id === detail.dosen?.id
  const disetujui = detail.logbook.filter((l) => l.status === 'DISETUJUI').length

  return (
    <section aria-labelledby="judul-logbook" className="grid gap-6 border-t border-tinta pt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="judul-logbook" className="text-xl">Logbook</h2>
        <p className="text-right">
          <span className={LABEL}>Disetujui</span>
          <span className="block text-4xl leading-none font-light tracking-[-0.02em] tabular-nums">
            {disetujui}<span className="text-redup">/{MIN_DISETUJUI}</span>
          </span>
        </p>
      </div>

      {detail.logbook.length === 0 ? (
        <p className="text-redup">Belum ada logbook.</p>
      ) : (
        <ol className="grid">
          {detail.logbook.map((l) => (
            <BarisLogbook key={l.id} logbook={l} bisaReview={pembimbing && berjalan && l.status === 'MENUNGGU'} onBerubah={onBerubah} />
          ))}
        </ol>
      )}

      {pemilik && berjalan && <FormLogbook detail={detail} onBerubah={onBerubah} />}
      {pembimbing && berjalan && <FormNilai detail={detail} disetujui={disetujui} onBerubah={onBerubah} />}
      {detail.nilaiAkhir !== null && (
        <p>
          <span className={LABEL}>Nilai akhir</span>
          <span className="block text-5xl leading-none font-bold tracking-[-0.02em] text-stempel tabular-nums">{detail.nilaiAkhir}</span>
        </p>
      )}
    </section>
  )
}

/** Satu baris logbook; dosen pembimbing mendapat tombol Setujui / Minta revisi. */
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
    <li className="grid gap-3 border-b border-garis py-4 md:grid-cols-[7rem_1fr_auto]">
      <p className="font-mono text-sm text-redup">MINGGU {String(l.mingguKe).padStart(2, '0')}</p>
      <div className="grid gap-1">
        <p className="whitespace-pre-line">{l.kegiatan}</p>
        {l.catatanDosen && <p className="text-sm text-redup">Catatan dosen: {l.catatanDosen}</p>}
      </div>
      <div className="grid justify-items-start gap-2 md:justify-items-end">
        <StatusBadge status={l.status} />
        {bisaReview && !revisi && (
          <span className="flex gap-2">
            <button type="button" disabled={memproses} onClick={() => review({ status: 'DISETUJUI' })} className={TOMBOL.utama}>Setujui</button>
            <button type="button" disabled={memproses} onClick={() => setRevisi(true)} className={TOMBOL.garis}>Minta revisi</button>
          </span>
        )}
      </div>
      {revisi && (
        <form
          className="grid gap-2 md:col-span-3"
          onSubmit={(e) => { e.preventDefault(); review({ status: 'REVISI', catatanDosen: catatan }) }}
        >
          <label className="grid gap-1">
            <span className={LABEL}>Catatan revisi</span>
            <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2} className="border border-batas bg-permukaan p-2" />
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

/** Mahasiswa: kirim logbook minggu berikutnya (atau kirim ulang minggu yang diminta revisi). */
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
    <form onSubmit={kirim} className="grid gap-4 border border-garis bg-permukaan p-4" noValidate>
      <p className={LABEL}>Isi logbook</p>
      <label className="grid max-w-32 gap-1">
        <span className={LABEL}>Minggu ke-</span>
        <input
          type="number"
          min={1}
          value={Number.isNaN(isi.mingguKe) ? '' : isi.mingguKe}
          onChange={(e) => setIsi({ ...isi, mingguKe: e.target.valueAsNumber })}
          className="h-10 border-b-2 border-batas bg-transparent font-mono"
        />
        {error?.errors.mingguKe && <span className="text-sm font-bold text-bahaya">{error.errors.mingguKe}</span>}
      </label>
      <label className="grid gap-1">
        <span className={LABEL}>Kegiatan minggu ini</span>
        <textarea value={isi.kegiatan} onChange={(e) => setIsi({ ...isi, kegiatan: e.target.value })} rows={3} className="border border-batas bg-latar p-2" />
        {error?.errors.kegiatan && <span className="text-sm font-bold text-bahaya">{error.errors.kegiatan}</span>}
      </label>
      <ErrorAlert error={error} />
      <button type="submit" disabled={memproses} className={`${TOMBOL.utama} justify-self-start`}>
        {memproses ? 'Mengirim…' : 'Kirim logbook'}
      </button>
    </form>
  )
}

/** Dosen: beri nilai akhir → SELESAI. Tombol nonaktif + alasan bila logbook disetujui < 8. */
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
    <form onSubmit={kirim} className="grid gap-4 border border-garis bg-permukaan p-4" noValidate>
      <p className={LABEL}>Nilai akhir</p>
      <label className="grid max-w-32 gap-1">
        <span className={LABEL}>Nilai (0–100)</span>
        <input
          type="number"
          min={0}
          max={100}
          value={Number.isNaN(nilai) ? '' : nilai}
          onChange={(e) => setNilai(e.target.valueAsNumber)}
          className="h-10 border-b-2 border-batas bg-transparent font-mono"
        />
        {error?.errors.nilai && <span className="text-sm font-bold text-bahaya">{error.errors.nilai}</span>}
      </label>
      <ErrorAlert error={error} />
      {/* Tidak dinonaktifkan: skenario uji 4 butuh bukti backend menolak (409) saat logbook baru 5. */}
      <span className="grid justify-items-start gap-1">
        <button type="submit" disabled={memproses} className={TOMBOL.utama}>{memproses ? 'Menyimpan…' : 'Beri nilai & selesaikan'}</button>
        {kurang && <span className="text-sm font-bold text-bahaya">Baru {disetujui} logbook disetujui; backend akan menolak bila kurang dari {MIN_DISETUJUI}.</span>}
      </span>
    </form>
  )
}

function keApiError(e: unknown): ApiError {
  return e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan')
}
