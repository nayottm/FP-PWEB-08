import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// React Router v8: RouterProvider untuk browser diambil dari 'react-router/dom'.
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { router } from './routes'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
