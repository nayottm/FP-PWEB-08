import type { AuthUser, PendaftaranDetail, PilihanMitra } from '../../types/api'

// Aturan tombol aksi di halaman detail pendaftaran (RANCANGAN §6.1).
// PENTING: tombol hanya DISEMBUNYIKAN atau DINONAKTIFKAN di sini supaya pengguna tidak bingung.
// Yang benar-benar menolak tetap backend (409 aturan bisnis, 403 peran salah),
// jadi aturan ini cermin dari `assertTransition` di backend, bukan pengganti.

export type AksiKey =
  | 'ubah' | 'batalkan'               // mahasiswa pemilik, status DIAJUKAN
  | 'verifikasi' | 'tolak'            // koordinator, status DIAJUKAN
  | 'terima' | 'tolakMitra'           // koordinator, status DIVERIFIKASI (per pilihan MENUNGGU)
  | 'mulai' | 'batalkanPenempatan'    // koordinator, status DITERIMA

// Daftar aksi yang boleh tampil untuk pendaftaran `p` dan pengguna `user`.
// BERJALAN/SELESAI → [] karena isinya bagian logbook (milik D). DITOLAK/DIBATALKAN → [] (final).
export function getAksi(p: PendaftaranDetail, user: AuthUser): AksiKey[] {
  const koordinator = user.role === 'KOORDINATOR'

  if (p.status === 'DIAJUKAN') {
    if (user.role === 'MAHASISWA' && p.mahasiswa.id === user.id) return ['ubah', 'batalkan']
    if (koordinator) return ['verifikasi', 'tolak']
    return []
  }

  if (p.status === 'DIVERIFIKASI' && koordinator) {
    // Terima/tolak dipasang per baris pilihan; tanpa pilihan MENUNGGU tidak ada yang bisa dipilih.
    const adaYangMenunggu = p.pilihan.some((pil) => pil.status === 'MENUNGGU')
    return adaYangMenunggu ? ['terima', 'tolakMitra'] : []
  }

  if (p.status === 'DITERIMA' && koordinator) return ['mulai', 'batalkanPenempatan']

  return []
}

// Alasan tombol "Terima di {mitra}" dinonaktifkan, atau null bila boleh ditekan (UI.md §5.1).
// Teks ini tampil di bawah tombol dan dibaca pembaca layar lewat aria-describedby.
export function alasanTerimaNonaktif(pilihan: PilihanMitra): string | null {
  if (pilihan.mitra.sisaKuota <= 0) {
    return `Kuota penuh. Tolak pilihan ini, atau tambah kuota ${pilihan.mitra.nama} di halaman Mitra.`
  }
  return null
}
