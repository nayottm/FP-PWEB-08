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

// Tabel umum bergaya kartu putih bersih ITS 2026 dengan header biru pucat & garis halus.
export function DataTable<T>({ columns, rows, getRowKey, isLoading, emptyText, sort, onSortChange, onRowClick }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-panel border border-garis bg-permukaan shadow-[0_1px_4px_rgba(18,123,190,0.06)]">
      <table className="w-full text-left text-[15px]">
        <thead className="bg-its-biru-pucat/80">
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
                    <span className="block h-4 rounded-kecil bg-garis/80 motion-safe:animate-pulse" />
                  </td>
                ))}
              </tr>
            ))}

          {!isLoading && rows.length === 0 && (
            <tr className="border-t border-garis">
              <td colSpan={columns.length} className="px-4 py-10 text-center text-redup">
                {emptyText}
              </td>
            </tr>
          )}

          {!isLoading &&
            rows.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-t border-garis transition-colors ${onRowClick ? 'cursor-pointer hover:bg-its-biru-pucat/45' : 'hover:bg-latar/60'}`}
              >
                {columns.map((col) => (
                  <td key={col.header} className="px-4 py-3.5 align-middle">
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
  const kelas = 'px-4 py-3 text-xs font-bold uppercase tracking-[0.06em] whitespace-nowrap text-its-biru-tua/85'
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
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-kecil transition-colors hover:text-its-biru ${aktif ? 'text-its-biru' : ''}`}
      >
        {col.header}
        <span aria-hidden="true" className="text-[11px]">{panah}</span>
      </button>
    </th>
  )
}
