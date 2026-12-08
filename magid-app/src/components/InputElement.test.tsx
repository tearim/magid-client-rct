import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { DetachedElementResponse } from '@magiden/client-core';
import { InputElement } from './InputElement';
import { magidTestInstance, withMagid } from '../test/magidTestInstance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function input(fields: Partial<DetachedElementResponse>): DetachedElementResponse {
  return { detached: 'by-anchor', 'element-type': 'input', 'input-name': 'msg', 'input-type': 'text', ...fields };
}

describe('InputElement', () => {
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

  const render = (data: DetachedElementResponse) => act(() => root.render(withMagid(magid, <InputElement data={data} />)));

  it('renders a text-area as a textarea named for the reply', () => {
    render(input({ 'input-type': 'text-area' }));

    const area = container.querySelector('textarea');
    expect(area?.name).toBe('user-input-msg');
  });

  it('a text-area keeps what the player types in the user inputs', () => {
    render(input({ 'input-type': 'text-area' }));
    const area = container.querySelector('textarea')!;

    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      setValue.call(area, 'line one\nline two');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(magid.store.getState().userInputs.msg).toBe('line one\nline two');
  });

  it("takes the input's class", () => {
    render(input({ class: 'wide' }));

    expect(container.querySelector('input')?.className).toBe('magid-input-element wide');
  });

  it("takes the input's css", () => {
    render(input({ css: 'width: 300px' }));

    expect(container.querySelector('input')?.style.width).toBe('300px');
  });

  it('an input whose type becomes unknown renders nothing', () => {
    render(input({ 'input-type': 'text' }));

    render(input({ 'input-type': 'date' }));

    expect(container.querySelector('.magid-input-wrapper')).toBeNull();
  });

  it('an input whose type becomes known is rendered', () => {
    render(input({ 'input-type': 'date' }));

    render(input({ 'input-type': 'text' }));

    expect(container.querySelector('input')?.name).toBe('user-input-msg');
  });
});
