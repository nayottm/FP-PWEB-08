// Gaya tombol di satu tempat (UI.md §5), dipakai ulang oleh semua komponen dan halaman.
// Aturan: aksi utama BERISI warna stempel; Tolak/Batalkan BERGARIS merah; sekunder bergaris netral.
// Tombol nonaktif bergaris putus-putus dan selalu disertai alasan di dekatnya.
const DASAR =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-kontrol border-2 px-4 text-[15px] font-bold whitespace-nowrap md:min-h-10 ' +
  'disabled:cursor-not-allowed disabled:border-dashed disabled:border-batas disabled:bg-transparent disabled:text-redup'

export const TOMBOL = {
  utama: `${DASAR} border-transparent bg-stempel text-white hover:bg-stempel-tua`,
  bahaya: `${DASAR} border-bahaya bg-transparent text-bahaya hover:bg-st-gagal-latar`,
  bahayaIsi: `${DASAR} border-transparent bg-bahaya text-white hover:bg-st-gagal`,
  garis: `${DASAR} border-batas bg-transparent text-tinta hover:border-tinta`,
} as const
