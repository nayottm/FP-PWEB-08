import { useState, type FormEvent, type ReactElement } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import { useFetch } from '../../lib/useFetch'
import { PATHS } from '../../paths'
import type { Mitra, MitraInput } from '../../types/api'

const KOSONG: MitraInput = { nama: '', bidang: '', kota: '', kuota: 0 }

// /mitra/baru dan /mitra/:id/edit. Mode ubah memuat data dulu, lalu mengisi formulir.
export function MitraFormPage({ mode }: { mode: 'baru' | 'ubah' }) {
  const { id } = useParams()
  const { data, error, isLoading, reload } = useFetch<Mitra>(mode === 'ubah' ? `/mitra/${id}` : null)

  if (mode === 'ubah' && error) return <ErrorAlert error={error} onRetry={reload} />
  if (mode === 'ubah' && (isLoading || !data)) {
    return (
      <div className="rounded-panel border border-garis bg-permukaan p-8 text-center text-redup motion-safe:animate-pulse">
        Memuat mitra…
      </div>
    )
  }

  return <FormMitra key={data?.id ?? 'baru'} awal={data ?? null} />
}

function FormMitra({ awal }: { awal: Mitra | null }) {
  const navigate = useNavigate()
  const [isi, setIsi] = useState<MitraInput>(
    awal ? { nama: awal.nama, bidang: awal.bidang, kota: awal.kota, kuota: awal.kuota } : KOSONG,
  )
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  function ubah<K extends keyof MitraInput>(field: K, nilai: MitraInput[K]) {
    setIsi((lama) => ({ ...lama, [field]: nilai }))
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMemproses(true)
    try {
      if (awal) await api(`/mitra/${awal.id}`, { method: 'PUT', body: isi })
      else await api('/mitra', { method: 'POST', body: isi })
      navigate(PATHS.mitraList)
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'Terjadi kesalahan'))
      setMemproses(false)
    }
  }

  const salahField = error?.errors ?? {}

  return (
    <div className="grid max-w-2xl gap-6">
      <header className="border-b border-garis pb-5">
        <Link to={PATHS.mitraList} className="inline-flex items-center gap-1 text-sm font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
          ← Daftar mitra
        </Link>
        <h1 className="mt-2.5 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
          {awal ? `Ubah ${awal.nama}` : 'Mitra baru'}
        </h1>
        {awal && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-its-biru-pucat px-3 py-1 font-mono text-xs font-semibold text-its-biru-tua tabular-nums">
            {awal.kuota - awal.sisaKuota} mahasiswa sudah diterima · sisa kuota {awal.sisaKuota}
          </p>
        )}
      </header>

      <form
        onSubmit={simpan}
        className="grid gap-5 rounded-panel border border-garis bg-permukaan p-6 shadow-[0_1px_4px_rgba(18,123,190,0.06)] md:p-7"
        noValidate
      >
        <Field label="Nama mitra" pesan={salahField.nama}>
          <input
            value={isi.nama}
            onChange={(e) => ubah('nama', e.target.value)}
            placeholder="Contoh: PT Telkom Indonesia"
            className={inputKelas(salahField.nama)}
          />
        </Field>
        <Field label="Bidang" pesan={salahField.bidang}>
          <input
            value={isi.bidang}
            onChange={(e) => ubah('bidang', e.target.value)}
            placeholder="Contoh: Telekomunikasi & Jaringan"
            className={inputKelas(salahField.bidang)}
          />
        </Field>
        <Field label="Kota" pesan={salahField.kota}>
          <input
            value={isi.kota}
            onChange={(e) => ubah('kota', e.target.value)}
            placeholder="Contoh: Surabaya"
            className={inputKelas(salahField.kota)}
          />
        </Field>
        <Field label="Kuota" pesan={salahField.kuota}>
          <input
            type="number"
            min={0}
            value={Number.isNaN(isi.kuota) ? '' : isi.kuota}
            onChange={(e) => ubah('kuota', e.target.valueAsNumber)}
            className={`${inputKelas(salahField.kuota)} max-w-36 font-mono`}
          />
        </Field>

        <ErrorAlert error={error} />

        <div className="flex flex-wrap gap-3 border-t border-garis pt-4">
          <button type="submit" disabled={memproses} className={TOMBOL.utama}>
            {memproses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <Link to={PATHS.mitraList} className={TOMBOL.garis}>Batal</Link>
        </div>
      </form>
    </div>
  )
}

function Field({ label, pesan, children }: { label: string; pesan?: string; children: ReactElement }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-[0.06em] text-redup">{label}</span>
      {children}
      {pesan && <span className="text-sm font-semibold text-bahaya">{pesan}</span>}
    </label>
  )
}

function inputKelas(salah?: string): string {
  return `h-11 w-full rounded-kontrol border bg-latar/40 px-3.5 text-base text-tinta transition-colors placeholder:text-redup/60 focus:bg-permukaan ${
    salah ? 'border-bahaya focus:border-bahaya' : 'border-batas focus:border-its-biru'
  }`
}
