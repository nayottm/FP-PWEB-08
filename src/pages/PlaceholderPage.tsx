import type { ReactNode } from 'react'

// Halaman sementara: hanya judul teks polos.
// Dipakai untuk halaman yang belum dikerjakan (termasuk milik D: login, dashboard, mitra),
// supaya semua route di routes.tsx sudah bisa dibuka dan diuji dari awal.
// children: isi tambahan opsional, mis. pemilih akun contoh di halaman login sementara.
export function PlaceholderPage({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <main>
      <h1>{judul}</h1>
      <p>Halaman ini belum dibuat.</p>
      {children}
    </main>
  )
}
