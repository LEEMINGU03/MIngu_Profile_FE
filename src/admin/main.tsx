import { createRoot } from 'react-dom/client'
import { Admin } from './Admin'
import { Gate } from './Login'
import '../styles/desktop.css' // the previews use the public post styles
import './admin.css'

createRoot(document.getElementById('root')!).render(<Gate><Admin /></Gate>)
