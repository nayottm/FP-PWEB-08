import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// React Router v8: RouterProvider untuk browser diambil dari 'react-router/dom'.
import { RouterProvider } from 'react-router/dom'
import { AuthProvider } from './auth/AuthContext'
// Huruf resmi Work Sans (ITS Brand Guideline 2026) dari @fontsource agar ikut ter-build offline.
import '@fontsource-variable/work-sans'
import './index.css'
import { router } from './routes'

// AuthProvider membungkus router supaya semua halaman (dan RequireRole) bisa memakai useAuth().
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
)
