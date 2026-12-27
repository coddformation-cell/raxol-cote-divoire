import { createRoot } from 'react-dom/client'
import '@fontsource-variable/saira/wdth.css'
import '@fontsource-variable/saira/wdth-italic.css'
import './index.css'
import './scene.css'
import './site.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(<App />)
