import { Link } from 'react-router'
import { DevRoleSwitcher } from '../../mock/DevRoleSwitcher'
import type { AuthUser } from '../../types/api'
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

// Menu samping berwarna tinta stempel.
// Laptop (md ke atas): selalu tampil di kiri. HP: tersembunyi, muncul sebagai laci saat hamburger ditekan.
export function Sidebar({ items, aktif, buka, onTutup, user, onKeluar }: SidebarProps) {
  const posisiHp = buka ? 'fixed inset-y-0 left-0 z-30 flex w-[84%] max-w-sm menu-masuk' : 'hidden'

  return (
    <aside
      id="menu-utama"
      className={`${posisiHp} flex-col gap-7 overflow-x-hidden overflow-y-auto bg-stempel px-4 py-6 text-stempel-teks md:static md:flex md:w-[268px] md:shrink-0`}
    >
      <div className="flex items-center gap-2.5 px-2 pr-14 md:pr-2">
        <span className="grid size-9 place-items-center rounded-kecil bg-latar text-xl font-extrabold text-stempel-tua" aria-hidden="true">S</span>
        <span>
          <span className="block text-[22px] leading-none font-extrabold tracking-wide">SIKAP</span>
          <span className="mt-1 block text-[13px] text-balance text-stempel-muda">Pendaftaran & monitoring KP</span>
        </span>
      </div>

      {buka && (
        <button
          type="button"
          onClick={onTutup}
          autoFocus
          className="absolute top-4 right-4 grid size-11 place-items-center rounded-kontrol border-2 border-stempel-muda md:hidden"
        >
          <Ikon nama="tutup" className="size-[22px]" />
          <span className="sr-only">Tutup menu</span>
        </button>
      )}

      <nav aria-label="Menu utama">
        <ul className="grid gap-1">
          {items.map((m) => (
            <li key={m.to}>
              <Link
                to={m.to}
                onClick={onTutup}
                aria-current={m.to === aktif ? 'page' : undefined}
                className="flex min-h-12 items-center gap-3 rounded-kontrol px-3 text-[17px] font-semibold hover:bg-stempel-teks/10 focus-visible:outline-stempel-teks aria-[current=page]:bg-latar aria-[current=page]:text-stempel-tua md:min-h-10 md:text-base"
              >
                <Ikon nama={m.ikon} />
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto grid gap-4 px-2 text-sm">
        {/* Pemilih akun contoh: hanya tampil saat mock aktif (VITE_USE_MOCK=true). */}
        <DevRoleSwitcher />
        {/* Di HP, nama + peran + Keluar pindah ke bawah menu karena topbar sempit. */}
        {buka && (
          <div className="border-t border-stempel-muda pt-4 md:hidden">
            <Pengguna user={user} onKeluar={onKeluar} diSidebar />
          </div>
        )}
      </div>
    </aside>
  )
}
