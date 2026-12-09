// Halaman sementara: hanya judul teks polos.
// Dipakai untuk halaman yang belum dikerjakan (termasuk milik D: login, dashboard, mitra),
// supaya semua route di routes.tsx sudah bisa dibuka dan diuji dari awal.
export function PlaceholderPage({ judul }: { judul: string }) {
  return (
    <main>
      <h1>{judul}</h1>
      <p>Halaman ini belum dibuat.</p>
    </main>
  )
}
