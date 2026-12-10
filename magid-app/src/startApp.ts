import { mountMagid, type MagidHandle } from './embed/mountMagid';
import { serverFromLink, type MagidMountOptions } from './embed/options';
import { loadRuntimeConfig } from './config/runtimeConfig';

// Starts the full app in `root`: reads config.json beside the page (config/runtimeConfig.ts), then mounts Magid.
// What the configuration decides wins over the page link: a server-bound client can't be sent elsewhere by a link's
// ?magidServer=. A configuration the client can't follow is shown instead of the app.
export async function startApp(
  root: HTMLElement,
  pageHref: string,
  fetchImpl: typeof fetch = fetch,
  mount: (element: HTMLElement, options: MagidMountOptions) => MagidHandle = mountMagid,
): Promise<MagidHandle | null> {
  const config = await loadRuntimeConfig(fetchImpl, pageHref);
  if (config.kind === 'error') {
    const message = document.createElement('p');
    message.className = 'magid-config-error';
    message.setAttribute('role', 'alert');
    message.textContent = `Magid can't start: ${config.message}.`;
    root.appendChild(message);
    return null;
  }
  if (config.kind === 'config') return mount(root, { mode: 'app', ...config.options });
  // A shared link may name the server (?magidServer=/magid), so whoever opens it needn't set it in the options.
  return mount(root, { mode: 'app', baseUrl: serverFromLink(pageHref) });
}
