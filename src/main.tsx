import { createRoot } from 'react-dom/client'
import App from './App'
import { mark } from './lib/progress'
import './styles/app.css'
import './styles/desktop.css'

// No <StrictMode>: the boot sequence and the 3D loop are timing-based and would run twice in dev.
createRoot(document.getElementById('root')!).render(<App />)

// the last boot step: web fonts
document.fonts?.ready.then(() => mark('fonts', '2 families'))
