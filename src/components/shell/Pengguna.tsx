import type { AuthUser } from '../../types/api'
import { Ikon } from './Ikon'
import { inisial, LABEL_ROLE } from './menu'

// Avatar inisial + nama + peran + tombol Keluar.
// Dipakai dua kali: di topbar (laptop) dan di bawah menu HP. `diSidebar` hanya mengganti warna.
export function Pengguna({ user, onKeluar, diSidebar = false }: {
  user: AuthUser
  onKeluar: () => void
  diSidebar?: boolean
}) {
  const avatar = diSidebar ? 'bg-latar text-stempel-tua' : 'bg-stempel text-stempel-teks'
  const peran = diSidebar ? 'text-stempel-muda' : 'text-redup'
  const tombol = diSidebar
    ? 'border-stempel-muda text-stempel-teks hover:border-stempel-teks'
    : 'border-batas text-tinta hover:border-tinta'

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${avatar}`} aria-hidden="true">
        {inisial(user.nama)}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-bold">{user.nama}</span>
        <span className={`block text-[13px] ${peran}`}>{LABEL_ROLE[user.role]}</span>
      </span>
      <button
        type="button"
        onClick={onKeluar}
        className={`ml-auto inline-flex min-h-11 items-center gap-2 rounded-kontrol border-2 px-3 text-sm font-bold md:min-h-9 ${tombol}`}
      >
        <Ikon nama="keluar" className="size-[18px]" />
        Keluar
      </button>
    </div>
  )
}
