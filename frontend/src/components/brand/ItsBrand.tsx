import { useId } from 'react'
import logoIts from '../../assets/logo-its.png'

/**
 * Logo resmi ITS dari file asli (assets/logo-its.png).
 * putih=true: versi monokrom putih untuk latar biru. Garis gerigi dan teratai di dalam perisai
 * pada file asli bolong (transparan), jadi filter CSS brightness-0 + invert membuat semua bagian
 * berwarna menjadi putih sementara bagian bolongnya tetap memperlihatkan latar biru.
 */
export function ItsLogo({ className = 'h-12 w-auto', putih = false }: { className?: string; putih?: boolean }) {
  return (
    <img
      src={logoIts}
      alt="Institut Teknologi Sepuluh Nopember"
      className={`shrink-0 ${putih ? 'brightness-0 invert' : ''} ${className}`}
    />
  )
}

// 4 kelopak simetris sempurna mengelilingi kotak pusat (43..57, 43..57) pada kanvas 100x100.
const KELOPAK_KEY_GRAPHIC = [
  'M43 43C28 43 17 34 12 22L18 20L16 16L20 18L22 12C34 17 43 28 43 43Z',
  'M57 43C57 28 66 17 78 12L80 18L84 16L82 20L88 22C83 34 72 43 57 43Z',
  'M57 57C72 57 83 66 88 78L82 80L84 84L80 82L78 88C66 83 57 72 57 57Z',
  'M43 57C43 72 34 83 22 88L20 82L16 84L18 80L12 78C17 66 28 57 43 57Z',
] as const

const URAT_BATIK = [
  'M37 37C30 34 26 30 23 23',
  'M63 37C70 34 74 30 77 23',
  'M63 63C70 66 74 70 77 77',
  'M37 63C30 66 26 70 23 77',
] as const

/**
 * Pola berulang Key Graphic ITS (halaman 28 Panduan Identitas Visual ITS 2026).
 * Dipakai sebagai motif halus yang memudar di bagian bawah sidebar.
 */
export function ItsKeyGraphicPattern({
  varian = 'outline',
  ukuran = 68,
  className = 'pointer-events-none absolute inset-0 h-full w-full text-white opacity-[0.11]',
}: {
  varian?: 'outline' | 'filled'
  ukuran?: number
  className?: string
}) {
  const idPola = useId()

  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={idPola} width={ukuran} height={ukuran} patternUnits="userSpaceOnUse" viewBox="0 0 100 100">
          {varian === 'filled' ? (
            <g fill="currentColor">
              <rect x="43" y="43" width="14" height="14" rx="1.5" />
              {KELOPAK_KEY_GRAPHIC.map((d) => (
                <path key={d} d={d} opacity="0.88" />
              ))}
              <circle cx="0" cy="50" r="3.5" />
              <circle cx="100" cy="50" r="3.5" />
              <circle cx="50" cy="0" r="3.5" />
              <circle cx="50" cy="100" r="3.5" />
            </g>
          ) : (
            <g stroke="currentColor" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="43" y="43" width="14" height="14" rx="1.5" />
              {KELOPAK_KEY_GRAPHIC.map((d) => (
                <path key={d} d={d} />
              ))}
              {URAT_BATIK.map((d) => (
                <path key={d} d={d} opacity="0.65" />
              ))}
              {/* Penghubung antar ubin (konsep Connecting) */}
              <path d="M50 0V13M50 87V100M0 50H13M87 50H100" />
              <circle cx="50" cy="0" r="3" />
              <circle cx="50" cy="100" r="3" />
              <circle cx="0" cy="50" r="3" />
              <circle cx="100" cy="50" r="3" />
            </g>
          )}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${idPola})`} />
    </svg>
  )
}
