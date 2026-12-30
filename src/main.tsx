import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/shade'
import { Oops } from './components/Oops'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Oops>
      <App />
    </Oops>
  </StrictMode>,
)
