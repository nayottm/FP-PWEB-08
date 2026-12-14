// Error yang "disengaja": punya status HTTP, pesan untuk pengguna, dan (opsional) pesan per field.
// middleware/error.js mengubahnya menjadi respons { message, errors }.
//
//   throw new HttpError(409, 'Kuota penuh')
//   throw new HttpError(400, 'Isian belum benar', { kuota: 'Kuota harus bilangan bulat ≥ 0' })

export class HttpError extends Error {
    constructor(status, message, errors = {}) {
        super(message)
        this.name = 'HttpError'
        this.status = status
        this.errors = errors
    }
}

export const badRequest = (message, errors) => new HttpError(400, message, errors)
export const unauthorized = (message = 'Silakan login terlebih dahulu') => new HttpError(401, message)
export const forbidden = (message = 'Anda tidak berhak melakukan aksi ini') => new HttpError(403, message)
export const notFound = (message) => new HttpError(404, message)
export const conflict = (message, errors) => new HttpError(409, message, errors)