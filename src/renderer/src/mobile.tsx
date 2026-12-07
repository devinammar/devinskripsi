import './main.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Mobilewatchmode } from './pages/mobilewatchmode'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Mobilewatchmode />
  </StrictMode>
)