/// <reference types="vite/client" />

// Variabel .env yang dipakai aplikasi (lihat .env.example). Semua bernilai string.
interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_USE_MOCK: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
