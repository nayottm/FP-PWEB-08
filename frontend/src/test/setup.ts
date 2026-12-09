// Dijalankan sebelum setiap file tes.
// Menambah pencocok seperti toBeInTheDocument() dan membersihkan DOM antar tes.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
