import { PATHS } from '../../paths'
import type { Role } from '../../types/api'
import type { NamaIkon } from './Ikon'

// Isi menu samping per peran. Satu tabel ini menjawab "peran X melihat menu apa?".
// Semua alamat diambil dari PATHS, jadi tidak ada string path yang ditulis ulang di sini.
export interface MenuItem {
  label: string
  to: string
  ikon: NamaIkon
}

export const MENU_PER_ROLE: Record<Role, MenuItem[]> = {
  MAHASISWA: [
    { label: 'Pendaftaran saya', to: PATHS.pendaftaranList, ikon: 'berkas' },
    { label: 'Daftar KP', to: PATHS.pendaftaranBaru, ikon: 'tambah' },
    // D: menu logbook mahasiswa ditambah di sini, mis. { label: 'Logbook', to: PATHS.logbook, ikon: 'berkas' }
  ],
  KOORDINATOR: [
    { label: 'Dashboard', to: PATHS.dashboard, ikon: 'grafik' },
    { label: 'Pendaftaran', to: PATHS.pendaftaranList, ikon: 'berkas' },
    { label: 'Mitra', to: PATHS.mitraList, ikon: 'gedung' },
    { label: 'Pengguna', to: PATHS.penggunaList, ikon: 'orang' },
  ],
  DOSEN: [
    { label: 'Mahasiswa bimbingan', to: PATHS.pendaftaranList, ikon: 'orang' },
    // D: menu logbook dosen (menyetujui logbook) ditambah di sini.
  ],
}

// Label peran untuk ditampilkan (huruf kalimat, bukan nilai enum).
export const LABEL_ROLE: Record<Role, string> = {
  MAHASISWA: 'Mahasiswa',
  KOORDINATOR: 'Koordinator KP',
  DOSEN: 'Dosen pembimbing',
}

/**
 * Menu yang sedang aktif = item dengan alamat terpanjang yang cocok dengan awal URL.
 * Contoh mahasiswa: "/pendaftaran/baru" → "Daftar KP" (bukan "Pendaftaran saya"),
 * sedangkan "/pendaftaran/7" → "Pendaftaran saya".
 */
export function menuAktif(items: MenuItem[], pathname: string): string | null {
  const cocok = items.filter((m) => pathname === m.to || pathname.startsWith(m.to + '/'))
  if (cocok.length === 0) return null
  return cocok.reduce((a, b) => (b.to.length > a.to.length ? b : a)).to
}

/** Inisial untuk avatar, mis. "Budi Santoso" → "BS", "Siti" → "S". */
export function inisial(nama: string): string {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((kata) => kata[0].toUpperCase())
    .join('')
}
