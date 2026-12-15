import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { ConfirmButton } from '../../components/ConfirmButton'
import { ErrorAlert } from '../../components/ErrorAlert'
import { StatusBadge } from '../../components/StatusBadge'
import { TOMBOL } from '../../components/tombol'
import { LABEL_AKSI, LABEL_STATUS } from '../../components/warnaStatus'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import { formatTanggal, formatWaktu, hariIniWib } from '../../lib/tanggal'
import { useFetch } from '../../lib/useFetch'
import { PATHS, ubahPath } from '../../paths'
import type { AuthUser, LogAktivitas, PendaftaranDetail, PilihanMitra, UserRingkas } from '../../types/api'
import { LogbookPanel } from '../logbook/LogbookPanel'
import { alasanTerimaNonaktif, getAksi, type AksiKey } from './aksi'

const LABEL = 'text-sm font-semibold text-redup'
// Judul bagian: garis tebal di bawah judul memisahkan bagian, tanpa kotak kartu.
const JUDUL_BAGIAN = 'border-b-2 border-its-biru-tua pb-2 text-xl font-bold text-its-biru-tua'

/** Fungsi yang menjalankan satu aksi ke backend lalu memuat ulang halaman. Dibagikan ke semua tombol aksi. */
type Jalankan = (pesanSukses: string, panggil: () => Promise<unknown>) => Promise<void>

// /pendaftaran/:id (semua peran; backend menolak 403 bila bukan haknya).
// Isi: ringkasan, pilihan mitra, tombol aksi sesuai status & peran (aksi.ts), timeline log, dan logbook (milik D).
export function PendaftaranDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const idValid = /^\d+$/.test(id ?? '')
  const { data, error, isLoading, reload } = useFetch<PendaftaranDetail>(idValid ? `/pendaftaran/${id}` : null)

  const [errorAksi, setErrorAksi] = useState<ApiError | null>(null)
  const [pesan, setPesan] = useState<string | null>(null)

  // Semua aksi lewat sini: kirim → tampilkan pesan → muat ulang (sukses maupun gagal),
  // supaya layar selalu sesuai database. Contoh gagal: 409 karena koordinator lain lebih dulu menekan.
  const jalankan: Jalankan = async (pesanSukses, panggil) => {
    setErrorAksi(null)
    setPesan(null)
    try {
      await panggil()
      setPesan(pesanSukses)
    } catch (e) {
      setErrorAksi(e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan'))
    }
    reload()
  }

  if (!idValid) return <ErrorAlert error={new ApiError(404, 'Alamat pendaftaran tidak valid')} />
  if (error) return <ErrorAlert error={error} onRetry={reload} />
  if (!data || !user) {
    return (
      <p className="py-8 text-center text-redup motion-safe:animate-pulse">Memuat pendaftaran…</p>
    )
  }

  const aksi = getAksi(data, user)
  const tampilLogbook = data.status === 'BERJALAN' || data.status === 'SELESAI'

  return (
    <div className={`grid gap-9 transition-opacity ${isLoading ? 'opacity-70' : ''}`} aria-busy={isLoading}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to={PATHS.pendaftaranList} className="inline-flex items-center gap-1 text-sm font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
            Kembali ke daftar pendaftaran
          </Link>
          <h1 className="mt-2.5 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
            {data.mahasiswa.nama}
          </h1>
          <p className="mt-1 font-mono text-sm text-redup tabular-nums">
            NRP {data.mahasiswa.nrpNip}, pendaftaran #{data.id}
          </p>
        </div>
        <StatusBadge status={data.status} besar />
      </header>

      {pesan && (
        <p role="status" className="rounded-kontrol border border-st-berhasil/40 border-l-4 border-l-st-berhasil bg-st-berhasil-latar px-4 py-3 font-semibold text-st-berhasil">
          {pesan}
        </p>
      )}
      <ErrorAlert error={errorAksi} />

      <Ringkasan data={data} />

      <PanelAksi data={data} aksi={aksi} jalankan={jalankan} />

      <TabelPilihan data={data} aksi={aksi} jalankan={jalankan} />

      {tampilLogbook && <LogbookPanel detail={data} onBerubah={reload} />}

      <Timeline log={data.log} />
    </div>
  )
}

// ───────────────────────── Ringkasan ─────────────────────────

