import { Link } from 'react-router'
import { ItsKeyGraphicMotif } from '../components/brand/ItsBrand'
import { TOMBOL } from '../components/tombol'
import { PATHS } from '../paths'

// Tampil untuk alamat yang tidak ada di routes.tsx (route "*").
export function NotFoundPage() {
  return (
    <main className="mx-auto my-10 max-w-lg rounded-panel border border-garis bg-permukaan p-8 text-center shadow-[0_2px_8px_rgba(18,123,190,0.08)]">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-its-biru-pucat text-its-biru">
        <ItsKeyGraphicMotif varian="outline" className="size-8" />
      </div>
      <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.08em] text-its-biru">404</p>
      <h1 className="mt-1 text-2xl font-extrabold text-its-biru-tua">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-redup">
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
