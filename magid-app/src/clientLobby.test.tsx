import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { mountMagid, type MagidHandle } from './embed/mountMagid';
import { PREF_KEYS } from './prefs/prefHelper';
import type { MagidMountOptions } from './embed/options';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LATEST = 'http://magid.test';
const session = { 'session-id': 'sess-1', 'file-request-token': 'tok-1', 'server-name': 'New Server' };
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

describe('the client lobby', () => {
  let element: HTMLElement;
  let handle: MagidHandle | undefined;
  let asked: string[];

  const section = (title: string) => Array.from(element.querySelectorAll('main section'))
    .find((s) => s.querySelector('h2')?.textContent === title);
  const names = (title: string) => Array.from(section(title)?.querySelectorAll('li') ?? [])
    .map((li) => li.firstElementChild!.firstChild!.textContent);
  const buttons = (label: string, within: ParentNode = element) =>
    Array.from(within.querySelectorAll('button')).filter((b) => b.textContent === label);
  const dialog = () => element.querySelector<HTMLElement>('[role="dialog"]');
  const click = async (button: HTMLElement) => { await act(async () => { button.click(); }); await settle(); };
  const type = async (text: string) => {
    const input = dialog()!.querySelector('input')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };
  const mountLobby = async (options: MagidMountOptions = {}) => {
    await act(async () => { handle = mountMagid(element, { mode: 'app', ...options }); });
    await settle();
  };
  const remember = () => {
    localStorage.setItem('server.address.history',
      JSON.stringify([LATEST, 'http://winter.test', 'http://harbour.test', 'http://unnamed.test:8091']));
    localStorage.setItem('server.address.details', JSON.stringify({
      [LATEST]: { name: 'Magid', stories: [{ path: 'oasis/oasis.xml', name: 'Oasis' }, { path: 'hola/hola.xml' }] },
      'http://winter.test': { name: 'winter theatre' },
      'http://harbour.test': { name: 'Harbour Tales' },
    }));
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(PREF_KEYS.SESSION_ENDED, 'true');  // the client waits at the lobby
    asked = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      asked.push(new URL(url).origin);
      const cmd = new URL(url).searchParams.get('cmd');
      return new Response(JSON.stringify(cmd === 'list-xmls' ? [] : { responses: [session] }), { status: 200 });
    }));
    element = document.createElement('section');
    document.body.appendChild(element);
  });

  afterEach(() => {
    act(() => handle?.unmount());
    handle = undefined;
    element.remove();
    vi.unstubAllGlobals();
  });

  it('shows the server used last, then all servers by name', async () => {
    remember();
    await mountLobby();

    expect(names('Latest')).toEqual(['Magid']);
    expect(names('All servers')).toEqual(['Harbour Tales', 'Magid', 'unnamed.test:8091', 'winter theatre']);
  });

  it('offers Connect, Info and Remove on every card, Remove without a function', async () => {
    remember();
    await mountLobby();

    for (const li of element.querySelectorAll('main li')) {
      expect(Array.from(li.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Connect', 'Info', 'Remove']);
      expect(buttons('Remove', li)[0].disabled).toBe(true);
    }
  });

  it('connects to the server of the card', async () => {
    remember();
    await mountLobby();
    await click(buttons('Connect', section('All servers')!)[0]);

    expect(new Set(asked)).toEqual(new Set(['http://harbour.test']));
  });

  it('shows a server’s address and the stories last played there with Info', async () => {
    remember();
    await mountLobby();
    await click(buttons('Info', section('Latest')!)[0]);

    expect(dialog()!.querySelector('h2')!.textContent).toBe('Magid');
    expect(dialog()!.textContent).toContain(LATEST);
    expect(Array.from(dialog()!.querySelectorAll('li')).map((li) => li.textContent)).toEqual(['Oasisoasis/oasis.xml', 'hola.xmlhola/hola.xml']);

    await click(buttons('Close', dialog()!)[0]);
    expect(dialog()).toBeNull();
    expect(asked).toEqual([]);
  });

  it('asks for a new server’s address with either add button', async () => {
    remember();
    await mountLobby();
    const add = buttons('add');

    expect(add).toHaveLength(2);
    for (const button of add) {
      await click(button);
      expect(dialog()!.querySelector('h2')!.textContent).toBe('Add a server');
      await click(buttons('Cancel', dialog()!)[0]);
      expect(dialog()).toBeNull();
    }
    expect(asked).toEqual([]);
  });

  it('connects to an added server and remembers it as the latest', async () => {
    remember();
    await mountLobby();
    await click(buttons('add')[0]);
    await type('http://new.test/');
    await click(buttons('Connect', dialog()!)[0]);

    expect(dialog()).toBeNull();
    expect(new Set(asked)).toEqual(new Set(['http://new.test']));
    expect(JSON.parse(localStorage.getItem('server.address.history')!)[0]).toBe('http://new.test');
  });

  it('says what is missing when the address is none, and stays open', async () => {
    remember();
    await mountLobby();
    await click(buttons('add')[0]);
    await type('new.test');
    await click(buttons('Connect', dialog()!)[0]);

    expect(dialog()!.querySelector('[role="alert"]')!.textContent).toContain('http://');
    expect(asked).toEqual([]);
  });

  it('offers to add a server when none is remembered', async () => {
    await mountLobby();

    expect(section('Latest')).toBeUndefined();
    expect(section('All servers')).toBeUndefined();
    expect(buttons('add')).toHaveLength(1);
  });

  it('lists the client’s own servers without adding, Info or Remove', async () => {
    await mountLobby({ serverFreedom: 'closed', servers: ['http://one.test', 'http://two.test'] });

    expect(element.querySelectorAll('main li')).toHaveLength(2);
    expect(buttons('add')).toHaveLength(0);
    expect(buttons('Info')).toHaveLength(0);
    expect(buttons('Remove')).toHaveLength(0);
  });
});
