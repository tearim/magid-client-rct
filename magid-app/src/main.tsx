import './app-page.css'
import { mountMagid } from './embed/mountMagid'
import { serverFromLink } from './embed/options'

// The full app: Magid owns the page. Embedding pages use the embed build's mountMagid instead (src/embed/index.ts).
// A shared link may name the server (?magidServer=/magid), so whoever opens it needn't set it in the options.
mountMagid(document.getElementById('root')!, { mode: 'app', baseUrl: serverFromLink(location.href) })
