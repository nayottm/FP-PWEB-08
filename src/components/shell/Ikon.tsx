// Ikon garis sederhana (SVG langsung di kode), supaya tidak perlu library ikon.
// Warna ikut teks di sekitarnya (currentColor).
const GARIS = {
  berkas: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  tambah: 'M12 5v14M5 12h14',
  grafik: 'M4 20h16M7 16v-5M12 16V7M17 16v-8',
  gedung: 'M4 21V5l8-2v18M12 8l8 3v10M3 21h18M7 9h2M7 13h2M7 17h2M15 14h2M15 18h2',
  orang: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a3.5 3.5 0 0 1 0 7M19 15c2 .6 3 2.6 3 6',
  keluar: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  menu: 'M4 7h16M4 12h16M4 17h16',
  tutup: 'M6 6l12 12M18 6L6 18',
  gembok: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
} as const

export type NamaIkon = keyof typeof GARIS

export function Ikon({ nama, className = 'size-5' }: { nama: NamaIkon; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={GARIS[nama]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
