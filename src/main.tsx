import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// fonts are self-hosted so the page doesnt depend on google being reachable
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/hanken-grotesk'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
