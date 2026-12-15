// Format tanggal untuk tampilan, selalu dalam zona waktu Jakarta (WIB) supaya sama di semua laptop.
// Backend mengirim ISO UTC, mis. "2026-10-01T03:00:00.000Z".

const ZONA = 'Asia/Jakarta'

/** "2026-10-01T03:00:00.000Z" → "1 Okt 2026". Kosong/rusak → "–". */
export function formatTanggal(iso: string | null | undefined): string {
  const d = baca(iso)
  if (!d) return '–'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONA })
}

/** "2026-10-01T03:00:00.000Z" → "1 Okt 2026, 10.00". Untuk timeline log aktivitas. */
export function formatWaktu(iso: string | null | undefined): string {
  const d = baca(iso)
  if (!d) return '–'
  const tgl = formatTanggal(iso)
  const jam = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: ZONA })
  return `${tgl}, ${jam}`
}

/** Tanggal hari ini di WIB dalam bentuk "YYYY-MM-DD" (nilai awal input tanggal "Mulai"). */
export function hariIniWib(sekarang: Date = new Date()): string {
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  return sekarang.toLocaleDateString('en-CA', { timeZone: ZONA })
}

function baca(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}
