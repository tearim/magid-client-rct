import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { InputElement, type InputElementData } from './InputElement';
import { magidTestInstance, withMagid } from '../test/magidTestInstance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function input(fields: Partial<InputElementData>): InputElementData {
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

  const render = (data: InputElementData) => act(() => root.render(withMagid(magid, <InputElement data={data} />)));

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

  it('takes the evaluated input-class', () => {
    render(input({ 'input-class': 'wide', class: '{size}' }));

    expect(container.querySelector('input')?.className).toBe('magid-input-element wide');
  });

  it('falls back to class from a server that sends no input-class', () => {
    render(input({ class: 'wide' }));

    expect(container.querySelector('input')?.className).toBe('magid-input-element wide');
  });

  it('takes the evaluated input-css', () => {
    render(input({ 'input-css': 'width: 300px', css: 'width: {w}' }));

    expect(container.querySelector('input')?.style.width).toBe('300px');
  });

  it('falls back to css from a server that sends no input-css', () => {
    render(input({ css: 'width: 300px' }));

    expect(container.querySelector('input')?.style.width).toBe('300px');
  });
});
