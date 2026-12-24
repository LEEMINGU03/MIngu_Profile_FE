import { createRoot } from 'react-dom/client'
import { Admin } from './Admin'
import '../styles/desktop.css' // the previews use the public post styles
import './admin.css'

createRoot(document.getElementById('root')!).render(<Admin />)
