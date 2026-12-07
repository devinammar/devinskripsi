import './main.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Home } from './pages/home'
import { Faceenrollment } from './pages/faceenrollment'
import { Watchmode } from './pages/watchmode'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/faceenrollment" element={<Faceenrollment />} />
        <Route path="/pengawasan" element={<Watchmode />} />
      </Routes>
    </HashRouter>
  </StrictMode>
)

