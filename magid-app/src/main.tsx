import './app-page.css'
import { startApp } from './startApp'
import { applyTheme, followSystemTheme } from './ui/theme'

// The theme: index.html sets it before the first paint; from here on "system" follows the OS live, Options open or not.
applyTheme()
followSystemTheme()

// The full app: Magid owns the page. Embedding pages use the embed build's mountMagid instead (src/embed/index.ts).
// config.json beside the page, if there is one, decides the servers and stories (startApp.ts).
void startApp(document.getElementById('root')!, location.href)
