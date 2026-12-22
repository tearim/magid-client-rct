import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { CommandResponse } from '@magiden/client-core';
import { CommandButton } from './CommandButton';
import { PREF_KEYS } from '../prefs/prefHelper';
import { magidTestInstance, withMagid } from '../test/magidTestInstance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const W = { key: 'w', ctrl: false, alt: false, shift: false, label: 'W', aria: 'W' };
const UP = { key: 'ArrowUp', ctrl: false, alt: false, shift: false, label: 'ArrowUp', aria: 'ArrowUp' };
const M = { key: 'm', ctrl: false, alt: false, shift: false, label: 'M', aria: 'M' };

function command(fields: Record<string, unknown> = {}): CommandResponse {
  return { 'command-name': 'north', 'command-description': 'Go north', 'command-hotkeys': [W, UP], ...fields } as CommandResponse;
}

describe('CommandButton: hotkeys', () => {
  let container: HTMLDivElement;
  let root: Root;
  let magid: ReturnType<typeof magidTestInstance>;
  let onClick: ReturnType<typeof vi.fn<(cmd: string) => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    magid = magidTestInstance();
    onClick = vi.fn<(cmd: string) => void>();
  });

  afterEach(() => {
    act(() => root.unmount());
    magid.dispose();
    container.remove();
    vi.useRealTimers();
  });

  const render = (data: CommandResponse) =>
    act(() => root.render(withMagid(magid, <CommandButton data={data} onClick={onClick} />)));

  function press(init: KeyboardEventInit, target: EventTarget = magid.host.keyTarget): KeyboardEvent {
    const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init });
    act(() => { target.dispatchEvent(e); });
    return e;
  }

  const button = () => container.querySelector('button');

  it('picks the choice with its hotkey', () => {
    render(command());
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).toHaveBeenCalledWith('north');
  });

  it('picks the choice with its second hotkey', () => {
    render(command());
    press({ key: 'ArrowUp', code: 'ArrowUp' });
    expect(onClick).toHaveBeenCalledWith('north');
  });

  it('marks the key event as handled', () => {
    render(command());
    expect(press({ key: 'w', code: 'KeyW' }).defaultPrevented).toBe(true);
  });

  it('another key does not pick it', () => {
    render(command());
    press({ key: 's', code: 'KeyS' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('names its hotkeys in aria-keyshortcuts and its tooltip', () => {
    render(command());
    expect(button()?.getAttribute('aria-keyshortcuts')).toBe('W ArrowUp');
    expect(button()?.getAttribute('title')).toBe('Key: W or ArrowUp');
  });

  it('a choice without hotkeys has neither attribute', () => {
    render(command({ 'command-hotkeys': undefined }));
    expect(button()?.hasAttribute('aria-keyshortcuts')).toBe(false);
    expect(button()?.hasAttribute('title')).toBe(false);
  });

  it('a deferred choice takes its hotkey only once it is shown', () => {
    render(command({ 'command-defer': '500' }));
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).not.toHaveBeenCalled(); // precondition: still deferred

    act(() => { vi.advanceTimersByTime(500); });
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).toHaveBeenCalledWith('north');
  });

  it('does nothing while a request runs', () => {
    render(command());
    act(() => magid.store.setState({ isLoading: true }));
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does nothing when the shortcuts are switched off in Options', () => {
    magid.prefs.set(PREF_KEYS.SHORTCUTS, 'false');
    render(command());
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does nothing when the story hotkeys are switched off in Options', () => {
    magid.prefs.set(PREF_KEYS.STORY_HOTKEYS, 'false');
    render(command());
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does nothing while the player types in a field', () => {
    const input = document.createElement('input');
    (magid.host.keyTarget as HTMLElement).appendChild(input);
    render(command());
    press({ key: 'w', code: 'KeyW' }, input);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('stops listening once it is gone', () => {
    render(command());
    act(() => root.render(withMagid(magid, <div />)));
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("a story's M is handled before the client's M", () => {
    render(command({ 'command-hotkeys': [M] }));
    const e = press({ key: 'm', code: 'KeyM' });
    expect(onClick).toHaveBeenCalledWith('north');
    expect(e.defaultPrevented).toBe(true); // the client's shortcuts leave a handled event alone
  });

  it("Alt+M stays the client's", () => {
    render(command({ 'command-hotkeys': [{ ...M, alt: true }] }));
    press({ key: 'm', code: 'KeyM', altKey: true });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('of two choices with one hotkey, only one is picked', () => {
    act(() => root.render(withMagid(magid, <>
      <CommandButton data={command({ 'command-name': 'a' })} onClick={onClick} />
      <CommandButton data={command({ 'command-name': 'b' })} onClick={onClick} />
    </>)));
    press({ key: 'w', code: 'KeyW' });
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