function Ringkasan({ data }: { data: PendaftaranDetail }) {
  return (
    <section aria-label="Ringkasan" className="grid gap-4 border-y border-garis py-5 sm:grid-cols-2 lg:grid-cols-4">
      <Info label="Tanggal daftar">{formatTanggal(data.createdAt)}</Info>
      <Info label="Diterima di">{data.mitraDiterima?.nama ?? <Kosong />}</Info>
      <Info label="Dosen pembimbing">{data.dosen ? <NamaUser u={data.dosen} /> : <Kosong />}</Info>
      <Info label="Mulai KP">{data.tglMulai ? formatTanggal(data.tglMulai) : <Kosong />}</Info>
      {data.nilaiAkhir !== null && <Info label="Nilai akhir">{data.nilaiAkhir}</Info>}
    </section>
  )
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className={LABEL}>{label}</span>
      <span className="font-semibold text-tinta">{children}</span>
    </div>
  )
}

const Kosong = () => <span className="font-normal text-redup">Belum ada</span>
const NamaUser = ({ u }: { u: UserRingkas }) => <>{u.nama}</>

// ───────────────────────── Aksi status ─────────────────────────

/**
 * Tombol aksi di luar tabel pilihan. Terima/tolak mitra ada di baris tabel pilihan.
 * Tombol hanya membantu: backend tetap menolak (403/409) bila aksi tidak sah.
 */
function PanelAksi({ data, aksi, jalankan }: { data: PendaftaranDetail; aksi: AksiKey[]; jalankan: Jalankan }) {
  const ada = (k: AksiKey) => aksi.includes(k)
  const url = `/pendaftaran/${data.id}`
  const nama = data.mahasiswa.nama
  if (!aksi.some((k) => k !== 'terima' && k !== 'tolakMitra')) return null

  return (
    <section aria-labelledby="judul-aksi" className="grid gap-5 border-l-4 border-its-biru pl-5">
      <div>
        <h2 id="judul-aksi" className="text-xl font-bold text-its-biru-tua">Langkah berikutnya</h2>
        <p className="mt-1 text-sm text-redup">{petunjukAksi(data)}</p>
      </div>

      {/* Mahasiswa pemilik, status DIAJUKAN */}
      {(ada('ubah') || ada('batalkan')) && (
        <div className="flex flex-wrap items-start gap-3">
          {ada('ubah') && <Link to={ubahPath(data.id)} className={TOMBOL.garis}>Ubah pilihan mitra</Link>}
          {ada('batalkan') && (
            <ConfirmButton
              label="Batalkan pendaftaran"
              variant="danger"
              confirmText="Batalkan pendaftaran ini? Setelah dibatalkan kamu perlu mendaftar ulang."
              onConfirm={() => jalankan('Pendaftaran dibatalkan.', () => api(url, { method: 'DELETE' }))}
            />
          )}
        </div>
      )}

      {/* Koordinator, status DIAJUKAN */}
      {ada('verifikasi') && (
        <div className="flex flex-wrap items-start gap-3">
          <ConfirmButton
            label="Verifikasi berkas"
            confirmText={`Verifikasi berkas ${nama}? Setelah ini kamu bisa menerima di salah satu mitra pilihannya.`}
            onConfirm={() => jalankan('Berkas diverifikasi. Sekarang pilih mitra yang menerima.', () => api(`${url}/verifikasi`, { method: 'POST' }))}
          />
        </div>
      )}
      {ada('tolak') && (
        <AksiDenganAlasan
          label="Tolak berkas"
          confirmText={`Tolak berkas ${nama}? Status menjadi Ditolak dan tidak bisa diubah lagi.`}
          onKirim={(keterangan) => jalankan('Berkas ditolak.', () => api(`${url}/tolak`, { method: 'POST', body: { keterangan } }))}
        />
      )}

      {/* Koordinator, status DITERIMA */}
      {ada('mulai') && <FormMulai data={data} jalankan={jalankan} />}
      {ada('batalkanPenempatan') && (
        <AksiDenganAlasan
          label="Batalkan penempatan"
          confirmText={`Batalkan penempatan ${nama} di ${data.mitraDiterima?.nama ?? 'mitra'}? Kuota mitra dikembalikan dan pendaftaran menjadi Dibatalkan.`}
          onKirim={(keterangan) =>
            jalankan('Penempatan dibatalkan. Kuota mitra sudah dikembalikan.', () =>
              api(`${url}/batalkan-penempatan`, { method: 'POST', body: { keterangan } }),
            )
          }
        />
      )}
    </section>
  )
}

function petunjukAksi(data: PendaftaranDetail): string {
  if (data.status === 'DIAJUKAN') return 'Menunggu verifikasi berkas oleh koordinator.'
  if (data.status === 'DITERIMA') return `Diterima di ${data.mitraDiterima?.nama ?? 'mitra'}. Tentukan dosen pembimbing dan tanggal mulai.`
  return ''
}

