import { conflict, forbidden } from './httpError.js'

// R1 — Batasi perpindahan status (brief §4 dan §6). Bagian B.
//
// SATU-SATUNYA tempat yang menentukan "dari status X boleh ke status Y oleh peran Z".
// Semua aksi di services/pendaftaran.service.js, aksi.service.js, dan logbook.service.js memanggil
// assertTransition sebelum mengubah data. Kalau tabel alur berubah, cukup ubah daftar di bawah.
//
// Transisi "ke status yang sama" (mis. BERJALAN → BERJALAN) dipakai untuk aksi yang tidak mengubah
// status tapi tetap hanya boleh di status itu: ubah pilihan, tolak satu mitra, isi/periksa logbook.

export const STATUS_FINAL = ['SELESAI', 'DITOLAK', 'DIBATALKAN']

/** [dari, ke, peran yang boleh] — salinan tabel brief §4. */
const TRANSISI = [
    ['DIAJUKAN', 'DIAJUKAN', ['MAHASISWA']], //           ubah pilihan
    ['DIAJUKAN', 'DIBATALKAN', ['MAHASISWA']], //         batalkan sebelum diverifikasi
    ['DIAJUKAN', 'DIVERIFIKASI', ['KOORDINATOR']], //     verifikasi berkas
    ['DIAJUKAN', 'DITOLAK', ['KOORDINATOR']], //          tolak berkas
    ['DIVERIFIKASI', 'DIVERIFIKASI', ['KOORDINATOR']], // tolak satu mitra (masih ada pilihan lain)
    ['DIVERIFIKASI', 'DITERIMA', ['KOORDINATOR']], //     terima di satu mitra (transaksi utama)
    ['DIVERIFIKASI', 'DITOLAK', ['KOORDINATOR']], //      semua mitra menolak
    ['DITERIMA', 'BERJALAN', ['KOORDINATOR']], //         tetapkan dosen + tanggal mulai
    ['DITERIMA', 'DIBATALKAN', ['KOORDINATOR']], //       batalkan penempatan (kuota kembali)
    ['BERJALAN', 'BERJALAN', ['MAHASISWA', 'DOSEN']], //  isi logbook / setujui-revisi logbook
    ['BERJALAN', 'SELESAI', ['DOSEN']], //                beri nilai akhir
]

/**
 * Lempar error bila perpindahan status tidak diizinkan.
 *   - Status asal sudah final            → 409
 *   - Pasangan dari → ke tidak ada       → 409 (aturan bisnis)
 *   - Pasangan ada, tapi peran tidak boleh → 403 (peran)
 */
export function assertTransition(dari, ke, role) {
    if (STATUS_FINAL.includes(dari)) {
        throw conflict(`Pendaftaran sudah berstatus ${dari} (final), tidak bisa diubah lagi`)
    }
    const aturan = TRANSISI.find(([d, k]) => d === dari && k === ke)
    if (!aturan) {
        throw conflict(
            dari === ke
                ? `Aksi ini tidak bisa dilakukan saat pendaftaran berstatus ${dari}`
                : `Pendaftaran berstatus ${dari} tidak bisa diubah menjadi ${ke}`,
        )
    }
    if (!aturan[2].includes(role)) throw forbidden(`Peran ${role} tidak boleh melakukan aksi ini`)
}
