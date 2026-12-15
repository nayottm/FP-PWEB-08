import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { ItsKeyGraphicPattern } from '../../components/brand/ItsBrand'
import { ErrorAlert } from '../../components/ErrorAlert'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import { useFetch } from '../../lib/useFetch'
import { detailPath, PATHS } from '../../paths'
import type { MitraOption, PendaftaranDetail } from '../../types/api'
import { barisBaru, barisDariDetail, cekBaris, keBody, MAKS_PILIHAN, naikkan, type BarisPilihan } from './formPilihan'

const LABEL = 'text-sm font-semibold text-tinta'

// /pendaftaran/baru (daftar KP) dan /pendaftaran/:id/ubah (ubah pilihan saat masih DIAJUKAN). Hanya mahasiswa.
// Mode ubah memuat pendaftaran dulu, lalu mengisi formulir dengan pilihan yang tersimpan.
export function PendaftaranFormPage({ mode }: { mode: 'baru' | 'ubah' }) {
  const { id } = useParams()
  const { user } = useAuth()
  const lama = useFetch<PendaftaranDetail>(mode === 'ubah' ? `/pendaftaran/${id}` : null)
  const mitra = useFetch<MitraOption[]>('/mitra/options')

  // Judul selalu tampil (juga saat memuat/error), isi di bawahnya berganti sesuai kondisi.
  return (
    <div className="grid max-w-3xl gap-6">
      <Kepala mode={mode} kembaliKe={mode === 'ubah' && id ? detailPath(Number(id)) : PATHS.pendaftaranList} />
      {isiForm()}
    </div>
  )

  function isiForm() {
    const error = lama.error ?? mitra.error
    if (error) {
      return <ErrorAlert error={error} onRetry={() => { lama.reload(); mitra.reload() }} />
    }
    if (!mitra.data || (mode === 'ubah' && !lama.data)) {
      return <Memuat />
    }

    // Ubah hanya boleh oleh pemilik dan saat DIAJUKAN. Backend juga menolak (403/409); ini supaya tidak bingung.
    if (lama.data && (lama.data.status !== 'DIAJUKAN' || lama.data.mahasiswa.id !== user?.id)) {
      return (
        <div className="grid gap-4">
          <ErrorAlert error={new ApiError(409, 'Pilihan mitra hanya bisa diubah pemiliknya selama status masih Diajukan.')} saran={null} />
          <Link to={detailPath(lama.data.id)} className={`${TOMBOL.garis} justify-self-start`}>Kembali ke detail</Link>
        </div>
      )
    }

    return <FormPilihan key={lama.data?.id ?? 'baru'} lama={lama.data} mitra={mitra.data} />
  }
}

function Kepala({ mode, kembaliKe }: { mode: 'baru' | 'ubah'; kembaliKe: string }) {
  return (
    <header>
      <Link to={kembaliKe} className="inline-flex items-center gap-1 text-sm font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
        {mode === 'ubah' ? 'Kembali ke detail pendaftaran' : 'Kembali ke daftar pendaftaran'}
      </Link>
      <h1 className="mt-2.5 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
        {mode === 'ubah' ? 'Ubah Pilihan Mitra' : 'Daftar KP'}
      </h1>
      <p className="mt-2 max-w-prose text-sm text-redup">
        Pilih 1 sampai {MAKS_PILIHAN} mitra. Urutan menentukan prioritas: baris pertama adalah pilihan utama.
        Koordinator akan menerima kamu di salah satunya.
      </p>
    </header>
  )
}

function Memuat() {
  return (
    <p className="py-8 text-center text-redup motion-safe:animate-pulse">Memuat formulir…</p>
  )
}