/** Kolom alasan (opsional) + tombol konfirmasi. Dipakai tolak berkas dan batalkan penempatan. */
function AksiDenganAlasan({ label, confirmText, onKirim }: {
  label: string
  confirmText: string
  onKirim: (keterangan: string | undefined) => Promise<void>
}) {
  const [alasan, setAlasan] = useState('')
  const idAlasan = `alasan-${label.replace(/\s+/g, '-').toLowerCase()}`

  return (
    <div className="grid max-w-xl gap-2 rounded-kontrol border border-garis bg-latar/40 p-4">
      <label htmlFor={idAlasan} className={LABEL}>Alasan {label.toLowerCase()} (opsional)</label>
      <textarea
        id={idAlasan}
        value={alasan}
        onChange={(e) => setAlasan(e.target.value)}
        maxLength={500}
        rows={2}
        className="rounded-kontrol border border-batas bg-permukaan px-3.5 py-2 text-sm text-tinta focus:border-its-biru"
      />
      <span className="justify-self-start">
        <ConfirmButton label={label} variant="danger" confirmText={confirmText} onConfirm={() => onKirim(alasan.trim() || undefined)} />
      </span>
    </div>
  )
}

/** Aksi "Mulai": pilih dosen pembimbing (GET /dosen/options) + tanggal mulai → status BERJALAN. */
function FormMulai({ data, jalankan }: { data: PendaftaranDetail; jalankan: Jalankan }) {
  const dosen = useFetch<UserRingkas[]>('/dosen/options')
  const [dosenId, setDosenId] = useState('')
  const [tglMulai, setTglMulai] = useState(hariIniWib)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [memproses, setMemproses] = useState(false)

  async function kirim(e: FormEvent) {
    e.preventDefault()
    const salah: Record<string, string> = {}
    if (!dosenId) salah.dosenId = 'Pilih dosen pembimbing'
    if (!tglMulai) salah.tglMulai = 'Isi tanggal mulai'
    setErrors(salah)
    if (Object.keys(salah).length > 0) return

    setMemproses(true)
    await jalankan('KP dimulai. Mahasiswa sekarang bisa mengisi logbook.', async () => {
      try {
        await api(`/pendaftaran/${data.id}/mulai`, { method: 'POST', body: { dosenId: Number(dosenId), tglMulai } })
      } catch (err) {
        if (err instanceof ApiError) setErrors(err.errors) // pesan per field dari backend
        throw err
      }
    })
    setMemproses(false)
  }

  return (
    <form onSubmit={kirim} noValidate className="grid gap-4 rounded-kontrol border border-garis bg-latar/40 p-4">
      <h3 className="font-bold text-its-biru-tua">Mulai KP</h3>
      <ErrorAlert error={dosen.error} onRetry={dosen.reload} />
      <div className="flex flex-wrap items-start gap-4">
        <div className="grid min-w-64 gap-1.5">
          <label htmlFor="mulai-dosen" className={LABEL}>Dosen pembimbing</label>
          <select
            id="mulai-dosen"
            value={dosenId}
            onChange={(e) => setDosenId(e.target.value)}
            aria-invalid={Boolean(errors.dosenId)}
            className={kontrol(errors.dosenId)}
          >
            <option value="">{dosen.isLoading ? 'Memuat dosen…' : 'Pilih salah satu dosen'}</option>
            {(dosen.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.nama}</option>)}
          </select>
          {errors.dosenId && <span className="text-sm font-semibold text-bahaya">{errors.dosenId}</span>}
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="mulai-tanggal" className={LABEL}>Tanggal mulai</label>
          <input
            id="mulai-tanggal"
            type="date"
            value={tglMulai}
            onChange={(e) => setTglMulai(e.target.value)}
            aria-invalid={Boolean(errors.tglMulai)}
            className={kontrol(errors.tglMulai)}
          />
          {errors.tglMulai && <span className="text-sm font-semibold text-bahaya">{errors.tglMulai}</span>}
        </div>
      </div>
      <button type="submit" disabled={memproses} className={`${TOMBOL.utama} justify-self-start`}>
        {memproses ? 'Memproses…' : 'Mulai KP'}
      </button>
    </form>
  )
}

function kontrol(salah?: string): string {
  return `h-10 rounded-kontrol border bg-permukaan px-3 text-sm text-tinta ${
    salah ? 'border-bahaya focus:border-bahaya' : 'border-batas focus:border-its-biru'
  }`
}

// ───────────────────────── Pilihan mitra ─────────────────────────

