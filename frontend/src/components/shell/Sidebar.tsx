import { Link } from 'react-router'
import { DevRoleSwitcher } from '../../mock/DevRoleSwitcher'
import type { AuthUser } from '../../types/api'
import { ItsBrandLockup, ItsKeyGraphicPattern } from '../brand/ItsBrand'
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

// Menu samping dominan Biru Tua Lambang ITS (#127BBE) dengan aksen Kuning Tua (#FDBB16)
// dan pola arsitektural Key Graphic ITS yang halus.
export function Sidebar({ items, aktif, buka, onTutup, user, onKeluar }: SidebarProps) {
  const posisiHp = buka ? 'fixed inset-y-0 left-0 z-30 flex w-[84%] max-w-sm menu-masuk shadow-2xl' : 'hidden'

  return (
    <aside
      id="menu-utama"
      className={`${posisiHp} relative flex-col gap-6 overflow-x-hidden overflow-y-auto bg-gradient-to-b from-its-biru via-its-biru to-[#0F6CA8] px-4 pt-6 pb-5 text-stempel-teks md:static md:flex md:w-[276px] md:shrink-0`}
    >
      {/* Garis aksen Kuning Tua ITS (#FDBB16) di puncak sidebar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-its-kuning" aria-hidden="true" />

      {/* Pola Key Graphic ITS halus di bagian bawah sidebar */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 overflow-hidden [mask-image:linear-gradient(to_top,black_15%,transparent_100%)]"
        aria-hidden="true"
      >
        <ItsKeyGraphicPattern
          varian="outline"
          ukuran={62}
          className="h-full w-full text-white opacity-[0.14]"
        />
      </div>

      {/* Lock-up identitas resmi ITS + SIKAP */}
      <div className="relative z-10 border-b border-white/20 px-1.5 pb-5 pr-12 md:pr-1.5">
        <ItsBrandLockup varian="putih" subjudul="Pendaftaran & monitoring KP" />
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

      <nav aria-label="Menu utama" className="relative z-10">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-stempel-muda/90">
          Navigasi
        </p>
        <ul className="grid gap-1.5">
          {items.map((m) => {
            const sedangAktif = m.to === aktif
            return (
              <li key={m.to}>
                <Link
                  to={m.to}
                  onClick={onTutup}
                  aria-current={sedangAktif ? 'page' : undefined}
                  className="group relative flex min-h-12 items-center gap-3 rounded-kontrol px-3.5 text-[16px] font-semibold transition-all hover:bg-white/14 focus-visible:outline-white aria-[current=page]:bg-white aria-[current=page]:text-its-biru-tua aria-[current=page]:shadow-sm md:min-h-10 md:text-[15px]"
                >
                  {sedangAktif && (
                    <span
                      className="absolute top-2 bottom-2 left-1 w-1 rounded-full bg-its-kuning"
                      aria-hidden="true"
                    />
                  )}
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

      <div className="relative z-10 mt-auto grid gap-4 px-1.5 text-sm">
        {/* Pemilih akun contoh: hanya tampil saat mock aktif (VITE_USE_MOCK=true). */}
        <DevRoleSwitcher />

        {/* Di HP, nama + peran + Keluar pindah ke bawah menu karena topbar sempit. */}
        {buka && (
          <div className="border-t border-white/25 pt-4 md:hidden">
            <Pengguna user={user} onKeluar={onKeluar} diSidebar />
          </div>
        )}

        <div className="border-t border-white/20 pt-3 text-[11px] leading-relaxed text-stempel-muda/85">
          <p className="font-semibold text-white/95">Institut Teknologi Sepuluh Nopember</p>
          <p className="mt-0.5 text-stempel-muda/80">Portal Kerja Praktik · © ITS 2026</p>
        </div>
      </div>
    </aside>
  )
}
