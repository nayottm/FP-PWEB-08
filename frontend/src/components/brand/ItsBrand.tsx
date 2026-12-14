import { useId } from 'react'

type VarianMonokrom = 'putih' | 'biru'

/**
 * Perisai "Techno-Shield" ITS (Roda Gigi + Tugu Pahlawan + Bunga Wijayakusuma dalam Perisai).
 * Mengikuti aturan monokrom Panduan Identitas Visual ITS 2026 (halaman 10–12):
 * putih di atas substrat biru, atau biru tua lambang (#127BBE) di atas substrat putih.
 */
export function ItsTechnoShield({
  varian = 'putih',
  className = 'h-10 w-auto',
}: {
  varian?: VarianMonokrom
  className?: string
}) {
  const perisai = varian === 'putih' ? '#FFFFFF' : '#127BBE'
  const garis = varian === 'putih' ? '#127BBE' : '#FFFFFF'

  return (
    <svg
      viewBox="0 0 68 94"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Bentuk perisai proporsi resmi (~0.67:1 dengan lengkung bawah halus) */}
      <path d="M2 2h64v75.5C55.5 85.2 44.8 90 34 90S12.5 85.2 2 77.5V2Z" fill={perisai} />

      {/* Roda Gigi 8 gerigi simetris (pusat 34, 49.1) */}
      <g stroke={garis} strokeWidth="2.1" strokeLinejoin="round">
        <path
          d="M29.5 23.5h9l1.2 4.6a19.5 19.5 0 0 1 5.1 2.1l4.1-2.4 6.4 6.4-2.4 4.1a19.5 19.5 0 0 1 2.1 5.1l4.6 1.2v9l-4.6 1.2a19.5 19.5 0 0 1-2.1 5.1l2.4 4.1-6.4 6.4-4.1-2.4a19.5 19.5 0 0 1-5.1 2.1l-1.2 4.6h-9l-1.2-4.6a19.5 19.5 0 0 1-5.1-2.1l-4.1 2.4-6.4-6.4 2.4-4.1a19.5 19.5 0 0 1-2.1-5.1l-4.6-1.2v-9l4.6-1.2a19.5 19.5 0 0 1 2.1-5.1l-2.4-4.1 6.4-6.4 4.1 2.4a19.5 19.5 0 0 1 5.1-2.1l1.2-4.6Z"
        />
        <circle cx="34" cy="49" r="15.2" />
      </g>

      {/* Tugu Pahlawan Surabaya */}
      <g stroke={garis} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M34 29.5 31.2 35v22h5.6V35L34 29.5Z" fill={perisai} />
        <line x1="34" y1="34.5" x2="34" y2="55" />
      </g>

      {/* Bunga Wijayakusuma (5 kelopak simetris) + alas tugu */}
      <g stroke={garis} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill={perisai}>
        <path d="M24.2 58.2c-4.3-3.1-5.7-9.2-3.7-14.2 3.1 1.6 5.6 5.2 6.8 9.2" />
        <path d="M43.8 58.2c4.3-3.1 5.7-9.2 3.7-14.2-3.1 1.6-5.6 5.2-6.8 9.2" />
        <path d="M27.4 59.4c-3.1-4.8-2.9-11.2.9-15.6 2.8 3.2 4.2 7.6 3.5 13.8" />
        <path d="M40.6 59.4c3.1-4.8 2.9-11.2-.9-15.6-2.8 3.2-4.2 7.6-3.5 13.8" />
        <path d="M34 42.5c3.4 4.4 3.7 11.4 0 16.5-3.7-5.1-3.4-12.1 0-16.5Z" />
        <path d="M23.5 62.2h21l-2.4-3.4H25.9l-2.4 3.4Z" />
      </g>
    </svg>
  )
}

/**
 * Logo Tipografi "iTS" (Panduan Identitas Visual ITS 2026 halaman 1 & 21).
 * Menggunakan currentColor agar patuh aturan 1 warna di setiap substrat.
 */
