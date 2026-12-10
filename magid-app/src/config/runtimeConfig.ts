import type { MagidMountOptions } from '../embed/options';

// The client's runtime configuration: `config.json` beside index.html, read at start (Magid
// development-docs/PACKAGING-PLAN.md, D1). `magid package` writes it from a scroll, in the scroll's words; one
// released build serves every freedom. Without the file the app is today's: the player chooses servers and stories.
//
//   {
//     "client-servers-freedom": "bound",          // open (default), closed or bound
//     "client-server": "/magid",                  // with bound: the one server, absolute or relative to the page
//     "client-story-freedom": "bound",            // open (default), closed or bound; bound needs a bound server
//     "client-story": "versicherung-story/integria-versicherung.xml"   // optional: else the server's default story
//   }
//
// Built so far: open/open (as without the file) and bound/bound (only the story: no welcome page, lobby, header,
// End session or Options). The other combinations answer "not built yet" (PACKAGING-PLAN §9.2, P2b).

export type Freedom = 'open' | 'closed' | 'bound';

export const RUNTIME_CONFIG_FILE = 'config.json';

const FREEDOMS: readonly Freedom[] = ['open', 'closed', 'bound'];

export type RuntimeConfigResult =
  // No config.json: today's client.
  | { kind: 'none' }
  // Mount options the configuration decides; they win over the page link's.
  | { kind: 'config'; options: MagidMountOptions }
  // A config.json the client can't follow: shown instead of the app, so a wrong package is seen at once.
  | { kind: 'error'; message: string };

function freedomOf(raw: Record<string, unknown>, key: string): Freedom | string {
  const value = raw[key];
  if (value === undefined || value === null || value === '') return 'open';
  if (typeof value === 'string' && (FREEDOMS as readonly string[]).includes(value.trim().toLowerCase())) {
    return value.trim().toLowerCase() as Freedom;
  }
  return `${key}: "${String(value)}" is not a freedom (open, closed or bound)`;
}

function isFreedom(value: Freedom | string): value is Freedom {
  return (FREEDOMS as readonly string[]).includes(value);
}

// Turns the parsed config.json into mount options. `pageHref` resolves a relative server address.
export function parseRuntimeConfig(raw: unknown, pageHref: string): RuntimeConfigResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { kind: 'error', message: `${RUNTIME_CONFIG_FILE} must hold a JSON object` };
  }
  const config = raw as Record<string, unknown>;
  const serversFreedom = freedomOf(config, 'client-servers-freedom');
  const storyFreedom = freedomOf(config, 'client-story-freedom');
  if (!isFreedom(serversFreedom)) return { kind: 'error', message: serversFreedom };
  if (!isFreedom(storyFreedom)) return { kind: 'error', message: storyFreedom };

  if (serversFreedom === 'open' && storyFreedom === 'open') return { kind: 'none' };

  if (storyFreedom === 'bound' && serversFreedom !== 'bound') {
    return { kind: 'error', message: 'client-story-freedom "bound" needs client-servers-freedom "bound": one story from one server' };
  }
  if (serversFreedom !== 'bound' || storyFreedom !== 'bound') {
    return {
      kind: 'error',
      message: `client-servers-freedom "${serversFreedom}" with client-story-freedom "${storyFreedom}" is not built yet`,
    };
  }

  const server = config['client-server'];
  if (typeof server !== 'string' || !server.trim()) {
    return { kind: 'error', message: 'client-servers-freedom "bound" needs client-server: the one server' };
  }
  let baseUrl: string;
  try {
    baseUrl = new URL(server.trim(), pageHref).toString().replace(/\/+$/, '');
  } catch {
    return { kind: 'error', message: `client-server: "${server}" is not an address` };
  }
  const story = config['client-story'];
  if (story !== undefined && (typeof story !== 'string' || !story.trim())) {
    return { kind: 'error', message: 'client-story must name a story (its id on the server), or be left out' };
  }
  return {
    kind: 'config',
    options: { baseUrl, story: typeof story === 'string' ? story.trim() : undefined, chrome: 'story' },
  };
}

// Reads config.json next to the page. A missing file (or one that can't be fetched) is no configuration, and so is an
// HTML page in its place: a dev server or a single-page fallback (Caddy's try_files) answers a missing file with
// index.html. A file that is there but isn't valid JSON is an error.
export async function loadRuntimeConfig(fetchImpl: typeof fetch, pageHref: string): Promise<RuntimeConfigResult> {
  let response: Response;
  try {
    response = await fetchImpl(new URL(RUNTIME_CONFIG_FILE, pageHref).toString(), { cache: 'no-store' });
  } catch {
    return { kind: 'none' };
  }
  if (!response.ok) return { kind: 'none' };
  if ((response.headers.get('Content-Type') ?? '').includes('text/html')) return { kind: 'none' };
  let raw: unknown;
  try {
    raw = JSON.parse(await response.text());
  } catch {
    return { kind: 'error', message: `${RUNTIME_CONFIG_FILE} is not valid JSON` };
  }
  return parseRuntimeConfig(raw, pageHref);
}
