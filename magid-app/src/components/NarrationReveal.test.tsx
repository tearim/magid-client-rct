import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ParsedElement } from '@magiden/client-core';
import { MagidRoot } from './MagidRoot';
import { NarrationText } from './NarrationText';
import { magidTestInstance, withMagid } from '../test/magidTestInstance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const narration = (text: string, extra: object = {}): ParsedElement => ({ type: 'narration', data: { text, ...extra } });

describe('narrations take their turn', () => {
  let container: HTMLElement;
  let root: Root;
  const instance = magidTestInstance();
  const texts = () => Array.from(container.querySelectorAll('.magid-default-narration')).map((n) => n.textContent);
  const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
  });

  it('shows a deferred narration when its wait is over', () => {
    act(() => root.render(withMagid(instance, <NarrationText data={{ text: 'Later.', defer: '500' }} />)));
    expect(texts()).toEqual([]);

    pass(499);
    expect(texts()).toEqual([]);

    pass(1);
    expect(texts()).toEqual(['Later.']);
  });

  it('makes a deferred narration wait again when its text changes', () => {
    act(() => root.render(withMagid(instance, <NarrationText data={{ text: 'Later.', defer: '500' }} />)));
    pass(500);
    expect(texts(), 'precondition: the first text is shown').toEqual(['Later.']);

    act(() => root.render(withMagid(instance, <NarrationText data={{ text: 'Much later.', defer: '500' }} />)));
    expect(texts()).toEqual([]);

    pass(500);
    expect(texts()).toEqual(['Much later.']);
  });

  it('reveals a typed narration only after the one before it is typed out', () => {
    const elements = [
      narration('One.', { class: 'type-by-letter-10' }),
      narration('Two.'),
      narration('Three.'),
    ];
    act(() => root.render(withMagid(instance, <MagidRoot elements={elements} />)));
    pass(15);
    expect(texts()).toHaveLength(1);
    expect(texts()[0], 'precondition: the first narration is being typed').not.toBe('One.');

    pass(1000);

    expect(texts()).toEqual(['One.', 'Two.', 'Three.']);
  });

  it('shows a deferred narration by its own clock, outside the turns', () => {
    const elements = [
      narration('One.', { class: 'type-by-letter-100' }),
      narration('Aside.', { defer: '50' }),
      narration('Two.'),
    ];
    act(() => root.render(withMagid(instance, <MagidRoot elements={elements} />)));

    pass(60);
    expect(texts().at(-1)).toBe('Aside.');
    expect(texts()).not.toContain('Two.');

    pass(2000);
    expect(texts()).toEqual(['One.', 'Aside.', 'Two.']);
  });
});