export function ItsWordmark({ className = 'h-6 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 116 62"
      fill="none"
      aria-label="ITS"
      role="img"
      className={`shrink-0 ${className}`}
    >
      {/* Titik "i" terpotong diagonal khas ITS */}
      <polygon points="4,4 18,4 4,18" fill="currentColor" />
      {/* Batang "i" dengan flare halus di dasar */}
      <path d="M5.5 20h11v31.5c0 2.2.8 3.4 2 4.2H3.5c1.2-.8 2-2 2-4.2V20Z" fill="currentColor" />
      {/* Crossbar T menyambung ke atap S + batang T + lekuk S */}
      <path
        d="M19 4h93l-7 10H77.5c-3.6 0-5.8 1.5-5.8 4.2 0 2.7 2.3 4.1 7.2 5.3l6 1.5c10.2 2.5 15.6 7.2 15.6 14.9 0 10.1-8.3 16.1-21.2 16.1-7.5 0-14.3-1.8-18.6-4.1l3.3-9.7c4.2 2.2 9.6 3.7 14.9 3.7 6.3 0 9.9-2 9.9-5.3 0-3-2.3-4.8-7.8-6.2l-6.1-1.5C64.8 30.2 59.5 25.8 59.5 18.3c0-1.6.3-3 .8-4.3H49.5v37.5c0 2.2.8 3.4 2 4.2H35c1.2-.8 2-2 2-4.2V14H19V4Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * Lock-up identitas resmi SIKAP · ITS (mengacu pada Signature Logo Horizontal Lock-Up,
 * halaman 13–15 Panduan Identitas Visual ITS 2026). Hanya identitas institusi ITS umum + SIKAP.
 */
export function ItsBrandLockup({
  varian = 'putih',
  subjudul = 'Sistem Informasi Kerja Praktik',
  ringkas = false,
}: {
  varian?: VarianMonokrom
  subjudul?: string
  ringkas?: boolean
}) {
  const teksUtama = varian === 'putih' ? 'text-white' : 'text-its-biru-tua'
  const teksLogo = varian === 'putih' ? 'text-white' : 'text-its-biru'
  const teksSub = varian === 'putih' ? 'text-stempel-muda' : 'text-redup'
  const garisPemisah = varian === 'putih' ? 'bg-white/35' : 'bg-its-biru/30'

  return (
    <div className="flex items-center gap-3">
      <div className={`flex items-center gap-2 ${teksLogo}`}>
        <ItsTechnoShield varian={varian} className={ringkas ? 'h-9 w-auto' : 'h-11 w-auto'} />
        <div className="flex flex-col leading-none">
          <ItsWordmark className={ringkas ? 'h-4 w-auto' : 'h-5 w-auto'} />
          <span
            className="mt-1 text-[8.5px] leading-[1.12] tracking-[0.02em] opacity-95"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Institut Teknologi
            <br />
            Sepuluh Nopember
          </span>
        </div>
      </div>

      <span className={`w-px self-stretch ${garisPemisah}`} aria-hidden="true" />

      <div className="min-w-0 leading-tight">
        <span className={`block font-extrabold tracking-tight ${ringkas ? 'text-lg' : 'text-[21px]'} ${teksUtama}`}>
          SIKAP
        </span>
        {!ringkas && (
          <span className={`mt-0.5 block text-[11.5px] font-medium ${teksSub}`}>
            {subjudul}
          </span>
        )}
      </div>
    </div>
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
 * Satu unit motif Key Graphic ITS (Gerigi + Connecting + Batik — halaman 28 & 42).
 * Representasi Sains (Gerigi), Teknologi (Connecting), dan Seni (Batik).
 */
export function ItsKeyGraphicMotif({
  varian = 'outline',
  className = 'size-8 text-its-biru',
}: {
  varian?: 'outline' | 'filled'
  className?: string
}) {
  if (varian === 'filled') {
    return (
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={className}>
        <g fill="currentColor">
          <rect x="43" y="43" width="14" height="14" rx="2" />
          {KELOPAK_KEY_GRAPHIC.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="43" y="43" width="14" height="14" rx="2" />
        {KELOPAK_KEY_GRAPHIC.map((d) => (
          <path key={d} d={d} />
        ))}
        {URAT_BATIK.map((d) => (
          <path key={d} d={d} opacity="0.7" />
        ))}
      </g>
    </svg>
  )
}

/**
 * Pola berulang Key Graphic ITS (halaman 28 Panduan Identitas Visual ITS 2026).
 * Dipakai sebagai latar arsitektural halus pada hero login, sidebar, dan kartu ringkasan.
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
