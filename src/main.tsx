import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
// fonts are self-hosted so the page doesnt depend on google being reachable
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/hanken-grotesk'
import './index.css'
import App from './App.tsx'

// no router library: three pages, picked by path. the admin and the collage load on demand
const Admin = lazy(() => import('./pages/Admin.tsx'))
const Collage = lazy(() => import('./pages/Collage.tsx'))
const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {path === '/admin' ? (
      <Suspense fallback={null}><Admin /></Suspense>
    ) : path === '/collage' ? (
      <Suspense fallback={null}><Collage /></Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
