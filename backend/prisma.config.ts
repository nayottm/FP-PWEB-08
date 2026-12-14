import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

// Prisma 7: alamat database & perintah seed diatur di sini, bukan di schema.prisma.
export default defineConfig({
    schema: 'prisma/schema.prisma',
    migrations: {
        path: 'prisma/migrations',
        seed: 'node prisma/seed.js',
    },
    datasource: {
        url: env('DATABASE_URL'),
    },
})