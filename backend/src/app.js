import express from 'express'
import cors from 'cors'
import { config } from './config.js'
import routes from './routes/index.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'

// Dipisah dari server.js supaya aplikasi bisa dites tanpa membuka port.
export const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: config.corsOrigins })) // izinkan frontend Vite (default http://localhost:5173)
app.use(express.json({ limit: '100kb' }))

app.use(routes)

// Urutan penting: 404 dulu, error handler paling akhir.
app.use(notFoundHandler)
app.use(errorHandler)