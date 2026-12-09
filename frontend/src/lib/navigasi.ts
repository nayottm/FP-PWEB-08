import { PATHS } from '../paths'

// Pindah ke halaman login dengan memuat ulang halaman (bukan lewat React Router).
// Dipakai api() saat token kedaluwarsa: cara paling sederhana, tidak perlu sistem event antar komponen.
// Dipisah ke file sendiri supaya tes bisa menggantinya (jsdom tidak bisa benar-benar pindah halaman).
export function pindahKeLogin(): void {
  // Sudah di /login → jangan muat ulang lagi, supaya tidak berputar terus.
  if (window.location.pathname === PATHS.login) return
  window.location.assign(PATHS.login)
}
