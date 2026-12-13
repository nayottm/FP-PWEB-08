import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ErrorAlert } from '../components/ErrorAlert'
import { TOMBOL } from '../components/tombol'
import { api } from '../lib/api'
import { ApiError } from '../lib/api-error'
import { DevRoleSwitcher } from '../mock/DevRoleSwitcher'
import { PATHS } from '../paths'
import type { LoginRequest, LoginResponse } from '../types/api'

// Halaman /login (milik D). Gaya: tata letak ala Anduril (judul raksasa, label kecil kapital, garis tipis),
// warna tetap tema tim. Alur: isi form → POST /auth/login → login() dari useAuth → pindah halaman sesuai peran.
export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  async function kirim(e: FormEvent) {
    e.preventDefault() // cegah browser me-reload halaman saat form dikirim
    setError(null)
    setMemproses(true)
    try {
      const hasil = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password } satisfies LoginRequest,
      })
      login(hasil) // tulis ke localStorage (buku catatan) dan state (papan tulis)
      // Koordinator langsung ke dashboard; mahasiswa dan dosen ke daftar pendaftaran.
      navigate(hasil.user.role === 'KOORDINATOR' ? PATHS.dashboard : PATHS.pendaftaranList, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'Terjadi kesalahan'))
      setMemproses(false)
    }
  }

  const label = 'text-xs font-semibold uppercase tracking-[0.04em] text-redup'
  const input = 'h-11 w-full border-b-2 border-batas bg-transparent px-0 text-lg text-tinta outline-offset-4 focus:border-stempel'

  return (
    <div className="grid min-h-dvh md:grid-cols-[1.2fr_1fr]">
      {/* Panel judul: huruf raksasa rapat + metadata mono, seperti hero Anduril. */}
      <section className="flex flex-col justify-between gap-10 bg-stempel p-6 text-stempel-teks md:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.04em] text-stempel-muda">
          Sistem Informasi Kerja Praktik · DTI ITS
        </p>
        <div>
          <p className="text-[clamp(4rem,14vw,11rem)] leading-[0.9] font-extrabold tracking-[-0.04em]">SIKAP</p>
          <p className="mt-4 max-w-md text-lg leading-snug text-stempel-muda">
            Pendaftaran, penempatan, dan monitoring KP dalam satu tempat.
          </p>
        </div>
        <ol className="grid grid-cols-3 border-t border-stempel-muda/40 font-mono text-xs uppercase tracking-[0.04em]">
          {['Daftar', 'Diterima', 'Berjalan'].map((tahap, i) => (
            <li key={tahap} className="border-r border-stempel-muda/40 pt-3 pr-3 last:border-r-0 [&:not(:first-child)]:pl-3">
              <span className="block text-stempel-muda">0{i + 1}</span>
              {tahap}
            </li>
          ))}
        </ol>
      </section>

      {/* Panel formulir */}
      <main className="flex items-center p-6 md:p-12">
        <div className="grid w-full max-w-sm gap-8">
          <div>
            <p className={label}>Masuk</p>
            <h1 className="mt-1 text-4xl leading-[1.05] font-bold tracking-[-0.02em]">Selamat datang</h1>
          </div>

          <form onSubmit={kirim} className="grid gap-6" noValidate>
            <label className="grid gap-1">
              <span className={label}>Email</span>
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
              />
            </label>

            <label className="grid gap-1">
              <span className={label}>Password</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </label>

            <ErrorAlert error={error} />

            <button type="submit" disabled={memproses} className={`${TOMBOL.utama} w-full`}>
              {memproses ? 'Memproses…' : 'Masuk →'}
            </button>
          </form>

          {/* Akun contoh milik C, hanya tampil selama mock aktif. Password semua akun mock: "password". */}
          <div className="border-t border-garis pt-6">
            <DevRoleSwitcher />
          </div>
        </div>
      </main>
    </div>
  )
}
