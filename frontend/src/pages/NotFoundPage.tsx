import { Link } from 'react-router'
import { TOMBOL } from '../components/tombol'
import { PATHS } from '../paths'

// Tampil untuk alamat yang tidak ada di routes.tsx (route "*").
export function NotFoundPage() {
  return (
    <main className="mx-auto my-16 max-w-lg border-l-4 border-its-biru pl-5">
      <h1 className="text-2xl font-extrabold text-its-biru-tua">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-redup">
        Alamat yang kamu buka tidak tersedia di portal SIKAP ITS.
      </p>
      <p className="mt-6">
        <Link to={PATHS.pendaftaranList} className={TOMBOL.utama}>
          Kembali ke daftar pendaftaran
        </Link>
      </p>
    </main>
  )
}
