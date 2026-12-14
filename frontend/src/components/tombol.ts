// Gaya tombol terpusat selaras tema ITS 2026:
// - utama: Biru Tua Lambang ITS (#127BBE) dengan hover biru lebih dalam
// - bahaya: Fire Bricks ITS (#B31E23) bergaris untuk aksi destruktif/tolak
// - garis: tombol sekunder putih bersih berbingkai biru-abu
// Tombol nonaktif bergaris putus-putus dan selalu disertai alasan di dekatnya.
const DASAR =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-kontrol border-2 px-4 text-[14.5px] font-semibold whitespace-nowrap transition-colors md:min-h-10 ' +
  'disabled:cursor-not-allowed disabled:border-dashed disabled:border-batas disabled:bg-transparent disabled:text-redup disabled:shadow-none'

export const TOMBOL = {
  utama: `${DASAR} border-transparent bg-stempel text-white shadow-[0_1px_2px_rgba(18,123,190,0.25)] hover:bg-its-biru-hover active:bg-stempel-tua`,
  bahaya: `${DASAR} border-bahaya bg-permukaan text-bahaya hover:bg-st-gagal-latar`,
  bahayaIsi: `${DASAR} border-transparent bg-bahaya text-white shadow-xs hover:bg-[#93171B]`,
  garis: `${DASAR} border-batas bg-permukaan text-tinta hover:border-its-biru hover:bg-its-biru-pucat hover:text-its-biru-tua`,
} as const
