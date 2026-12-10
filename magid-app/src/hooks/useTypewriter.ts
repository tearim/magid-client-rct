import { useState, useEffect, useMemo } from 'react';
import { typingSchedule } from '@magiden/client-core';

interface TypewriterOptions {
  typeEachLetter?: boolean;
  typeEachWord?: boolean;
  typeElementMs?: number;
  animationResets?: number;
}

// Plays @magiden/client-core's typingSchedule (DCSTP_ offsets, typing by letter or word): returns the visible part of
// the clean (marker-free) text. A complete text equals resolveCleanText(raw), also when the timeline is skipped.
export function useTypewriter(raw: string, skip: boolean, options?: TypewriterOptions): string {
  // How much of which schedule is shown: a new schedule (another text, another speed) starts from nothing.
  const [shown, setShown] = useState<{ steps: unknown; length: number } | null>(null);
  const typeEachLetter = options?.typeEachLetter === true;
  const typeEachWord = options?.typeEachWord === true;
  const typeElementMs = Number.isFinite(options?.typeElementMs) ? Number(options?.typeElementMs) : 0;
  const { text, steps } = useMemo(
    () => typingSchedule(raw, { typeEachLetter, typeEachWord, typeElementMs }, skip),
    [raw, skip, typeEachLetter, typeEachWord, typeElementMs],
  );

  useEffect(() => {
    if (steps.length === 0) return;
    const timers = steps.map((step) => setTimeout(() => setShown({ steps, length: step.length }), step.at));
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [steps]);

  // Nothing to type: the whole text at once, without a blank first render (effects run after paint).
  if (steps.length === 0) return text;
  return shown?.steps === steps ? text.slice(0, shown.length) : '';
}
