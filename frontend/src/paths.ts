// Semua path di satu tempat: tidak ada string "/pendaftaran" berserakan di komponen.
// Kalau path berubah, cukup ubah di sini.
export const PATHS = {
  login: '/login',
  dashboard: '/dashboard',
  pendaftaranList: '/pendaftaran',
  pendaftaranBaru: '/pendaftaran/baru',
  pendaftaranDetail: '/pendaftaran/:id',
  pendaftaranUbah: '/pendaftaran/:id/ubah',
  mitraList: '/mitra',
  mitraEdit: '/mitra/:id/edit',
} as const

/** Path detail satu pendaftaran, mis. detailPath(7) → "/pendaftaran/7". */
export function detailPath(id: number): string {
  return `/pendaftaran/${id}`
}

/** Path formulir ubah pilihan, mis. ubahPath(7) → "/pendaftaran/7/ubah". */
export function ubahPath(id: number): string {
  return `/pendaftaran/${id}/ubah`
}
