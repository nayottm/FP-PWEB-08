// Semua bentuk data dari backend, disalin dari KONTRAK-API.md §2 (satu sumber).
// Kalau B mengubah nama field, ubah di sini: TypeScript langsung menandai semua tempat yang rusak.

// ===== Enum (nama nilai ikut brief §4; nama enum Prisma ⚠ AMBIGU, menunggu schema A) =====
export type Role = 'MAHASISWA' | 'KOORDINATOR' | 'DOSEN' // ⚠ AMBIGU: ejaan nilai role

export type StatusPendaftaran =
  | 'DIAJUKAN' | 'DIVERIFIKASI' | 'DITERIMA' | 'BERJALAN'
  | 'SELESAI' | 'DITOLAK' | 'DIBATALKAN'

export type StatusPilihan = 'MENUNGGU' | 'DITERIMA' | 'DITOLAK' | 'GUGUR'

export type StatusLogbook = 'MENUNGGU' | 'DISETUJUI' | 'REVISI' // ⚠ AMBIGU: brief hanya menyebut DISETUJUI

export type Id = number // ⚠ AMBIGU

// ===== Error =====
export interface ApiErrorBody {
  message: string
  errors?: Record<string, string> // key = nama field, mis. "pilihan" atau "mitraId"
}

// ===== Pagination =====
export interface Paginated<T> {
  data: T[]
  total: number      // jumlah SEMUA baris yang cocok filter, bukan hanya halaman ini
  page: number       // mulai dari 1
  totalPages: number // 0 bila total = 0
}

// ===== User & auth =====
export interface AuthUser {
  id: Id
  nama: string
  email: string
  role: Role
  nrpNip: string     // NRP untuk mahasiswa, NIP untuk dosen/koordinator
}

export interface LoginRequest { email: string; password: string }
export interface LoginResponse { token: string; user: AuthUser } // ⚠ AMBIGU: brief hanya "mengembalikan JWT berisi role"

// ===== Ringkasan entitas yang ditanam (embedded) =====
export interface UserRingkas { id: Id; nama: string; nrpNip: string }
export interface MitraRingkas { id: Id; nama: string }

export interface MitraOption {
  id: Id; nama: string; bidang: string; kota: string; sisaKuota: number
}

// ===== Pendaftaran =====
export interface PilihanMitra {
  id: Id
  mitra: MitraOption      // termasuk sisaKuota supaya koordinator tahu sebelum menekan "Terima"
  prioritas: 1 | 2 | 3
  posisi: string | null   // ⚠ AMBIGU: arti kolom "posisi" di brief §5 belum jelas
  status: StatusPilihan
}

export interface LogAktivitas {
  id: Id
  aksi: string                          // mis. "TERIMA", "VERIFIKASI"
  statusDari: StatusPendaftaran | null  // null untuk aksi "DIBUAT"
  statusKe: StatusPendaftaran | null
  keterangan: string | null
  createdAt: string
  user: { id: Id; nama: string; role: Role }
}

export interface Logbook { // bentuk diatur D; dicantumkan karena ikut di detail
  id: Id; mingguKe: number; kegiatan: string; status: StatusLogbook
  catatanDosen: string | null; createdAt: string // createdAt = usulan ke A
}

export interface PendaftaranRingkas { // satu baris di tabel /pendaftaran
  id: Id
  status: StatusPendaftaran
  createdAt: string
  mahasiswa: UserRingkas
  mitraDiterima: MitraRingkas | null
  jumlahPilihan: number   // ⚠ AMBIGU: usulan
}

export interface PendaftaranDetail {
  id: Id
  status: StatusPendaftaran
  createdAt: string
  mahasiswa: UserRingkas
  mitraDiterima: MitraRingkas | null
  dosen: UserRingkas | null
  tglMulai: string | null
  nilaiAkhir: number | null
  pilihan: PilihanMitra[]     // urut prioritas naik
  logbook: Logbook[]          // urut mingguKe naik
  log: LogAktivitas[]         // urut createdAt TURUN (terbaru di atas) ⚠ AMBIGU urutan
}

// ===== Query & body =====
export type SortField = 'createdAt' | 'nama' | 'nrp' | 'status' // ⚠ AMBIGU: daftar kolom sort
export type SortOrder = 'asc' | 'desc'

export interface PendaftaranListQuery {
  q?: string                  // cari nama atau NRP mahasiswa (brief §7)
  status?: StatusPendaftaran
  mitraId?: Id
  sort?: SortField            // default 'createdAt'
  order?: SortOrder           // default 'desc'
  page?: number               // default 1
  limit?: number              // default 10 ⚠ AMBIGU
}

export interface PilihanInput { mitraId: Id; prioritas: 1 | 2 | 3; posisi?: string }
export interface PendaftaranInput { pilihan: PilihanInput[] } // 1–3 item, mitraId unik

export interface AlasanInput { keterangan?: string }              // tolak, batalkan-penempatan
export interface TerimaInput { mitraId: Id }                      // brief §7
export interface TolakMitraInput { mitraId: Id; keterangan?: string } // ⚠ AMBIGU
export interface MulaiInput { dosenId: Id; tglMulai: string }     // ⚠ AMBIGU; tglMulai "YYYY-MM-DD"