function FormPilihan({ lama, mitra }: { lama: PendaftaranDetail | null; mitra: MitraOption[] }) {
  const navigate = useNavigate()
  const [baris, setBaris] = useState<BarisPilihan[]>(() => (lama ? barisDariDetail(lama.pilihan) : [barisBaru()]))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [errorApi, setErrorApi] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  function ubahBaris(kunci: number, perubahan: Partial<BarisPilihan>) {
    setBaris((semua) => semua.map((b) => (b.kunci === kunci ? { ...b, ...perubahan } : b)))
  }

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setErrorApi(null)

    // 1. Cek cepat di browser. Ada yang salah → tampilkan di samping field, tidak kirim.
    const salah = cekBaris(baris)
    setErrors(salah)
    if (Object.keys(salah).length > 0) return

    // 2. Kirim. Backend menjawab detail pendaftaran terbaru → langsung ke halaman detail.
    setMemproses(true)
    try {
      const hasil = lama
        ? await api<PendaftaranDetail>(`/pendaftaran/${lama.id}`, { method: 'PUT', body: keBody(baris) })
        : await api<PendaftaranDetail>('/pendaftaran', { method: 'POST', body: keBody(baris) })
      navigate(detailPath(hasil.id))
    } catch (err) {
      const apiError = err instanceof ApiError ? err : new ApiError(0, 'Terjadi kesalahan')
      setErrorApi(apiError)
      setErrors(apiError.errors) // pesan per field dari backend, mis. "pilihan.0.mitraId"
      setMemproses(false)
    }
  }

  // Mitra yang sudah dipakai baris lain tidak bisa dipilih lagi (mencegah "Mitra tidak boleh sama").
  const terpakai = (kunci: number) => new Set(baris.filter((b) => b.kunci !== kunci).map((b) => b.mitraId))
  const kembaliKe = lama ? detailPath(lama.id) : PATHS.pendaftaranList

  return (
    <form
      onSubmit={kirim}
      noValidate
      className="relative isolate grid gap-5 overflow-hidden rounded-panel border border-garis bg-permukaan p-6 shadow-[0_1px_4px_rgba(18,123,190,0.06)] md:p-7"
    >
      {/* Motif batik ITS abu-abu di sudut kanan bawah form. -z-10 + isolate: di atas latar putih form,
          tapi di belakang semua isian. */}
      <div
        className="pointer-events-none absolute right-0 bottom-0 -z-10 h-64 w-[min(28rem,90%)] [mask-image:radial-gradient(ellipse_at_bottom_right,black_5%,transparent_70%)]"
        aria-hidden="true"
      >
        <ItsKeyGraphicPattern varian="outline" ukuran={56} className="h-full w-full text-batas opacity-[0.45]" />
      </div>
      <ol className="grid gap-4">
        {baris.map((b, i) => (
          <BarisForm
            key={b.kunci}
            nomor={i + 1}
            baris={b}
            mitra={mitra}
            terpakai={terpakai(b.kunci)}
            errorMitra={errors[`pilihan.${i}.mitraId`]}
            errorPosisi={errors[`pilihan.${i}.posisi`]}
            onUbah={(perubahan) => ubahBaris(b.kunci, perubahan)}
            onNaik={i > 0 ? () => setBaris((s) => naikkan(s, i)) : undefined}
            onHapus={baris.length > 1 ? () => setBaris((s) => s.filter((x) => x.kunci !== b.kunci)) : undefined}
          />
        ))}
      </ol>

      {errors.pilihan && <p role="alert" className="text-sm font-semibold text-bahaya">{errors.pilihan}</p>}

      {baris.length < MAKS_PILIHAN ? (
        <button type="button" onClick={() => setBaris((s) => [...s, barisBaru()])} className={`${TOMBOL.garis} justify-self-start`}>
          Tambah pilihan ({baris.length}/{MAKS_PILIHAN})
        </button>
      ) : (
        <p className="text-sm text-redup">Sudah {MAKS_PILIHAN} pilihan, batas maksimal.</p>
      )}

      <ErrorAlert
        error={errorApi}
        saran={errorApi?.status === 409 ? 'Buka pendaftaranmu yang masih berjalan di menu Pendaftaran saya.' : undefined}
      />

      <div className="flex flex-wrap gap-3 border-t border-garis pt-4">
        <button type="submit" disabled={memproses} className={TOMBOL.utama}>
          {memproses ? 'Mengirim…' : lama ? 'Simpan perubahan' : 'Kirim pendaftaran'}
        </button>
        <Link to={kembaliKe} className={TOMBOL.garis}>Batal</Link>
      </div>
    </form>
  )
}

