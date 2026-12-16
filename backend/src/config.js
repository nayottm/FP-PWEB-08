import 'dotenv/config'

// Semua pembacaan environment variable ada di sini, supaya file lain tidak membaca process.env langsung.

// Gagal cepat saat startup jika variable wajib (.env) belum diisi.
function wajib(nama) {
    const nilai = process.env[nama]
    if (!nilai) throw new Error(`Environment variable ${nama} belum diisi. Salin .env.example menjadi .env.`)
    return nilai
}

// Konfigurasi terpusat: port server, URL PostgreSQL Neon, secret JWT, dan daftar origin CORS frontend.
export const config = {
    port: Number(process.env.PORT) || 3000,
    databaseUrl: wajib('DATABASE_URL'),
    jwtSecret: wajib('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    // Boleh lebih dari satu origin, pisahkan dengan koma.
    corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
}