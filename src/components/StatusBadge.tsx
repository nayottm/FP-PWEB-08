import { LABEL_STATUS, WARNA_STATUS, type SemuaStatus } from './warnaStatus'

// Cap status, meniru stempel di berkas. Warna dan label diambil dari satu peta (warnaStatus.ts).
// `besar` dipakai di kartu status halaman detail.
export function StatusBadge({ status, besar = false }: { status: SemuaStatus; besar?: boolean }) {
  const ukuran = besar ? 'px-3.5 py-1 text-base' : 'px-2 py-0.5 text-sm'
  return (
    <span className={`inline-flex items-center rounded-kecil border font-bold whitespace-nowrap ${ukuran} ${WARNA_STATUS[status]}`}>
      {LABEL_STATUS[status]}
    </span>
  )
}
