import { LABEL_STATUS, WARNA_STATUS, type SemuaStatus } from './warnaStatus'

// Lencana status terpadu dengan palet resmi ITS 2026.
// `besar` dipakai di kartu status halaman detail.
export function StatusBadge({ status, besar = false }: { status: SemuaStatus; besar?: boolean }) {
  const ukuran = besar ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'
  return (
    <span className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap ${ukuran} ${WARNA_STATUS[status]}`}>
      {LABEL_STATUS[status]}
    </span>
  )
}
