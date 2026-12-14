import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ItsKeyGraphicMotif, ItsKeyGraphicPattern, ItsTechnoShield, ItsWordmark } from '../components/brand/ItsBrand'
import { ErrorAlert } from '../components/ErrorAlert'
import { TOMBOL } from '../components/tombol'
import { api } from '../lib/api'
import { ApiError } from '../lib/api-error'
import { DevRoleSwitcher } from '../mock/DevRoleSwitcher'
import { PATHS } from '../paths'
import type { LoginRequest, LoginResponse } from '../types/api'

// Halaman /login bertema resmi ITS Brand Guideline 2026:
// Panel hero dominan Biru Tua Lambang (#127BBE) dengan Key Graphic ITS & aksen Kuning Tua (#FDBB16),
// berdampingan dengan panel formulir putih bersih.
export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ApiError | null>(null)
  const [memproses, setMemproses] = useState(false)

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setMemproses(true)
    try {
      const hasil = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password } satisfies LoginRequest,
      })
      login(hasil)
      navigate(hasil.user.role === 'KOORDINATOR' ? PATHS.dashboard : PATHS.pendaftaranList, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, 'Terjadi kesalahan'))
      setMemproses(false)
    }
  }

  const label = 'text-xs font-semibold uppercase tracking-[0.06em] text-redup'
  const input =
    'h-11 w-full rounded-kontrol border border-batas bg-latar/50 px-3.5 text-base text-tinta transition-colors placeholder:text-redup/60 focus:border-its-biru focus:bg-permukaan'

  return (
    <div className="grid min-h-dvh bg-permukaan md:grid-cols-[1.22fr_1fr]">
      {/* Panel Hero ITS: Biru Tua Lambang (#127BBE) + Key Graphic ITS + aksen Kuning Tua (#FDBB16) */}
      <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-gradient-to-br from-its-biru via-its-biru to-[#0D639B] p-6 text-white md:p-12">
        {/* Garis puncak Kuning Tua ITS */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-its-kuning" aria-hidden="true" />

        {/* Pola Key Graphic ITS di separuh bawah (terinspirasi Booth Kreasi PDF halaman 42) */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] overflow-hidden [mask-image:linear-gradient(to_top,black_30%,transparent_100%)]"
          aria-hidden="true"
        >
          <ItsKeyGraphicPattern
            varian="outline"
            ukuran={74}
            className="h-full w-full text-white opacity-[0.14]"
          />
        </div>

        {/* Dekorasi pendaran Biru Muda Lambang (#75BDE0) halus */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-its-biru-muda/25 blur-3xl"
          aria-hidden="true"
        />

        {/* Header Logo ITS Resmi (identitas umum ITS, monokrom putih di atas biru) */}
        <div className="relative z-10 flex items-center gap-3.5">
          <ItsTechnoShield varian="putih" className="h-12 w-auto" />
          <div className="flex flex-col leading-none">
            <ItsWordmark className="h-6 w-auto text-white" />
            <span
              className="mt-1.5 text-[11px] leading-tight tracking-[0.04em] text-white/95"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Institut Teknologi Sepuluh Nopember
            </span>
          </div>
        </div>

        {/* Judul Utama SIKAP */}
        <div className="relative z-10 my-auto py-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.06em] uppercase backdrop-blur-xs">
            <span className="size-2 rounded-full bg-its-kuning" aria-hidden="true" />
            Sistem Informasi Kerja Praktik
          </div>

          <p className="mt-4 text-[clamp(3.75rem,11vw,7.5rem)] leading-[0.92] font-extrabold tracking-[-0.04em] text-white">
            SIKAP
          </p>

          <div className="mt-4 h-1 w-16 rounded-full bg-its-kuning" aria-hidden="true" />

          <p className="mt-4 max-w-md text-lg leading-relaxed text-stempel-muda">
            Pendaftaran, penempatan mitra, dan monitoring kerja praktik dalam satu portal terpadu.
          </p>
        </div>

        {/* 3 Tahap Alur Kerja Praktik */}
        <ol className="relative z-10 grid grid-cols-3 border-t border-white/25 pt-4 text-xs font-semibold uppercase tracking-[0.06em]">
          {['Daftar', 'Diterima', 'Berjalan'].map((tahap, i) => (
            <li
              key={tahap}
              className="border-r border-white/20 pr-3 last:border-r-0 [&:not(:first-child)]:pl-3"
            >
              <span className="block font-mono text-sm font-bold text-its-kuning">0{i + 1}</span>
              <span className="mt-0.5 block text-white/95">{tahap}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Panel Formulir Putih Bersih */}
      <main className="flex items-center justify-center bg-permukaan p-6 md:p-12">
        <div className="grid w-full max-w-sm gap-8">
          <div>
            <div className="inline-flex items-center gap-2 text-its-biru">
              <ItsKeyGraphicMotif varian="outline" className="size-5" />
              <p className="text-xs font-bold uppercase tracking-[0.08em]">Masuk Portal</p>
            </div>
            <h1 className="mt-2 text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
              Selamat datang
            </h1>
            <p className="mt-1.5 text-sm text-redup">
              Masuk menggunakan akun terdaftar untuk mengakses layanan Kerja Praktik ITS.
            </p>
          </div>

          <form onSubmit={kirim} className="grid gap-5" noValidate>
            <label className="grid gap-1.5">
              <span className={label}>Email</span>
              <input
                type="email"
                autoComplete="username"
                placeholder="nama@its.ac.id"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
              />
            </label>

            <label className="grid gap-1.5">
              <span className={label}>Password</span>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Masukkan password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </label>

            <ErrorAlert error={error} />

            <button type="submit" disabled={memproses} className={`${TOMBOL.utama} mt-1 w-full`}>
              {memproses ? 'Memproses…' : 'Masuk →'}
            </button>
          </form>

          {/* Akun contoh hanya tampil selama mock aktif. Password semua akun mock: "password". */}
          {import.meta.env.VITE_USE_MOCK === 'true' && (
            <div className="rounded-panel border border-garis bg-latar/80 p-4">
              <DevRoleSwitcher />
            </div>
          )}

          <p className="text-center text-xs text-redup/80">
            © 2026 Institut Teknologi Sepuluh Nopember
          </p>
        </div>
      </main>
    </div>
  )
}
