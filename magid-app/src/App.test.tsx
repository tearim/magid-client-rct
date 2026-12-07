import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { mountMagid, type MagidHandle } from './embed/mountMagid';
import { PREF_KEYS } from './prefs/prefHelper';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SERVER = 'http://stories.test';
const session = { 'session-id': 'sess-1', 'file-request-token': 'tok-1', 'server-name': 'Magid' };
const menu = { menu: 'inn', 'menu-description': 'You are at the inn.', 'menu-options': [{ 'command-name': 'go', 'command-description': 'Go' }] };

// Answers every command with a session and the inn's menu; ending the session gets an empty answer, and asking for
// the stories gets `stories.list` as it is then.
const stories = { list: [] as { path: string; name: string }[] };
function fakeServer() {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const cmd = new URL(url).searchParams.get('cmd');
    if (cmd === 'list-xmls') return new Response(JSON.stringify(stories.list), { status: 200 });
    return new Response(JSON.stringify({ responses: cmd === 'end-session' ? [] : [session, menu] }), { status: 200 });
  }));
}

const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

describe('the header’s buttons', () => {
  let element: HTMLElement;
  let handle: MagidHandle | undefined;

  const headerButton = (label: string) =>
    Array.from(element.querySelectorAll('header button')).find((b) => b.textContent?.trim() === label) as
      HTMLButtonElement | undefined;
  const click = async (button: HTMLButtonElement | undefined) => {
    await act(async () => { button!.click(); });
    await settle();
  };
  const mountApp = async () => {
    await act(async () => { handle = mountMagid(element, { baseUrl: SERVER, mode: 'app' }); });
    await settle();
  };

  beforeEach(() => {
    localStorage.clear();
    stories.list = [{ path: 'oasis/oasis.xml', name: 'Oasis' }];
    element = document.createElement('section');
    document.body.appendChild(element);
  });

  afterEach(() => {
    act(() => handle?.unmount());
    handle = undefined;
    element.remove();
    vi.unstubAllGlobals();
  });

  it('offers Restart story, Refresh and End session while a story is on screen', async () => {
    fakeServer();
    await mountApp();

    expect(element.textContent).toContain('You are at the inn.');  // precondition: the story is on screen
    expect(headerButton('Restart story')).toBeDefined();
    expect(headerButton('Refresh')).toBeDefined();
    expect(headerButton('End session')).toBeDefined();
    expect(headerButton('Disconnect')).toBeUndefined();
    expect(headerButton('Connect')).toBeUndefined();
  });

  it('offers only Connect on the welcome page', async () => {
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');
    fakeServer();
    await mountApp();

    expect(element.textContent).not.toContain('You are at the inn.');  // precondition: no story was started
    expect(headerButton('Connect')).toBeDefined();
    expect(headerButton('Restart story')).toBeUndefined();
    expect(headerButton('Refresh')).toBeUndefined();
    expect(headerButton('End session')).toBeUndefined();
  });

  it('offers Refresh list and Disconnect on the server lobby after Connect', async () => {
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');
    fakeServer();
    await mountApp();
    await click(headerButton('Connect'));

    expect(element.textContent).toContain('Default story');  // precondition: the server lobby is on screen
    expect(headerButton('Refresh list')).toBeDefined();
    expect(headerButton('Disconnect')).toBeDefined();
    expect(headerButton('End session')).toBeUndefined();
    expect(headerButton('Restart story')).toBeUndefined();
    expect(headerButton('Refresh')).toBeUndefined();
    expect(headerButton('Connect')).toBeUndefined();
  });

  it('shows a story added on the server after Refresh list', async () => {
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');
    fakeServer();
    await mountApp();
    await click(headerButton('Connect'));
    expect(element.textContent).toContain('All stories');     // precondition: the server lobby is on screen
    expect(element.textContent).not.toContain('Lighthouse');  // precondition

    stories.list = [...stories.list, { path: 'lighthouse/lighthouse.xml', name: 'Lighthouse' }];
    await click(headerButton('Refresh list'));

    expect(element.textContent).toContain('Lighthouse');
  });

  it('ends the session with Disconnect on the server lobby', async () => {
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');
    fakeServer();
    await mountApp();
    await click(headerButton('Connect'));
    await click(headerButton('Disconnect'));
    await click(headerButton('Yes'));

    expect(element.textContent).not.toContain('All stories');  // the server lobby is left
    expect(headerButton('Connect')).toBeDefined();
    expect(headerButton('Disconnect')).toBeUndefined();
  });

  it('offers Refresh list only on the server lobby', async () => {
    fakeServer();
    await mountApp();

    expect(element.textContent).toContain('You are at the inn.');  // precondition: a story is on screen
    expect(headerButton('Refresh list')).toBeUndefined();
  });

  it('offers only Connect once the session was ended', async () => {
    fakeServer();
    await mountApp();
    await click(headerButton('End session'));
    await click(headerButton('Yes'));

    expect(element.textContent).not.toContain('You are at the inn.');  // precondition: the story left the screen
    expect(headerButton('Connect')).toBeDefined();
    expect(headerButton('Restart story')).toBeUndefined();
    expect(headerButton('Refresh')).toBeUndefined();
    expect(headerButton('End session')).toBeUndefined();
  });

  it('brings the story’s buttons back when a story is begun from the server lobby', async () => {
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');
    fakeServer();
    await mountApp();
    await click(headerButton('Connect'));
    await click(element.querySelector('button[aria-label="Begin Default story"]') as HTMLButtonElement);

    expect(element.textContent).toContain('You are at the inn.');  // precondition: the story is on screen
    expect(headerButton('Restart story')).toBeDefined();
    expect(headerButton('Refresh')).toBeDefined();
  });
});
