import type { ReactNode } from 'react'
import type { SortField, SortOrder } from '../types/api'

export interface Column<T> {
  header: string
  render: (row: T) => ReactNode
  sortKey?: SortField // diisi = header bisa diklik untuk mengurutkan
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T) => number
  isLoading: boolean
  emptyText: string
  sort?: { by: SortField; order: SortOrder }
  onSortChange?: (by: SortField) => void
  onRowClick?: (row: T) => void
}

const BARIS_SKELETON = [1, 2, 3, 4, 5]

// Tabel umum. Kondisi memuat (skeleton) dan kosong (emptyText) diurus di sini,
// jadi setiap halaman yang memakai tabel otomatis punya keduanya.
// Kondisi error tidak di sini: halaman menampilkan ErrorAlert sebagai pengganti tabel.
export function DataTable<T>({ columns, rows, getRowKey, isLoading, emptyText, sort, onSortChange, onRowClick }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-panel border border-garis bg-permukaan">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr>
            {columns.map((col) => (
              <KepalaKolom key={col.header} col={col} sort={sort} onSortChange={onSortChange} />
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading &&
            BARIS_SKELETON.map((n) => (
              <tr key={n} className="border-t border-garis" aria-hidden="true">
                {columns.map((col) => (
                  <td key={col.header} className="px-4 py-3.5">
                    <span className="block h-4 rounded-kecil bg-garis motion-safe:animate-pulse" />
                  </td>
                ))}
              </tr>
            ))}

          {!isLoading && rows.length === 0 && (
            <tr className="border-t border-garis">
              <td colSpan={columns.length} className="px-4 py-8 text-center text-redup">
                {emptyText}
              </td>
            </tr>
          )}

          {!isLoading &&
            rows.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-t border-garis ${onRowClick ? 'cursor-pointer hover:bg-latar/60' : ''}`}
              >
                {columns.map((col) => (
                  <td key={col.header} className="px-4 py-3 align-top">
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

// Header kolom. Kolom ber-sortKey berisi <button> (bisa dipakai dengan keyboard) dan aria-sort.
function KepalaKolom<T>({ col, sort, onSortChange }: {
  col: Column<T>
  sort?: { by: SortField; order: SortOrder }
  onSortChange?: (by: SortField) => void
}) {
  const kelas = 'px-4 py-3 text-sm font-bold whitespace-nowrap text-redup'
  if (!col.sortKey || !onSortChange) return <th scope="col" className={kelas}>{col.header}</th>

  const aktif = sort?.by === col.sortKey
  const urutan = aktif ? sort?.order : undefined // undefined = kolom ini tidak sedang dipakai mengurutkan
  const ariaSort = urutan === 'asc' ? 'ascending' : urutan === 'desc' ? 'descending' : 'none'
  const panah = urutan === 'asc' ? '▲' : urutan === 'desc' ? '▼' : '↕'
  const sortKey = col.sortKey

  return (
    <th scope="col" aria-sort={ariaSort} className={kelas}>
      <button
        type="button"
        onClick={() => onSortChange(sortKey)}
        className={`inline-flex items-center gap-1.5 rounded-kecil hover:text-tinta ${aktif ? 'text-tinta' : ''}`}
      >
        {col.header}
        <span aria-hidden="true" className="text-xs">{panah}</span>
      </button>
    </th>
  )
}
