import { TOMBOL } from './tombol'

interface PaginationProps {
  page: number
  totalPages: number
  total: number
  onPageChange: (page: number) => void
}

// Navigasi halaman tabel. Tidak tampil bila hanya ada satu halaman (atau kosong).
export function Pagination({ page, totalPages, total, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Halaman tabel" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-redup tabular-nums" aria-live="polite">
        Halaman {page} dari {totalPages} ({total} data)
      </p>
      <div className="flex gap-2">
        {/* Nonaktif di ujung, supaya tidak bisa meminta halaman 0 atau melewati halaman terakhir. */}
        <button type="button" className={TOMBOL.garis} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Sebelumnya
        </button>
        <button type="button" className={TOMBOL.garis} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Berikutnya
        </button>
      </div>
    </nav>
  )
}
