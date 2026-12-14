// Membuat JWT untuk akun seed, supaya endpoint bisa dicoba di Postman/Thunder Client
// SEBELUM POST /auth/login (bagian B) selesai.
//
//   npm run token -- koordinator@sikap.test
//   npm run token -- budi@sikap.test
//
// Tempel hasilnya di Postman: Authorization → Bearer Token.

import { prisma } from '../src/lib/prisma.js'
import { signToken } from '../src/lib/jwt.js'

const email = process.argv[2]
if (!email) {
    console.error('Pemakaian: npm run token -- <email>   contoh: npm run token -- koordinator@sikap.test')
    process.exit(1)
}

const user = await prisma.user.findUnique({ where: { email } })
if (!user) {
    console.error(`Akun ${email} tidak ditemukan. Sudah menjalankan "npm run db:seed"?`)
    await prisma.$disconnect()
    process.exit(1)
}

console.log(`${user.nama} (${user.role})\n`)
console.log(signToken(user))
await prisma.$disconnect()