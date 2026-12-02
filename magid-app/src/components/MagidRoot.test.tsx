import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MagidRoot } from './MagidRoot';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('MagidRoot: a running command', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  const pane = () => container.querySelector('.magid-response-pane')!;

  it('marks the pane pending and busy while a command runs', () => {
    act(() => root.render(<MagidRoot elements={[]} busy />));
    expect(pane().classList.contains('magid-pending')).toBe(true);
    expect(pane().getAttribute('aria-busy')).toBe('true');
  });

  it('leaves the pane unmarked otherwise', () => {
    act(() => root.render(<MagidRoot elements={[]} />));
    expect(pane().classList.contains('magid-pending')).toBe(false);
    expect(pane().hasAttribute('aria-busy')).toBe(false);
  });
});
