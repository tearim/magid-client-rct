// Renders the raster favicons and app icons from public/favicon.svg (magid-ui-kit.md §9) into public/:
// favicon-16.png, favicon-32.png, favicon.ico (16 + 32 + 48, PNG-in-ICO), apple-touch-icon.png (180, opaque
// Near-black, the mark at ~62% height), icon-192.png, icon-512.png (the same), icon-maskable-512.png (the mark in the
// central 80% safe zone), and site.webmanifest. Run after changing the mark: npm run icons -w magid-app.
// Author: Claude Code (agentic implementation), for Mark-Marion Gondelman.
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const NIGHT = '#140005';   // --mg-night
// the mark without its dark-scheme <style>: rasters can't follow the browser's scheme, so they keep Crimson
const svg = (await readFile(pub + 'favicon.svg', 'utf8')).replace(/<style>[\s\S]*?<\/style>\s*/, '');
const mark = (h) => sharp(Buffer.from(svg), { density: 1200 }).resize({ height: h, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

async function transparent(size) {
  const m = await mark(size);
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: m, gravity: 'center' }]).png().toBuffer();
}
async function opaque(size, share) {
  const m = await mark(Math.round(size * share));
  return sharp({ create: { width: size, height: size, channels: 4, background: NIGHT } })
    .composite([{ input: m, gravity: 'center' }]).png().toBuffer();
}
function ico(pngs) {           // ICO with PNG entries (supported since Windows Vista and by every current browser)
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, e); head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8); head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.data)]);
}

const t16 = await transparent(16), t32 = await transparent(32), t48 = await transparent(48);
await writeFile(pub + 'favicon-16.png', t16);
await writeFile(pub + 'favicon-32.png', t32);
await writeFile(pub + 'favicon.ico', ico([{ size: 16, data: t16 }, { size: 32, data: t32 }, { size: 48, data: t48 }]));
await writeFile(pub + 'apple-touch-icon.png', await opaque(180, 0.62));
await writeFile(pub + 'icon-192.png', await opaque(192, 0.62));
await writeFile(pub + 'icon-512.png', await opaque(512, 0.62));
await writeFile(pub + 'icon-maskable-512.png', await opaque(512, 0.5));   // inside the central 80% circle
await writeFile(pub + 'site.webmanifest', JSON.stringify({
  name: 'Magid', short_name: 'Magid',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  background_color: NIGHT, theme_color: NIGHT, display: 'standalone',
}, null, 2) + '\n');
console.log('icons written to', pub);
