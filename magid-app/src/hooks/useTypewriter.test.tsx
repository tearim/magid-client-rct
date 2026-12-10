import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useTypewriter } from './useTypewriter';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BY_LETTER = { typeEachLetter: true, typeElementMs: 10 };

function Typed({ raw, skip = false, typing = true }: { raw: string; skip?: boolean; typing?: boolean }) {
  return <p>{useTypewriter(raw, skip, typing ? BY_LETTER : undefined)}</p>;
}

describe('useTypewriter', () => {
  let container: HTMLElement;
  let root: Root;
  const shown = () => container.textContent;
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

  it('shows a text without typing at once', () => {
    act(() => root.render(<Typed raw="The inn is quiet." typing={false} />));

    expect(shown()).toBe('The inn is quiet.');
  });

  it('types a text letter by letter up to the whole text', () => {
    act(() => root.render(<Typed raw="Inn" />));
    expect(shown()).toBe('');

    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      pass(5);
      seen.add(shown()!);
    }

    expect(shown()).toBe('Inn');
    expect([...seen].filter(Boolean)).toEqual(['I', 'In', 'Inn']);
  });

  it('shows the parts of a timeline at their times', () => {
    act(() => root.render(<Typed raw="DCSTP_0@One. DCSTP_500@Two." typing={false} />));
    pass(0);
    expect(shown()).toBe('One. ');

    pass(500);
    expect(shown()).toBe('One. Two.');
  });

  it('shows the whole text at once when the timeline is skipped', () => {
    act(() => root.render(<Typed raw="DCSTP_0@One. DCSTP_500@Two." typing={false} />));
    pass(0);
    expect(shown(), 'precondition: the second part is still to come').toBe('One. ');

    act(() => root.render(<Typed raw="DCSTP_0@One. DCSTP_500@Two." typing={false} skip />));

    expect(shown()).toBe('One. Two.');
  });

  it('starts another text from nothing, with nothing of the text before it', () => {
    act(() => root.render(<Typed raw="Inn" />));
    pass(1000);
    expect(shown(), 'precondition: the first text is typed out').toBe('Inn');

    act(() => root.render(<Typed raw="Cellar" />));
    expect(shown()).toBe('');

    pass(15);
    expect('Cellar'.startsWith(shown()!) && shown() !== '').toBe(true);
    pass(1000);
    expect(shown()).toBe('Cellar');
  });
});
