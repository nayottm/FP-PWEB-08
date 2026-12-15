import { ApiError } from '../lib/api-error'
import type { Query } from '../lib/api'
import type { AuthUser, CreateUserInput, UserAkun } from '../types/api'
import { db } from './db'

// Mock GET /users & POST /users (khusus KOORDINATOR).
// Aturan validasi sama persis dengan backend/src/validators/user.js & backend/src/services/user.service.js.

const ROLE_FILTER = ['MAHASISWA', 'DOSEN', 'KOORDINATOR']
const ROLE_BUAT = ['MAHASISWA', 'DOSEN']

export function daftarUser(query: Query): UserAkun[] {
  const q = String(query.q ?? '').trim().toLowerCase()
  const role = String(query.role ?? '').trim()
  if (role && !ROLE_FILTER.includes(role)) {
    throw new ApiError(400, 'Parameter tidak valid', { role: `Peran harus salah satu dari ${ROLE_FILTER.join(', ')}` })
  }

  return [...db.users]
    .reverse()
    .filter((u) => {
      if (role && u.role !== role) return false
      if (!q) return true
      return (
        u.nama.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.nrpNip.toLowerCase().includes(q)
      )
    })
    .map((u) => ({ ...u }))
}

export function buatUser(body: CreateUserInput): UserAkun {
  const nama = (body?.nama ?? '').trim().replace(/\s+/g, ' ')
  const role = (body?.role ?? '').trim()
  const nrpNip = (body?.nrpNip ?? '').trim()
  const email = (body?.email ?? '').trim().toLowerCase()
  const password = typeof body?.password === 'string' ? body.password : ''
  const errors: Record<string, string> = {}

  if (!nama) errors.nama = 'Nama wajib diisi'
  else if (nama.length > 100) errors.nama = 'Nama maksimal 100 karakter'

  if (!ROLE_BUAT.includes(role)) errors.role = 'Peran harus MAHASISWA atau DOSEN'

  const labelId = role === 'DOSEN' ? 'NIP' : role === 'MAHASISWA' ? 'NRP' : 'NRP/NIP'
  if (!nrpNip) errors.nrpNip = `${labelId} wajib diisi`
  else if (nrpNip.length < 5 || nrpNip.length > 30) errors.nrpNip = `${labelId} harus 5–30 karakter`

  if (!email) errors.email = 'Email wajib diisi'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid'

  if (!password) errors.password = 'Password wajib diisi'
  else if (password.length < 6) errors.password = 'Password minimal 6 karakter'
  else if (password.length > 72) errors.password = 'Password maksimal 72 karakter'

  if (Object.keys(errors).length > 0) throw new ApiError(400, 'Isian belum benar', errors)

  const dup: Record<string, string> = {}
  if (db.users.some((u) => u.email.toLowerCase() === email)) dup.email = 'Email sudah terdaftar'
  if (db.users.some((u) => u.nrpNip === nrpNip)) dup.nrpNip = `${labelId} sudah terdaftar`
  if (Object.keys(dup).length > 0) throw new ApiError(409, 'Akun sudah terdaftar', dup)

  const idBaru = Math.max(0, ...db.users.map((u) => u.id)) + 1
  const userBaru: AuthUser = { id: idBaru, nama, email, role: role as 'MAHASISWA' | 'DOSEN', nrpNip }
  db.users.push(userBaru)
  db.passwords[email] = password
  return { ...userBaru, createdAt: new Date().toISOString() }
}
