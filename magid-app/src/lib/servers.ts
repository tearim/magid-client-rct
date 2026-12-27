import type { ServerEntry } from '../prefs/prefHelper';
import { normalizeServer } from '../embed/options';

/** "host:port" of an absolute address; a relative one (a proxy path such as /magid) as it is. */
export function hostOf(url: string): string {
  try {
    return /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? new URL(url).host : url;
  } catch {
    return url;
  }
}

/** What a server is called on screen: the name its session announced, else its host. */
export function serverLabel(server: ServerEntry): string {
  return server.name ?? hostOf(server.url);
}

/** The servers by name, whatever the case ("Magid 2" before "Magid 10"); those of the same name by address. */
export function serversByName(servers: ServerEntry[]): ServerEntry[] {
  const options = { sensitivity: 'base', numeric: true } as const;
  return [...servers].sort((a, b) =>
    serverLabel(a).localeCompare(serverLabel(b), undefined, options) || a.url.localeCompare(b.url));
}

/**
 * A server address as the player typed it, ready to connect to; null when it is none: it has to be an http(s) address
 * or a path on this page's own server (a proxy, such as /magid).
 */
export function parseServerAddress(typed: string): string | null {
  const text = typed.trim();
  if (/^\/[^/\s]\S*$/.test(text)) return normalizeServer(text);
  if (!/^https?:\/\//i.test(text)) return null;
  try {
    return new URL(text).host ? normalizeServer(text) : null;
  } catch {
    return null;
  }
}
