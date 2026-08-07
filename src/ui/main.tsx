import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { GemeinschaftFormular } from './GemeinschaftFormular.tsx'
import './stil.css'

const wurzel = document.getElementById('wurzel')
if (wurzel === null) throw new Error('Wurzelelement fehlt')

createRoot(wurzel).render(
  <StrictMode>
    <GemeinschaftFormular />
  </StrictMode>,
)
