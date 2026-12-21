import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { STORAGE_KEYS } from '@magiden/client-core';
import { mountMagid, type MagidHandle } from './embed/mountMagid';
import type { MagidMountOptions } from './embed/options';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// A scene whose description says "broken" throws while it renders.
vi.mock('./components/MenuScene', async (importOriginal) => {
  const original = await importOriginal<typeof import('./components/MenuScene')>();
  return {
    MenuScene: (props: Parameters<typeof original.MenuScene>[0]) => {
      if (props.data['menu-description']?.includes('broken')) throw new Error('the scene broke');
      return original.MenuScene(props);
    },
  };
});

const SERVER = 'http://stories.test';
const session = { 'session-id': 'sess-1', 'file-request-token': 'tok-1', 'server-name': 'Magid' };
const sceneSaying = (text: string) =>
  ({ menu: 'inn', 'menu-description': text, 'menu-options': [{ 'command-name': 'go', 'command-description': 'Go' }] });

// Answers every command with the scene `scenes.next` says, and counts the scenes asked for.
const scenes = { next: '', asked: 0 };
function fakeServer() {
  vi.stubGlobal('fetch', vi.fn(async () => {
    scenes.asked++;
    return new Response(JSON.stringify({ responses: [session, sceneSaying(scenes.next)] }), { status: 200 });
  }));
}

const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

describe('an exception in the story', () => {
  let element: HTMLElement;
  let handle: MagidHandle | undefined;

  const button = (label: string) =>
    Array.from(element.querySelectorAll('button')).find((b) => b.textContent?.trim() === label) as
      HTMLButtonElement | undefined;
  const mount = async (options: MagidMountOptions) => {
    await act(async () => { handle = mountMagid(element, { baseUrl: SERVER, ...options }); });
    await settle();
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, session['session-id']);  // a story is being played
    scenes.next = 'A broken scene.';
    scenes.asked = 0;
    element = document.createElement('section');
    document.body.appendChild(element);
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => handle?.unmount());
    handle = undefined;
    element.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows an error line in place of the scene and keeps the header', async () => {
    fakeServer();
    await mount({ mode: 'app' });

    const error = element.querySelector('[role="alert"].magid-story-error');
    expect(error?.textContent).toContain('the scene broke');
    expect(element.querySelector('header')).not.toBeNull();
    expect(button('End session')).toBeDefined();
  });

  it('shows the scene again on request, and the next scene in place of the error line', async () => {
    fakeServer();
    await mount({ mode: 'app' });
    expect(element.querySelector('.magid-story-error')).not.toBeNull();  // precondition: the scene broke

    scenes.next = 'You are at the inn.';
    const asked = scenes.asked;
    await act(async () => { button('Show the scene again')!.click(); });
    await settle();

    expect(scenes.asked).toBe(asked + 1);
    expect(element.querySelector('.magid-story-error')).toBeNull();
    expect(element.textContent).toContain('You are at the inn.');
  });

  it('keeps an embedded Magid mounted', async () => {
    fakeServer();
    await mount({ isolation: 'none' });

    expect(element.querySelector('.magid-story-error')?.textContent).toContain('the scene broke');
    expect(button('Show the scene again')).toBeDefined();
  });
});
