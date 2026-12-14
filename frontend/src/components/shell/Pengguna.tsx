import type { AuthUser } from '../../types/api'
import { Ikon } from './Ikon'
import { inisial, LABEL_ROLE } from './menu'

// Avatar inisial + nama + peran + tombol Keluar.
// Dipakai dua kali: di topbar (laptop) dan di bawah menu HP. `diSidebar` menyesuaikan kontras di atas Biru ITS.
export function Pengguna({ user, onKeluar, diSidebar = false }: {
  user: AuthUser
  onKeluar: () => void
  diSidebar?: boolean
}) {
  const avatar = diSidebar
    ? 'bg-white text-its-biru-tua ring-2 ring-its-kuning/80'
    : 'bg-its-biru text-white ring-2 ring-its-biru-muda/40'
  const nama = diSidebar ? 'text-white' : 'text-tinta'
  const peran = diSidebar ? 'text-stempel-muda' : 'text-redup'
  const tombol = diSidebar
    ? 'border-white/40 text-white hover:border-white hover:bg-white/10'
    : 'border-garis bg-permukaan text-redup hover:border-its-biru hover:bg-its-biru-pucat hover:text-its-biru-tua'

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${avatar}`}
        aria-hidden="true"
      >
        {inisial(user.nama)}
      </span>
      <span className="min-w-0 leading-tight">
        <span className={`block truncate text-[14px] font-bold ${nama}`}>{user.nama}</span>
        <span className={`block text-[12px] font-medium ${peran}`}>{LABEL_ROLE[user.role]}</span>
      </span>
      <button
        type="button"
        onClick={onKeluar}
        className={`ml-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-kontrol border px-3 text-sm font-semibold transition-colors md:min-h-9 ${tombol}`}
      >
        <Ikon nama="keluar" className="size-[17px]" />
        Keluar
      </button>
    </div>
  )
}
