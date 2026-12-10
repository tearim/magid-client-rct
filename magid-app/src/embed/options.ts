import { clientConfig, type ClientConfig } from '../config/clientConfig';

// How a Magid instance is mounted (see EMBEDDING-PLAN.md).
// - 'app': Magid owns the page (main.tsx): page-level stylesheets, fullscreen and window sizing, Options/Stats.
// - 'embedded': Magid lives inside one element of someone else's page and stays inside it.
export type MagidMode = 'app' | 'embedded';

// The client's freedom over servers or over stories (config.json; Magid development-docs/PACKAGING-PLAN.md §3, §4).
export type Freedom = 'open' | 'closed' | 'bound';

export interface MagidMountOptions {
  mode?: MagidMode;
  // Server to talk to. Embedded: the operator's server (default http://localhost:8090). App: given (the page link's
  // magidServer, see serverFromLink), it wins over the saved pref and replaces it; otherwise the saved pref wins.
  baseUrl?: string;
  // Story to load when the instance starts a new session (the XML path the server lists in list-xmls). An instance
  // that resumes a stored session keeps its story and progress.
  story?: string;
  // 'story': only the story (no welcome/lobby pages, header, Options or Stats). Default: 'full' for the app, 'story'
  // when embedded.
  chrome?: 'full' | 'story';
  // Embedded only. 'shadow': Magid renders into a shadow root, so neither the page's CSS nor the story's crosses it.
  // 'none': the CSS goes into the page's <head>, every selector scoped to the element.
  isolation?: 'shadow' | 'none';
  // Prefix for localStorage keys (prefs, session). Default: '' for the app, 'magid.' when embedded.
  storagePrefix?: string;
  // What a story's `viewport: maximized` makes fullscreen. Embedded: 'off' (default) or 'element'.
  fullscreen?: 'element' | 'off';
  // Overrides of the compiled-in operator config.
  clientConfig?: Partial<ClientConfig>;
  // The servers the player may use (PACKAGING-PLAN §3). 'open' (default): any, set in the Options. 'closed': only
  // those of `servers`, chosen on the welcome page. 'bound': only `baseUrl`, which must then be given.
  serverFreedom?: Freedom;
  // With serverFreedom 'closed': the pool, absolute addresses.
  servers?: string[];
  // A closed story freedom (§4): the only stories the player may begin, as the server's list-xmls names them.
  // Undefined: every story the server offers. (A bound story is `story` with chrome 'story'.)
  stories?: string[];
}

export interface ResolvedMountOptions {
  mode: MagidMode;
  baseUrl: string | undefined;
  story: string | undefined;
  chrome: 'full' | 'story';
  isolation: 'shadow' | 'none';
  storagePrefix: string;
  fullscreen: 'element' | 'off';
  clientConfig: ClientConfig;
  serverFreedom: Freedom;
  // The servers the player may use: the closed pool, or the bound server alone; empty when open.
  servers: string[];
  stories: string[] | undefined;
}

export const DEFAULT_SERVER = 'http://localhost:8090';

// The server a shared link names: `?magidServer=<url>`, absolute or relative to the page (`/magid` → the page's own
// origin + /magid, e.g. through the dev server's proxy). Undefined when the link names none or names no valid URL.
export function serverFromLink(href: string): string | undefined {
  const page = new URL(href);
  const server = page.searchParams.get('magidServer')?.trim();
  if (!server) return undefined;
  try {
    return new URL(server, page).toString().replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

// A server address as the client compares it: an absolute one as the URL parser writes it; no trailing slash.
export function normalizeServer(url: string): string {
  const trimmed = url.trim();
  try {
    return new URL(trimmed).toString().replace(/\/+$/, '');
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

// Whether the client's server freedom lets the player use `url`.
export function serverAllowed(options: ResolvedMountOptions, url: string): boolean {
  if (options.serverFreedom === 'open') return true;
  const wanted = normalizeServer(url);
  return options.servers.includes(wanted);
}

// Whether the client's story freedom lets the player begin `path` (a story id as list-xmls names it).
export function storyAllowed(options: ResolvedMountOptions, path: string): boolean {
  return !options.stories || options.stories.includes(path);
}

export function resolveMountOptions(options: MagidMountOptions = {}): ResolvedMountOptions {
  const app = (options.mode ?? 'embedded') === 'app';
  const serverFreedom = options.serverFreedom ?? 'open';
  if (serverFreedom === 'bound' && !options.baseUrl) {
    throw new Error('serverFreedom "bound" needs baseUrl: the one server');
  }
  if (serverFreedom === 'closed' && !options.servers?.length) {
    throw new Error('serverFreedom "closed" needs servers: the pool');
  }
  const servers = serverFreedom === 'bound' ? [normalizeServer(options.baseUrl!)]
    : serverFreedom === 'closed' ? options.servers!.map(normalizeServer) : [];
  return {
    mode: app ? 'app' : 'embedded',
    baseUrl: options.baseUrl,
    story: options.story,
    chrome: options.chrome ?? (app ? 'full' : 'story'),
    isolation: options.isolation ?? 'shadow',
    storagePrefix: options.storagePrefix ?? (app ? '' : 'magid.'),
    fullscreen: app ? 'element' : options.fullscreen ?? 'off',
    clientConfig: { ...clientConfig, ...options.clientConfig },
    serverFreedom,
    servers,
    stories: options.stories,
  };
}
