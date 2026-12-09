// Satu bentuk error untuk semua kegagalan API (dari backend asli maupun mock).
// Halaman cukup membaca error.status, error.message, dan error.errors tanpa peduli sumbernya.
export class ApiError extends Error {
  status: number                  // kode HTTP; 0 = server tidak terjangkau
  errors: Record<string, string>  // pesan per field (mis. { pilihan: "Maksimal 3" }), {} bila tidak ada

  constructor(status: number, message: string, errors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}
