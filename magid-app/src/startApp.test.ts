import { afterEach, describe, expect, it, vi } from 'vitest';
import { startApp } from './startApp';
import type { MagidHandle } from './embed/mountMagid';
import type { MagidMountOptions } from './embed/options';

const BOUND = JSON.stringify({
  'client-servers-freedom': 'bound',
  'client-server': '/magid',
  'client-story-freedom': 'bound',
  'client-story': 'hola/hola.xml',
});

function answering(body: string, init: ResponseInit) {
  return vi.fn<typeof fetch>(async () => new Response(body, init));
}

function fakeMount() {
  return vi.fn<(element: HTMLElement, options: MagidMountOptions) => MagidHandle>(() => ({ unmount() {} }));
}

describe('startApp', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts the story-only client a bound configuration describes', async () => {
    const root = document.createElement('div');
    const mount = fakeMount();

    await startApp(root, 'https://stories.example/', answering(BOUND, { status: 200 }), mount);

    expect(mount).toHaveBeenCalledWith(root, {
      mode: 'app', baseUrl: 'https://stories.example/magid', story: 'hola/hola.xml', chrome: 'story',
    });
  });

  it('keeps a bound client on its server whatever the link names', async () => {
    const mount = fakeMount();

    await startApp(document.createElement('div'), 'https://stories.example/?magidServer=https://elsewhere.example',
      answering(BOUND, { status: 200 }), mount);

    expect(mount.mock.calls[0][1].baseUrl).toBe('https://stories.example/magid');
  });

  it('without config.json mounts today\'s app, with the server the link names', async () => {
    const mount = fakeMount();

    await startApp(document.createElement('div'), 'https://stories.example/?magidServer=/magid',
      answering('', { status: 404 }), mount);

    expect(mount.mock.calls[0][1]).toEqual({ mode: 'app', baseUrl: 'https://stories.example/magid' });
  });

  it('shows a configuration it cannot follow instead of the app', async () => {
    const root = document.createElement('div');
    const mount = fakeMount();

    const handle = await startApp(root, 'https://stories.example/',
      answering(JSON.stringify({ 'client-story-freedom': 'bound' }), { status: 200 }), mount);

    expect(handle).toBeNull();
    expect(mount).not.toHaveBeenCalled();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Magid can\'t start');
  });
});
