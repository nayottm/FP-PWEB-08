import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { PATHS } from '../paths'
import { ItsKeyGraphicMotif, ItsTechnoShield } from './brand/ItsBrand'
import { Ikon } from './shell/Ikon'
import { inisial, MENU_PER_ROLE, menuAktif } from './shell/menu'
import { Pengguna } from './shell/Pengguna'
import { Sidebar } from './shell/Sidebar'

// Kerangka aplikasi (app shell): menu samping per peran + topbar putih bersih + isi halaman (<Outlet />).
export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuBuka, setMenuBuka] = useState(false) // laci menu di HP
  const hamburgerRef = useRef<HTMLButtonElement>(null)

  function tutupMenu() {
    setMenuBuka(false)
    hamburgerRef.current?.focus() // fokus kembali ke tombol asal, supaya pengguna keyboard tidak tersesat
  }

  // Esc menutup laci menu. Listener dilepas lagi saat laci tertutup (cleanup useEffect).
  useEffect(() => {
    if (!menuBuka) return
    function tekanTombol(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setMenuBuka(false)
      hamburgerRef.current?.focus()
    }
    window.addEventListener('keydown', tekanTombol)
    return () => window.removeEventListener('keydown', tekanTombol)
  }, [menuBuka])

  // Belum login: semua halaman di dalam kerangka ini butuh sesi.
  if (!user) return <Navigate to={PATHS.login} replace />

  // Keluar = hapus sesi (localStorage sikap.auth) lalu ke halaman login.
  function keluar() {
    logout()
    navigate(PATHS.login, { replace: true })
  }

  const items = MENU_PER_ROLE[user.role]

  return (
    <div className="flex min-h-dvh bg-latar">
      <Sidebar
        items={items}
        aktif={menuAktif(items, pathname)}
        buka={menuBuka}
        onTutup={tutupMenu}
        user={user}
        onKeluar={keluar}
      />

      {/* Latar gelap di belakang laci menu (HP). Klik = tutup. */}
      {menuBuka && (
        <div
          className="fixed inset-0 z-20 bg-its-biru-tua/50 backdrop-blur-[1px] md:hidden"
          onClick={tutupMenu}
          aria-hidden="true"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-garis bg-permukaan/95 px-4 py-3 shadow-[0_1px_3px_rgba(18,123,190,0.06)] backdrop-blur-sm md:px-8 md:py-3.5">
          <button
            ref={hamburgerRef}
            type="button"
            onClick={() => setMenuBuka(true)}
            aria-expanded={menuBuka}
            aria-controls="menu-utama"
            className="grid size-11 shrink-0 place-items-center rounded-kontrol border border-batas bg-permukaan text-its-biru-tua transition-colors hover:border-its-biru hover:bg-its-biru-pucat md:hidden"
          >
            <Ikon nama="menu" className="size-[22px]" />
            <span className="sr-only">Buka menu</span>
          </button>

          {/* Identitas ringkas pada layar HP */}
          <div className="flex items-center gap-2 md:hidden">
            <ItsTechnoShield varian="biru" className="h-7 w-auto" />
            <span className="text-lg font-extrabold tracking-tight text-its-biru-tua">SIKAP</span>
          </div>

          {/* Tanda institusi halus pada layar laptop */}
          <div className="hidden items-center gap-2.5 md:flex">
            <ItsKeyGraphicMotif varian="outline" className="size-5 text-its-biru" />
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-redup">
              Institut Teknologi Sepuluh Nopember
            </span>
            <span className="size-1 rounded-full bg-its-kuning" aria-hidden="true" />
            <span className="text-xs font-medium text-redup/85">Kerja Praktik</span>
          </div>

          {/* HP: cukup avatar inisial sebagai tanda siapa yang login; detailnya di dalam menu. */}
          <span
            className="ml-auto grid size-9 place-items-center rounded-full bg-its-biru text-sm font-bold text-white ring-2 ring-its-biru-muda/40 md:hidden"
            title={user.nama}
            aria-hidden="true"
          >
            {inisial(user.nama)}
          </span>

          {/* Di HP hanya nama singkat di menu; di laptop nama + peran + Keluar tampil di sini. */}
          <div className="ml-auto hidden md:block">
            <Pengguna user={user} onKeluar={keluar} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-10 md:px-8 md:pt-8 md:pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
