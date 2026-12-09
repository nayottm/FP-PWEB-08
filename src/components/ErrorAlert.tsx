import type { ApiError } from '../lib/api-error'
import { TOMBOL } from './tombol'

// Petunjuk langkah berikutnya per kode error (UI.md §6). Hanya teks tampilan, bukan aturan.
function petunjuk(status: number): string | null {
  if (status === 0) return 'Periksa koneksi atau pastikan server menyala.'
  if (status === 400) return 'Periksa isian yang bertanda merah.'
  if (status === 403) return 'Akun ini tidak punya izin untuk aksi tersebut.'
  if (status === 404) return 'Data mungkin sudah dihapus. Kembali ke daftar.'
  if (status === 409) return 'Data di halaman ini sudah dimuat ulang.'
  if (status >= 500) return 'Coba lagi sebentar lagi.'
  return null
}

// Kotak pesan error dari API. null = tidak tampil.
// Pesan per field (error.errors) sengaja TIDAK ditampilkan di sini; formulir menaruhnya di samping field.
export function ErrorAlert({ error, onRetry }: { error: ApiError | null; onRetry?: () => void }) {
  if (!error) return null
  const saran = petunjuk(error.status)

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-kontrol border-2 border-bahaya bg-st-gagal-latar px-4 py-3 text-st-gagal"
    >
      <div>
        <p className="font-bold">{error.message}</p>
        {saran && <p className="text-sm text-tinta">{saran}</p>}
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className={TOMBOL.garis}>
          Coba lagi
        </button>
      )}
    </div>
  )
}
