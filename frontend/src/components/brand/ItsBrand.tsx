import logoIts from '../../assets/logo-its.png'

/**
 * Logo resmi ITS (file asli, bukan gambar ulang). Warna aslinya biru di atas putih,
 * jadi di atas latar biru logo ini ditaruh pada pelat putih (lihat Sidebar & LoginPage).
 */
export function ItsLogo({ className = 'h-12 w-auto' }: { className?: string }) {
  return <img src={logoIts} alt="Institut Teknologi Sepuluh Nopember" className={`shrink-0 ${className}`} />
}
