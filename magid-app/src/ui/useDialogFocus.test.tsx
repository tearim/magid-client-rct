import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useDialogFocus } from './useDialogFocus';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Dialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, onClose);
  return <div ref={ref} role="dialog"><button>first</button><button>last</button></div>;
}

describe('useDialogFocus', () => {
  let container: HTMLDivElement;
  let root: Root;
  let opener: HTMLButtonElement;
  let closed: number;

  beforeEach(() => {
    opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    closed = 0;
  });

  afterEach(() => {
    act(() => root.unmount());          // each test's dialog goes, with its key listener
    container.remove();
    opener.remove();
  });

  const open = () => act(() => root.render(<Dialog onClose={() => { closed++; }} />));
  const key = (k: string, shiftKey = false) =>
    act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true })); });

  it('moves focus into the dialog when it opens', () => {
    open();

    expect(document.activeElement?.textContent).toBe('first');
  });

  it('Tab from the last control goes back to the first', () => {
    open();
    (container.querySelectorAll('button')[1] as HTMLElement).focus();

    key('Tab');

    expect(document.activeElement?.textContent).toBe('first');
  });

  it('Shift+Tab from the first control goes to the last', () => {
    open();

    key('Tab', true);

    expect(document.activeElement?.textContent).toBe('last');
  });

  it('Esc closes the dialog', () => {
    open();

    key('Escape');

    expect(closed).toBe(1);
  });

  it('closing gives focus back to the opener', () => {
    open();

    act(() => root.render(<></>));

    expect(document.activeElement).toBe(opener);
  });
});
