import { ApiError } from '../lib/api-error'
import type { Query } from '../lib/api'
import type { AuthUser, LoginRequest, LoginResponse, UserRingkas } from '../types/api'
import { db } from './db'
import * as aksi from './mockAksi'
import * as dashboard from './mockDashboard'
import * as logbook from './mockLogbook'
import * as mitra from './mockMitra'
import * as pendaftaran from './mockPendaftaran'
import * as users from './mockUsers'

// Pengganti backend selama VITE_USE_MOCK=true. Dipanggil dari api(), bukan dari halaman.
// Menjawab method + path yang sama dengan KONTRAK-API.md dan melempar ApiError yang sama,
// jadi halaman tidak tahu bedanya. Pindah ke backend asli: cukup VITE_USE_MOCK=false di .env.
// Ingat: mock bukan pengganti aturan backend.

/** Password semua akun contoh. Hanya untuk mock, tidak ada di backend asli. */
export const PASSWORD_CONTOH = 'password'

export async function mockApi(
  method: string,
  path: string,
  query: Query,
  body: unknown,
  user: AuthUser | null,
): Promise<unknown> {
  // Login satu-satunya endpoint tanpa token.
  if (method === 'POST' && path === '/auth/login') return login(body as LoginRequest)
  if (!user) throw new ApiError(401, 'Silakan login dulu')

  // Pecah path, mis. "/pendaftaran/7/terima" → ["pendaftaran", "7", "terima"].
  const [sumber, idTeks, aksiNama] = path.split('/').filter(Boolean)
  const id = Number(idTeks)
  const b = body as never // bentuk body dicek di masing-masing fungsi

  if (method === 'GET' && path === '/mitra/options') {
    return db.mitra.map(({ id, nama, bidang, kota, sisaKuota }) => ({ id, nama, bidang, kota, sisaKuota }))
  }
  if (method === 'GET' && path === '/dosen/options') return dosenOptions(user)

  if (method === 'PATCH' && sumber === 'logbook' && idTeks !== undefined) return logbook.reviewLogbook(id, b, user)

  // ===== Mitra, dashboard, dan manajemen akun: hanya koordinator =====
  if (sumber === 'mitra' || sumber === 'dashboard' || sumber === 'users') {
    if (user.role !== 'KOORDINATOR') throw new ApiError(403, 'Hanya koordinator')
    if (sumber === 'users' && idTeks === undefined) {
      if (method === 'GET') return users.daftarUser(query)
      if (method === 'POST') return users.buatUser(b)
    }
    if (method === 'GET' && path === '/dashboard/ringkasan') return dashboard.ringkasan(query)
    if (sumber === 'mitra' && idTeks === undefined) {
      if (method === 'GET') return mitra.daftarMitra(query)
      if (method === 'POST') return mitra.buatMitra(b)
    }
    if (sumber === 'mitra' && idTeks !== undefined && aksiNama === undefined) {
      if (method === 'GET') return mitra.ambilMitra(id)
      if (method === 'PUT') return mitra.ubahMitra(id, b)
      if (method === 'DELETE') return mitra.hapusMitra(id)
    }
  }

  if (sumber === 'pendaftaran') {
    if (idTeks === undefined) {
      if (method === 'GET') return pendaftaran.daftarPendaftaran(query, user)
      if (method === 'POST') return pendaftaran.buatPendaftaran(b, user)
    } else if (aksiNama === undefined) {
      if (method === 'GET') return pendaftaran.ambilDetail(id, user)
      if (method === 'PUT') return pendaftaran.ubahPendaftaran(id, b, user)
      if (method === 'DELETE') return pendaftaran.batalkanPendaftaran(id, user)
    } else if (method === 'POST') {
      if (aksiNama === 'verifikasi') return aksi.verifikasi(id, user)
      if (aksiNama === 'tolak') return aksi.tolak(id, b, user)
      if (aksiNama === 'terima') return aksi.terima(id, b, user)
      if (aksiNama === 'tolak-mitra') return aksi.tolakMitra(id, b, user)
      if (aksiNama === 'mulai') return aksi.mulai(id, b, user)
      if (aksiNama === 'batalkan-penempatan') return aksi.batalkanPenempatan(id, b, user)
      // Bagian D: logbook (mahasiswa) dan nilai akhir (dosen)
      if (aksiNama === 'logbook') return logbook.kirimLogbook(id, b, user)
      if (aksiNama === 'selesai') return logbook.selesai(id, b, user)
    }
  }
  throw new ApiError(404, `Mock belum mendukung ${method} ${path}`)
}

function login(body: LoginRequest): LoginResponse {
  const email = (body?.email ?? '').trim().toLowerCase()
  const user = db.users.find((u) => u.email.toLowerCase() === email)
  const expected = user ? (db.passwords[user.email.toLowerCase()] ?? PASSWORD_CONTOH) : PASSWORD_CONTOH
  if (!user || body?.password !== expected) throw new ApiError(401, 'Email atau password salah')
  return { token: `mock-token-${user.id}`, user: { ...user } }
}

/** GET /dosen/options (usulan KONTRAK §6.10): daftar dosen untuk aksi "Mulai". */
function dosenOptions(user: AuthUser): UserRingkas[] {
  if (user.role !== 'KOORDINATOR') throw new ApiError(403, 'Hanya koordinator')
  return db.users.filter((u) => u.role === 'DOSEN').map((u) => ({ id: u.id, nama: u.nama, nrpNip: u.nrpNip }))
}
