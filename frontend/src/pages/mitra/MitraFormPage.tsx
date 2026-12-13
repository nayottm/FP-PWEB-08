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

// /mitra/baru dan /mitra/:id/edit (milik D). Mode ubah memuat data dulu, lalu mengisi formulir.
export function MitraFormPage({ mode }: { mode: 'baru' | 'ubah' }) {
  const { id } = useParams()
  const { data, error, isLoading, reload } = useFetch<Mitra>(mode === 'ubah' ? `/mitra/${id}` : null)

  if (mode === 'ubah' && error) return <ErrorAlert error={error} onRetry={reload} />
  if (mode === 'ubah' && (isLoading || !data)) return <p className="text-redup motion-safe:animate-pulse">Memuat mitra…</p>

  // key: formulir dibuat ulang bila mitra lain dibuka, supaya isian awal ikut berganti.
  return <FormMitra key={data?.id ?? 'baru'} awal={data ?? null} />
}

function FormMitra({ awal }: { awal: Mitra | null }) {
  const navigate = useNavigate()
  const [isi, setIsi] = useState<MitraInput>(awal ? { nama: awal.nama, bidang: awal.bidang, kota: awal.kota, kuota: awal.kuota } : KOSONG)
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
    <div className="grid max-w-xl gap-8">
      <header className="border-b border-garis pb-6">
        <Link to={PATHS.mitraList} className="text-sm font-bold text-stempel hover:underline">← Daftar mitra</Link>
        <h1 className="mt-3 text-4xl leading-[1.05] font-bold tracking-[-0.02em]">{awal ? `Ubah ${awal.nama}` : 'Mitra baru'}</h1>
        {awal && (
          <p className="mt-2 font-mono text-sm text-redup tabular-nums">
            {awal.kuota - awal.sisaKuota} mahasiswa sudah diterima · sisa kuota {awal.sisaKuota}
          </p>
        )}
      </header>

      <form onSubmit={simpan} className="grid gap-6" noValidate>
        <Field label="Nama mitra" pesan={salahField.nama}>
          <input value={isi.nama} onChange={(e) => ubah('nama', e.target.value)} className={inputKelas(salahField.nama)} />
        </Field>
        <Field label="Bidang" pesan={salahField.bidang}>
          <input value={isi.bidang} onChange={(e) => ubah('bidang', e.target.value)} className={inputKelas(salahField.bidang)} />
        </Field>
        <Field label="Kota" pesan={salahField.kota}>
          <input value={isi.kota} onChange={(e) => ubah('kota', e.target.value)} className={inputKelas(salahField.kota)} />
        </Field>
        <Field label="Kuota" pesan={salahField.kuota}>
          <input
            type="number"
            min={0}
            value={Number.isNaN(isi.kuota) ? '' : isi.kuota}
            onChange={(e) => ubah('kuota', e.target.valueAsNumber)}
            className={`${inputKelas(salahField.kuota)} max-w-32 font-mono`}
          />
        </Field>

        <ErrorAlert error={error} />

        <div className="flex gap-3">
          <button type="submit" disabled={memproses} className={TOMBOL.utama}>{memproses ? 'Menyimpan…' : 'Simpan'}</button>
          <Link to={PATHS.mitraList} className={TOMBOL.garis}>Batal</Link>
        </div>
      </form>
    </div>
  )
}

/** Label kecil kapital + isian + pesan error dari API tepat di bawah field. */
function Field({ label, pesan, children }: { label: string; pesan?: string; children: ReactElement }) {
  return (
    <label className="grid gap-1">
      <span className="text-xs font-semibold uppercase tracking-[0.04em] text-redup">{label}</span>
      {children}
      {pesan && <span className="text-sm font-bold text-bahaya">{pesan}</span>}
    </label>
  )
}

function inputKelas(salah?: string): string {
  return `h-11 w-full border-b-2 bg-transparent px-0 text-lg ${salah ? 'border-bahaya' : 'border-batas focus:border-stempel'}`
}