function BarisForm({ nomor, baris, mitra, terpakai, errorMitra, errorPosisi, onUbah, onNaik, onHapus }: {
  nomor: number
  baris: BarisPilihan
  mitra: MitraOption[]
  terpakai: Set<number | ''>
  errorMitra?: string
  errorPosisi?: string
  onUbah: (perubahan: Partial<BarisPilihan>) => void
  onNaik?: () => void
  onHapus?: () => void
}) {
  const dipilih = mitra.find((m) => m.id === baris.mitraId)
  const idMitra = `pilihan-${baris.kunci}-mitra`
  const idPosisi = `pilihan-${baris.kunci}-posisi`

  return (
    <li className="grid gap-3 rounded-kontrol border border-garis bg-latar/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-its-biru-tua tabular-nums">
          Pilihan {nomor}{nomor === 1 && <span className="font-semibold text-redup">(utama)</span>}
        </span>
        <span className="flex gap-2">
          {onNaik && (
            <button type="button" onClick={onNaik} className={TOMBOL.garis} aria-label={`Naikkan pilihan ${nomor}`}>Naikkan</button>
          )}
          {onHapus && (
            <button type="button" onClick={onHapus} className={TOMBOL.bahaya} aria-label={`Hapus pilihan ${nomor}`}>Hapus</button>
          )}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
        <div className="grid gap-1.5">
          <label htmlFor={idMitra} className={LABEL}>Mitra<span className="sr-only"> pilihan {nomor}</span></label>
          <select
            id={idMitra}
            value={baris.mitraId === '' ? '' : String(baris.mitraId)}
            onChange={(e) => onUbah({ mitraId: e.target.value ? Number(e.target.value) : '' })}
            aria-invalid={Boolean(errorMitra)}
            className={kontrol(errorMitra)}
          >
            <option value="">Pilih salah satu mitra</option>
            {mitra.map((m) => (
              <option key={m.id} value={m.id} disabled={terpakai.has(m.id)}>
                {m.nama}, {m.kota}, {m.sisaKuota > 0 ? `sisa ${m.sisaKuota}` : 'kuota penuh'}
              </option>
            ))}
          </select>
          {errorMitra && <span className="text-sm font-semibold text-bahaya">{errorMitra}</span>}
          {dipilih && dipilih.sisaKuota <= 0 && !errorMitra && (
            <span className="text-sm font-semibold text-st-menunggu">
              Kuota {dipilih.nama} sedang penuh. Kamu tetap bisa memilihnya, tapi peluang diterima kecil.
            </span>
          )}
          {dipilih && <span className="text-xs text-redup">Bidang: {dipilih.bidang}</span>}
        </div>

        <div className="grid content-start gap-1.5">
          <label htmlFor={idPosisi} className={LABEL}>Posisi<span className="sr-only"> pilihan {nomor}</span> (opsional)</label>
          <input
            id={idPosisi}
            value={baris.posisi}
            onChange={(e) => onUbah({ posisi: e.target.value })}
            placeholder="Contoh: Backend Developer"
            maxLength={100}
            aria-invalid={Boolean(errorPosisi)}
            className={`${kontrol(errorPosisi)} placeholder:text-redup/60`}
          />
          {errorPosisi && <span className="text-sm font-semibold text-bahaya">{errorPosisi}</span>}
        </div>
      </div>
    </li>
  )
}

function kontrol(salah?: string): string {
  return `h-11 w-full rounded-kontrol border bg-permukaan px-3.5 text-sm text-tinta transition-colors ${
    salah ? 'border-bahaya focus:border-bahaya' : 'border-batas focus:border-its-biru'
  }`
}
