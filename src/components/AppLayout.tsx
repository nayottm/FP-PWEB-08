import { useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { PATHS } from '../paths'
import { Ikon } from './shell/Ikon'
import { inisial, MENU_PER_ROLE, menuAktif } from './shell/menu'
import { Pengguna } from './shell/Pengguna'
import { Sidebar } from './shell/Sidebar'

// Kerangka aplikasi (app shell): menu samping per peran + topbar + isi halaman (<Outlet />).
// Milik C. Menu per peran ada di shell/menu.ts; D menambah menu logbook di sana, bukan di sini.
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
    <div className="flex min-h-dvh">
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
        <div className="fixed inset-0 z-20 bg-tinta/60 md:hidden" onClick={tutupMenu} aria-hidden="true" />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-garis px-4 py-3 md:px-8 md:py-4">
          <button
            ref={hamburgerRef}
            type="button"
            onClick={() => setMenuBuka(true)}
            aria-expanded={menuBuka}
            aria-controls="menu-utama"
            className="grid size-11 shrink-0 place-items-center rounded-kontrol border-2 border-batas md:hidden"
          >
            <Ikon nama="menu" className="size-[22px]" />
            <span className="sr-only">Buka menu</span>
          </button>
          <span className="text-xl font-extrabold tracking-wide text-stempel md:hidden">SIKAP</span>
          {/* HP: cukup avatar inisial sebagai tanda siapa yang login; detailnya di dalam menu. */}
          <span className="ml-auto grid size-9 place-items-center rounded-full bg-stempel text-sm font-bold text-stempel-teks md:hidden" title={user.nama} aria-hidden="true">
            {inisial(user.nama)}
          </span>
          {/* Di HP hanya nama singkat di menu; di laptop nama + peran + Keluar tampil di sini. */}
          <div className="ml-auto hidden md:block">
            <Pengguna user={user} onKeluar={keluar} />
          </div>
        </header>

        <main className="flex-1 px-4 pt-5 pb-8 md:px-8 md:pt-7 md:pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
