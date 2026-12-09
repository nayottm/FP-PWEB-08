import { useEffect, useState } from 'react'
import { api, type Query } from './api'
import { ApiError } from './api-error'

// Hook untuk mengambil data (GET) di halaman, dengan tiga kondisi wajib: memuat, error, dan data.
// Contoh: const { data, isLoading, error, reload } = useFetch<PendaftaranDetail>(`/pendaftaran/${id}`)

export interface FetchState<T> {
  data: T | null
  error: ApiError | null
  isLoading: boolean
  reload: () => void // muat ulang, mis. tombol "Coba lagi" atau setelah aksi gagal
}

/** Hasil request terakhir yang selesai, ditandai dengan "kunci" request-nya. */
interface Hasil<T> {
  kunci: string
  data: T | null
  error: ApiError | null
}

/** path = null → tidak memuat (mis. id di URL belum valid). */
export function useFetch<T>(path: string | null, query?: Query): FetchState<T> {
  const [reloadKey, setReloadKey] = useState(0) // naik 1 setiap reload() → memicu useEffect lagi
  const [hasil, setHasil] = useState<Hasil<T>>({ kunci: '', data: null, error: null })

  // Objek query dibandingkan lewat teks JSON. Kenapa: setiap render membuat objek baru,
  // padahal isinya sama; tanpa ini fetch akan terulang terus.
  const queryKey = JSON.stringify(query ?? {})
  // Kunci = "request mana yang sedang diminta layar sekarang".
  const kunci = `${path}|${queryKey}|${reloadKey}`

  useEffect(() => {
    if (path === null) return

    // Setiap request punya "tombol batal" sendiri.
    const controller = new AbortController()

    api<T>(path, { query: JSON.parse(queryKey) as Query, signal: controller.signal })
      .then((data) => {
        // Sudah dibatalkan (query berganti) → abaikan, supaya respons lama tidak menimpa yang baru.
        if (!controller.signal.aborted) setHasil({ kunci, data, error: null })
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return // pembatalan sengaja, bukan error
        const error = e instanceof ApiError ? e : new ApiError(0, 'Terjadi kesalahan')
        setHasil({ kunci, data: null, error })
      })

    // Cleanup: dijalankan saat path/query berubah atau halaman ditutup → batalkan request lama.
    return () => controller.abort()
  }, [path, queryKey, kunci])

  // Masih memuat = hasil terakhir bukan milik request yang sedang diminta.
  // Selama memuat, data lama tetap ditampilkan (tabel tidak berkedip kosong); error lama disembunyikan.
  const isLoading = path !== null && hasil.kunci !== kunci
  return {
    data: hasil.data,
    error: isLoading ? null : hasil.error,
    isLoading,
    reload: () => setReloadKey((k) => k + 1),
  }
}
