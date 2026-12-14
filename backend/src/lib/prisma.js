import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { config } from '../config.js'

// Satu instance PrismaClient untuk seluruh aplikasi (Prisma 7 memakai driver adapter untuk PostgreSQL).
// Import dari file ini, jangan membuat `new PrismaClient()` di tempat lain.
export const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: config.databaseUrl }),
})