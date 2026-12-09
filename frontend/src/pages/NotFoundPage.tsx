import { Link } from 'react-router'
import { PATHS } from '../paths'

// Tampil untuk alamat yang tidak ada di routes.tsx (route "*").
export function NotFoundPage() {
  return (
    <main>
      <h1>Halaman tidak ditemukan</h1>
      <p>
        <Link to={PATHS.pendaftaranList}>Kembali ke daftar pendaftaran</Link>
      </p>
    </main>
  )
}