/** Tabel pilihan mitra. Saat DIVERIFIKASI, koordinator menerima/menolak per baris yang masih MENUNGGU. */
function TabelPilihan({ data, aksi, jalankan }: { data: PendaftaranDetail; aksi: AksiKey[]; jalankan: Jalankan }) {
  const bisaPutuskan = aksi.includes('terima')

  return (
    <section aria-labelledby="judul-pilihan" className="grid gap-4">
      <div>
        <h2 id="judul-pilihan" className={JUDUL_BAGIAN}>Pilihan mitra</h2>
        {bisaPutuskan && (
          <p className="mt-2 text-sm text-redup">
            Terima di satu mitra. Pilihan lain otomatis gugur. Tolak pilihan yang tidak cocok bila perlu.
          </p>
        )}
      </div>

      {data.pilihan.length === 0 ? (
        <p className="text-sm text-redup">Belum ada pilihan mitra.</p>
      ) : (
        <ol className="grid divide-y divide-garis">
          {data.pilihan.map((p) => (
            <BarisPilihanMitra
              key={p.id}
              pilihan={p}
              pendaftaran={data}
              bisaPutuskan={bisaPutuskan && p.status === 'MENUNGGU'}
              jalankan={jalankan}
            />
          ))}
        </ol>
      )}
    </section>
  )
}

function BarisPilihanMitra({ pilihan: p, pendaftaran, bisaPutuskan, jalankan }: {
  pilihan: PilihanMitra
  pendaftaran: PendaftaranDetail
  bisaPutuskan: boolean
  jalankan: Jalankan
}) {
  const url = `/pendaftaran/${pendaftaran.id}`
  const alasan = alasanTerimaNonaktif(p)
  const nama = pendaftaran.mahasiswa.nama

  return (
    <li className="grid gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[auto_1fr_auto] md:items-center">
      <span className="w-20 text-sm font-semibold text-redup tabular-nums">Pilihan {p.prioritas}</span>
      <div className="grid gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-tinta">{p.mitra.nama}</span>
          <StatusBadge status={p.status} />
        </span>
        <span className="text-sm text-redup">
          {p.mitra.bidang}, {p.mitra.kota}
          {p.posisi && <>, posisi <span className="font-semibold text-tinta">{p.posisi}</span></>}
        </span>
        <span className={`font-mono text-xs tabular-nums ${p.mitra.sisaKuota > 0 ? 'text-redup' : 'font-bold text-bahaya'}`}>
          {p.mitra.sisaKuota > 0 ? `Sisa kuota ${p.mitra.sisaKuota}` : 'Kuota penuh'}
        </span>
      </div>

      {bisaPutuskan && (
        <span className="flex flex-wrap items-start gap-2">
          <ConfirmButton
            label={`Terima di ${p.mitra.nama}`}
            disabled={alasan !== null}
            keterangan={alasan ?? undefined}
            confirmText={`Terima ${nama} di ${p.mitra.nama}? Sisa kuota berkurang 1 dan pilihan lain gugur.`}
            onConfirm={() =>
              jalankan(`${nama} diterima di ${p.mitra.nama}.`, () => api(`${url}/terima`, { method: 'POST', body: { mitraId: p.mitra.id } }))
            }
          />
          <ConfirmButton
            label="Tolak"
            variant="danger"
            confirmText={`Tolak pilihan ${p.mitra.nama}?`}
            onConfirm={() =>
              jalankan(`Pilihan ${p.mitra.nama} ditolak.`, () => api(`${url}/tolak-mitra`, { method: 'POST', body: { mitraId: p.mitra.id } }))
            }
          />
        </span>
      )}
    </li>
  )
}

// ───────────────────────── Timeline ─────────────────────────

// Label aksi (LABEL_AKSI) ada di components/warnaStatus.ts, dipakai juga oleh dashboard.

/** Riwayat semua perubahan (tabel LogAktivitas), terbaru di atas. */
function Timeline({ log }: { log: LogAktivitas[] }) {
  return (
    <section aria-labelledby="judul-timeline" className="grid gap-4">
      <h2 id="judul-timeline" className={JUDUL_BAGIAN}>Riwayat aktivitas</h2>
      {log.length === 0 ? (
        <p className="text-sm text-redup">Belum ada aktivitas.</p>
      ) : (
        <ol className="grid divide-y divide-garis">
          {log.map((l) => (
            <li key={l.id} className="grid gap-0.5 py-3">
              <span className="font-semibold text-tinta">
                {LABEL_AKSI[l.aksi] ?? l.aksi}
                {l.statusKe && l.statusDari !== l.statusKe && (
                  <span className="font-normal text-redup">, status {l.statusDari ? `${LABEL_STATUS[l.statusDari]} menjadi ` : ''}{LABEL_STATUS[l.statusKe]}</span>
                )}
              </span>
              <span className="text-sm text-redup">
                {l.user.nama} ({peran(l.user.role)}), <time dateTime={l.createdAt}>{formatWaktu(l.createdAt)}</time>
              </span>
              {l.keterangan && <span className="text-sm text-tinta">“{l.keterangan}”</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function peran(role: AuthUser['role']): string {
  return role === 'KOORDINATOR' ? 'koordinator' : role === 'DOSEN' ? 'dosen' : 'mahasiswa'
}
