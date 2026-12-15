import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ItsKeyGraphicPattern, ItsLogo } from '../components/brand/ItsBrand'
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

  const label = 'text-sm font-semibold text-tinta'
  const input =
    'h-11 w-full rounded-kontrol border border-batas bg-latar/50 px-3.5 text-base text-tinta transition-colors placeholder:text-redup/60 focus:border-its-biru focus:bg-permukaan'

  return (
    <div className="grid min-h-dvh bg-permukaan md:grid-cols-[1.22fr_1fr]">
      {/* Panel kiri: logo resmi ITS versi putih, nama aplikasi, satu kalimat fungsi */}
      <section className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-gradient-to-b from-its-biru via-its-biru to-[#0F6CA8] p-6 text-white md:p-12">
        {/* Motif batik ITS putih memenuhi panel biru (gradasi sama dengan sidebar). Paling tebal di sisi kanan yang kosong,
            memudar ke kiri supaya logo dan tulisan tetap terbaca. */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_left,black_25%,rgba(0,0,0,0.35)_70%,rgba(0,0,0,0.15)_100%)]"
          aria-hidden="true"
        >
          <ItsKeyGraphicPattern varian="outline" ukuran={92} className="h-full w-full text-white opacity-[0.2]" />
        </div>
        <ItsLogo putih className="h-28 w-auto self-start md:h-40" />

        <div className="my-auto py-4">
          <p className="text-[clamp(3.75rem,11vw,7.5rem)] leading-[0.92] font-extrabold tracking-[-0.04em] text-white">
            SIKAP
          </p>
          {/* Aksen Kuning Tua ITS (#FDBB16) di bawah nama aplikasi */}
          <span className="mt-5 block h-1.5 w-44 rounded-full bg-its-kuning md:w-64" aria-hidden="true" />
          <p className="mt-5 max-w-md text-lg leading-relaxed text-stempel-muda">
            Sistem Informasi Kerja Praktik ITS. Daftar ke mitra, pantau penempatan, dan isi logbook di satu tempat.
          </p>
        </div>

        <p className="border-t border-its-kuning/60 pt-4 text-sm text-stempel-muda">Institut Teknologi Sepuluh Nopember</p>
      </section>

      {/* Panel formulir putih dengan motif batik ITS abu-abu di sudut kanan atas dan kiri bawah.
          isolate + -z-10: motif di atas latar putih, tapi di belakang formulir. */}
      <main className="relative isolate flex items-center justify-center overflow-hidden bg-permukaan p-6 md:p-12">
        <div
          className="pointer-events-none absolute top-0 right-0 -z-10 h-80 w-[min(32rem,100%)] [mask-image:radial-gradient(ellipse_at_top_right,black_5%,transparent_70%)]"
          aria-hidden="true"
        >
          <ItsKeyGraphicPattern varian="outline" ukuran={62} className="h-full w-full text-batas opacity-[0.5]" />
        </div>
        <div
          className="pointer-events-none absolute bottom-0 left-0 -z-10 h-80 w-[min(32rem,100%)] [mask-image:radial-gradient(ellipse_at_bottom_left,black_5%,transparent_70%)]"
          aria-hidden="true"
        >
          <ItsKeyGraphicPattern varian="outline" ukuran={62} className="h-full w-full text-batas opacity-[0.5]" />
        </div>
        <div className="grid w-full max-w-sm gap-8">
          <div>
            <h1 className="text-3xl leading-tight font-extrabold tracking-[-0.02em] text-its-biru-tua md:text-4xl">
              Masuk ke SIKAP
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
              {memproses ? 'Memproses…' : 'Masuk'}
            </button>
          </form>

          {/* Akun contoh hanya tampil selama mock aktif. Password semua akun mock: "password". */}
          {import.meta.env.VITE_USE_MOCK === 'true' && (
            <div className="border-t border-garis pt-4">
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
