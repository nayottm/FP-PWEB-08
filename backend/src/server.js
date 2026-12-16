import { app } from './app.js'
import { config } from './config.js'
import { prisma } from './lib/prisma.js'

// Titik masuk menjalankan HTTP server (dipisah dari app.js agar file tes bisa import app tanpa bentrok port).
const server = app.listen(config.port, () => {
    console.log(`SIKAP backend berjalan di http://localhost:${config.port}`)
})

// Tutup koneksi database Neon dengan rapi saat Ctrl+C / deploy ulang (graceful shutdown).
async function berhenti() {
    server.close()
    await prisma.$disconnect()
    process.exit(0)
}
process.on('SIGINT', berhenti)
process.on('SIGTERM', berhenti)