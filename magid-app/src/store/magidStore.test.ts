import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { magidTestInstance } from '../test/magidTestInstance';

const SERVER = 'http://stories.test';
const session = { 'session-id': 'sess-1', 'file-request-token': 'tok-1', 'server-name': 'Magid' };
const menu = { menu: 'inn', 'menu-description': 'You are at the inn.', 'menu-options': [] };

function fakeServer() {
  const urls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    urls.push(url);
    return new Response(JSON.stringify({ responses: [session, menu] }), { status: 200 });
  }));
  return () => urls.map((u) => new URL(u).searchParams.get('cmd'));
}

describe('magid store: selectStory', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('without a session, opens one before arming the story', async () => {
    const commands = fakeServer();
    const magid = magidTestInstance({ baseUrl: SERVER });

    const ok = await magid.store.getState().selectStory('oasis/oasis.xml');

    expect(ok).toBe(true);
    expect(commands()).toEqual(['', 'set-xml']);
  });

  it('with a session, arms the story at once', async () => {
    const commands = fakeServer();
    const magid = magidTestInstance({ baseUrl: SERVER });
    await magid.store.getState().sendCommand('');

    await magid.store.getState().selectStory('oasis/oasis.xml');

    expect(commands()).toEqual(['', 'set-xml']);
  });

  it('remembers the armed story with its server', async () => {
    fakeServer();
    const magid = magidTestInstance({ baseUrl: SERVER });
    magid.urlHistory.add(SERVER);

    await magid.store.getState().selectStory('oasis/oasis.xml');

    expect(magid.urlHistory.entries()[0].stories).toEqual([{ path: 'oasis/oasis.xml' }]);
  });
});
