import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

function versionOf(packageJson: string): string {
  return (JSON.parse(readFileSync(packageJson, 'utf-8')) as { version?: string }).version ?? 'unknown'
}

// The installed @magiden/client-core's version, from its package.json in the nearest node_modules (the workspace
// hoists it to the repository root); its exports map doesn't export package.json, so it can't be imported.
function installedCoreVersion(): string {
  for (let dir = here; ; dir = dirname(dir)) {
    const packageJson = join(dir, 'node_modules', '@magiden', 'client-core', 'package.json')
    if (existsSync(packageJson)) return versionOf(packageJson)
    if (dirname(dir) === dir) return 'unknown'
  }
}

// The versions the options dialog shows (src/versions.d.ts), taken from the packages at build time.
const versions = {
  __APP_VERSION__: JSON.stringify(versionOf(join(here, 'package.json'))),
  __CORE_VERSION__: JSON.stringify(installedCoreVersion()),
}

// `vite build` builds the full app (dist/). `vite build --mode embed` builds the embeddable Magid (dist-embed/:
// magid-embed.js with React bundled in, plus magid-embed.css, which mountMagid loads next to the script).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: versions,
  ...(mode === 'embed' && {
    define: { ...versions, 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      outDir: 'dist-embed',
      emptyOutDir: true,
      cssCodeSplit: false,
      lib: {
        entry: 'src/embed/index.ts',
        formats: ['es'],
        fileName: () => 'magid-embed.js',
        cssFileName: 'magid-embed',
      },
    },
  }),
  test: {
    environment: 'jsdom',
    // Protocol/parsing tests live in @magiden/client-core (its own repo); the app only tests its components.
    passWithNoTests: true,
  },
  server: {
    allowedHosts: true,
    // The Magid server under the dev server's own origin, so a page opened through a tunnel (ngrok) reaches it
    // through the same tunnel: set the server URL to https://<tunnel-host>/magid in the options dialog.
    proxy: {
      '/magid': {
        target: 'http://localhost:8090',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/magid/, ''),
      },
    },
  },
}))
