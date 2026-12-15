import { Link } from 'react-router'
import { DevRoleSwitcher } from '../../mock/DevRoleSwitcher'
import type { AuthUser } from '../../types/api'
import { ItsKeyGraphicPattern, ItsLogo } from '../brand/ItsBrand'
import { Ikon } from './Ikon'
import type { MenuItem } from './menu'
import { Pengguna } from './Pengguna'

interface SidebarProps {
  items: MenuItem[]
  aktif: string | null // alamat menu yang sedang dibuka (dari menuAktif)
  buka: boolean        // hanya berarti di HP: menu sedang ditampilkan sebagai laci
  onTutup: () => void
  user: AuthUser
  onKeluar: () => void
}

// Menu samping Biru Tua Lambang ITS (#127BBE).
// Di laptop: `sticky top-0 h-dvh`, jadi menu diam di tempat saat isi halaman di-scroll.
export function Sidebar({ items, aktif, buka, onTutup, user, onKeluar }: SidebarProps) {
  const posisiHp = buka ? 'fixed inset-y-0 left-0 z-30 flex w-[84%] max-w-sm menu-masuk shadow-2xl' : 'hidden'

  return (
    <aside
      id="menu-utama"
      className={`${posisiHp} flex-col gap-6 overflow-x-hidden overflow-y-auto bg-gradient-to-b from-its-biru via-its-biru to-[#0F6CA8] px-4 pt-5 pb-5 text-stempel-teks md:sticky md:top-0 md:flex md:h-dvh md:w-[264px] md:shrink-0`}
    >
      {/* Motif Key Graphic ITS (batik): muncul dari atas dan dari bawah, memudar ke tengah sidebar */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden [mask-image:linear-gradient(to_bottom,black_10%,transparent_100%)]"
        aria-hidden="true"
      >
        <ItsKeyGraphicPattern varian="outline" ukuran={62} className="h-full w-full text-white opacity-[0.2]" />
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 overflow-hidden [mask-image:linear-gradient(to_top,black_15%,transparent_100%)]"
        aria-hidden="true"
      >
        <ItsKeyGraphicPattern varian="outline" ukuran={62} className="h-full w-full text-white opacity-[0.24]" />
      </div>

      {/* Logo resmi ITS versi putih (dari file asli), lalu nama aplikasi */}
      <div className="relative pr-12 md:pr-0">
        <ItsLogo putih className="h-auto w-full max-w-[180px]" />
        <p className="mt-5 text-xl font-extrabold tracking-tight text-white">SIKAP</p>
        {/* Aksen Kuning Tua ITS (#FDBB16) */}
        <span className="mt-1.5 block h-1 w-[70px] rounded-full bg-its-kuning" aria-hidden="true" />
        <p className="mt-2 text-sm text-stempel-muda">Pendaftaran dan monitoring KP</p>
      </div>

      {buka && (
        <button
          type="button"
          onClick={onTutup}
          autoFocus
          className="absolute top-4 right-4 z-20 grid size-11 place-items-center rounded-kontrol border-2 border-white/40 text-white transition-colors hover:border-white hover:bg-white/10 md:hidden"
        >
          <Ikon nama="tutup" className="size-[22px]" />
          <span className="sr-only">Tutup menu</span>
        </button>
      )}

      <nav aria-label="Menu utama" className="relative border-t border-white/20 pt-4">
        <ul className="grid gap-1">
          {items.map((m) => {
            const sedangAktif = m.to === aktif
            return (
              <li key={m.to}>
                <Link
                  to={m.to}
                  onClick={onTutup}
                  aria-current={sedangAktif ? 'page' : undefined}
                  className="group flex min-h-12 items-center gap-3 rounded-kontrol px-3.5 text-[16px] font-semibold transition-colors hover:bg-white/14 focus-visible:outline-white aria-[current=page]:bg-white aria-[current=page]:text-its-biru-tua aria-[current=page]:shadow-[inset_4px_0_0_var(--color-its-kuning)] md:min-h-10 md:text-[15px]"
                >
                  <Ikon
                    nama={m.ikon}
                    className={`size-5 ${sedangAktif ? 'text-its-biru' : 'text-stempel-muda group-hover:text-white'}`}
                  />
                  {m.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="relative mt-auto grid gap-4 px-1.5 text-sm">
        {/* Pemilih akun contoh: hanya tampil saat mock aktif (VITE_USE_MOCK=true). */}
        <DevRoleSwitcher />

        {/* Di HP, nama + peran + Keluar pindah ke bawah menu karena topbar sempit. */}
        {buka && (
          <div className="border-t border-white/25 pt-4 md:hidden">
            <Pengguna user={user} onKeluar={onKeluar} diSidebar />
          </div>
        )}

        <p className="border-t border-white/20 pt-3 text-xs leading-relaxed text-stempel-muda">
          Portal Kerja Praktik ITS, 2026
        </p>
      </div>
    </aside>
  )
}
