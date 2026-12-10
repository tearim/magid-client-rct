import { mountMagid, type MagidHandle } from './embed/mountMagid';
import { normalizeServer, serverFromLink, type MagidMountOptions } from './embed/options';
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
  if (config.kind === 'config') {
    // With a closed pool, a link may still pick one of its servers.
    const linked = serverFromLink(pageHref);
    const options = config.options;
    const inPool = linked && options.serverFreedom === 'closed'
      && options.servers?.some((server) => normalizeServer(server) === normalizeServer(linked));
    return mount(root, { mode: 'app', ...options, ...(inPool ? { baseUrl: linked } : {}) });
  }
  // A shared link may name the server (?magidServer=/magid), so whoever opens it needn't set it in the options.
  return mount(root, { mode: 'app', baseUrl: serverFromLink(pageHref) });
}
