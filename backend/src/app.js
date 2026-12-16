import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import routes from './routes/index.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'

// Dipisah dari server.js supaya aplikasi bisa dites tanpa membuka port.
export const app = express()

app.disable('x-powered-by') // Sembunyikan header Express untuk keamanan dasar.
app.use(cors({ origin: config.corsOrigins })) // Izinkan request dari frontend Vite (default http://localhost:5173).
app.use(express.json({ limit: '100kb' })) // Parse body JSON sekaligus batasi ukuran maksimal 100 KB.

// Daftarkan semua route API (/health, /auth, /mitra, /dashboard, /pendaftaran, /logbook, /dosen, /users).
app.use(routes)

// Urutan penting: 404 dulu untuk route yang tidak cocok, baru errorHandler di paling akhir.
app.use(notFoundHandler)
app.use(errorHandler)