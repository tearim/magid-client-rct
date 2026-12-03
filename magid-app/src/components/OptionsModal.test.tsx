import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { OptionsModal } from './OptionsModal';
import { magidTestInstance, withMagid } from '../test/magidTestInstance';
import appPackage from '../../package.json';
// not in the package's exports map: read from the workspace's node_modules
import corePackage from '../../../node_modules/@magiden/client-core/package.json';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('OptionsModal: versions', () => {
  let container: HTMLDivElement;
  let root: Root;
  let magid: ReturnType<typeof magidTestInstance>;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    magid = magidTestInstance();
  });

  afterEach(() => {
    act(() => root.unmount());
    magid.dispose();
    container.remove();
  });

  it('shows the client’s version and the client core’s it runs on', () => {
    act(() => root.render(withMagid(magid, <OptionsModal baseUrl="http://localhost:8080" onBaseUrlChange={() => {}} onClose={() => {}} onMessage={() => {}} onOpenStats={() => {}} />)));

    expect(container.textContent).toContain(`Magid React client ${appPackage.version} · client core ${corePackage.version}`);
  });
});
