import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import 'bootstrap-icons/font/bootstrap-icons.css'

import { Anwendung } from './Anwendung.tsx'
import './stil.css'

const wurzel = document.getElementById('wurzel')
if (wurzel === null) throw new Error('Wurzelelement fehlt')

createRoot(wurzel).render(
  <StrictMode>
    <Anwendung />
  </StrictMode>,
)
