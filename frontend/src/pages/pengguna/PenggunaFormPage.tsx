import { useState, type FormEvent, type ReactElement } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorAlert } from '../../components/ErrorAlert'
import { TOMBOL } from '../../components/tombol'
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api-error'
import { PATHS } from '../../paths'
import type { CreateUserInput, RoleBuatAkun, UserAkun } from '../../types/api'

const AWAL: CreateUserInput = {
  nama: '',
  role: 'MAHASISWA',
  nrpNip: '',
  email: '',
  password: '',
}

// /pengguna/baru (khusus koordinator): buat akun baru untuk Mahasiswa atau Dosen pembimbing.
export function PenggunaFormPage() {
  const navigate = useNavigate()
  const [isi, setIsi] = useState<CreateUserInput>(AWAL)
  const [konfirmasi, setKonfirmasi] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  function ubah<K extends keyof CreateUserInput>(field: K, nilai: CreateUserInput[K]) {
    setIsi((lama) => ({ ...lama, [field]: nilai }))
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (isi.password !== konfirmasi) {
      setError(new ApiError(400, 'Isian belum benar', { konfirmasi: 'Konfirmasi password tidak cocok' }))
      return
    }

    setMemproses(true)
    try {
      await api<UserAkun>('/users', { method: 'POST', body: isi })
      navigate(PATHS.penggunaList)
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'Terjadi kesalahan'))
      setMemproses(false)
    }
  }

  const salahField = error?.errors ?? {}
  const adalahDosen = isi.role === 'DOSEN'

  return (
    <div className="grid max-w-2xl gap-6">
      <header className="border-b border-garis pb-5">
        <Link to={PATHS.penggunaList} className="inline-flex items-center gap-1 text-sm font-semibold text-its-biru hover:text-its-biru-tua hover:underline">
          ← Daftar pengguna
        </Link>
        <h1 className="mt-2.5 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
          Buat akun baru
        </h1>
        <p className="mt-1.5 text-sm text-redup">
          Koordinator KP dapat membuat akun baru untuk Mahasiswa maupun Dosen pembimbing.
        </p>
      </header>

      <form
        onSubmit={simpan}
        className="grid gap-5 rounded-panel border border-garis bg-permukaan p-6 shadow-[0_1px_4px_rgba(18,123,190,0.06)] md:p-7"
        noValidate
      >
        <Field label="Peran" pesan={salahField.role}>
          <select
            value={isi.role}
            onChange={(e) => ubah('role', e.target.value as RoleBuatAkun)}
            className={inputKelas(salahField.role)}
          >
            <option value="MAHASISWA">Mahasiswa</option>
            <option value="DOSEN">Dosen pembimbing</option>
          </select>
        </Field>

        <Field label="Nama lengkap" pesan={salahField.nama}>
          <input
            type="text"
            value={isi.nama}
            onChange={(e) => ubah('nama', e.target.value)}
            placeholder={adalahDosen ? 'Contoh: Dr. Hendra Kusuma' : 'Contoh: Raka Pratama'}
            className={inputKelas(salahField.nama)}
          />
        </Field>

        <Field label={adalahDosen ? 'NIP' : 'NRP'} pesan={salahField.nrpNip}>
          <input
            type="text"
            inputMode="numeric"
            value={isi.nrpNip}
            onChange={(e) => ubah('nrpNip', e.target.value)}
            placeholder={adalahDosen ? 'Contoh: 198501012010121009' : 'Contoh: 5027259099'}
            className={`${inputKelas(salahField.nrpNip)} font-mono`}
          />
        </Field>

        <Field label="Email" pesan={salahField.email}>
          <input
            type="email"
            value={isi.email}
            onChange={(e) => ubah('email', e.target.value)}
            placeholder={adalahDosen ? 'dosen@its.ac.id' : 'mahasiswa@its.ac.id'}
            className={inputKelas(salahField.email)}
          />
        </Field>

        <Field label="Password" pesan={salahField.password}>
          <input
            type="password"
            autoComplete="new-password"
            value={isi.password}
            onChange={(e) => ubah('password', e.target.value)}
            placeholder="Minimal 6 karakter"
            className={inputKelas(salahField.password)}
          />
        </Field>

        <Field label="Konfirmasi password" pesan={salahField.konfirmasi}>
          <input
            type="password"
            autoComplete="new-password"
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            placeholder="Ulangi password"
            className={inputKelas(salahField.konfirmasi)}
          />
        </Field>

        <ErrorAlert error={error} />

        <div className="flex flex-wrap gap-3 border-t border-garis pt-4">
          <button type="submit" disabled={memproses} className={TOMBOL.utama}>
            {memproses ? 'Menyimpan…' : 'Buat akun'}
          </button>
          <Link to={PATHS.penggunaList} className={TOMBOL.garis}>Batal</Link>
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
