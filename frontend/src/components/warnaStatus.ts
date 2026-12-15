import type { StatusLogbook, StatusPendaftaran, StatusPilihan } from '../types/api'

// Semua nilai status yang bisa tampil sebagai cap (pendaftaran, pilihan mitra, logbook).
// MENUNGGU, DITERIMA, DITOLAK muncul di lebih dari satu enum, tapi arti & warnanya sama, jadi cukup satu peta.
export type SemuaStatus = StatusPendaftaran | StatusPilihan | StatusLogbook

// Label tampil: huruf kalimat, bukan nilai enum kapital.
export const LABEL_STATUS: Record<SemuaStatus, string> = {
  DIAJUKAN: 'Diajukan',
  DIVERIFIKASI: 'Diverifikasi',
  DITERIMA: 'Diterima',
  BERJALAN: 'Berjalan',
  SELESAI: 'Selesai',
  DITOLAK: 'Ditolak',
  DIBATALKAN: 'Dibatalkan',
  MENUNGGU: 'Menunggu',
  GUGUR: 'Gugur',
  DISETUJUI: 'Disetujui',
  REVISI: 'Perlu revisi',
}

// Kalimat untuk nilai `aksi` di LogAktivitas (nama sama dengan backend aksi.service.js).
// Dipakai di riwayat halaman detail dan daftar aktivitas dashboard.
export const LABEL_AKSI: Record<string, string> = {
  DIBUAT: 'Mendaftar',
  UBAH: 'Mengubah pilihan mitra',
  BATALKAN: 'Membatalkan pendaftaran',
  VERIFIKASI: 'Memverifikasi berkas',
  TOLAK_BERKAS: 'Menolak berkas',
  TERIMA: 'Menerima di mitra',
  TOLAK_MITRA: 'Menolak pilihan mitra',
  TOLAK_SEMUA: 'Menolak pilihan terakhir (semua pilihan ditolak)',
  MULAI: 'Memulai KP',
  BATALKAN_PENEMPATAN: 'Membatalkan penempatan',
  SELESAI: 'Memberi nilai akhir',
}

// Kelas warna per status (UI.md §2.2). Aktif = berisi; final = garis putus-putus tanpa isi.
// Nama kelas ditulis UTUH (bukan `bg-st-${nada}`) karena Tailwind hanya membuat kelas yang tertulis lengkap.
export const WARNA_STATUS: Record<SemuaStatus, string> = {
  DIAJUKAN: 'border-st-menunggu bg-st-menunggu-latar text-st-menunggu',
  DIVERIFIKASI: 'border-st-proses bg-st-proses-latar text-st-proses',
  DITERIMA: 'border-st-berhasil bg-st-berhasil-latar text-st-berhasil',
  BERJALAN: 'border-st-berjalan bg-st-berjalan-latar text-st-berjalan',
  MENUNGGU: 'border-st-menunggu bg-st-menunggu-latar text-st-menunggu',
  DISETUJUI: 'border-st-berhasil bg-st-berhasil-latar text-st-berhasil',
  REVISI: 'border-st-gagal bg-st-gagal-latar text-st-gagal',
  // Final: berkas sudah tidak bergerak lagi.
  SELESAI: 'border-dashed border-st-berhasil bg-transparent text-st-berhasil',
  DITOLAK: 'border-dashed border-st-gagal bg-transparent text-st-gagal',
  DIBATALKAN: 'border-dashed border-st-netral bg-transparent text-st-netral',
  GUGUR: 'border-dashed border-st-netral bg-transparent text-st-netral',
}
