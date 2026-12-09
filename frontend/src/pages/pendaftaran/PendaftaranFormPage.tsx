// /pendaftaran/baru dan /pendaftaran/:id/ubah memakai satu halaman yang sama.
// mode menentukan judul dan (nanti) apakah data lama dimuat dulu. Isi formulir menyusul di Tugas 9.
export function PendaftaranFormPage({ mode }: { mode: 'baru' | 'ubah' }) {
  return (
    <main>
      <h1>{mode === 'baru' ? 'Daftar KP' : 'Ubah Pilihan Mitra'}</h1>
    </main>
  )
}
