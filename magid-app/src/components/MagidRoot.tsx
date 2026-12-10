import { useCallback, useEffect, useRef, useState } from 'react';
import type { ParsedElement } from '@magiden/client-core';
import { MenuScene } from './MenuScene';
import { NarrationText } from './NarrationText';
import { ImageElement } from './MagidImage';
import { CommandButton } from './CommandButton';
import { VisualFade } from './VisualFade';
import { ResponsesContainer } from './ResponsesContainer';
import { useMagidCommand } from '../hooks/useMagidCommand';
import styles from './MagidRoot.module.css';

interface ElementProps {
  el: ParsedElement;
  onVisualComplete?: () => void;
  onNarrationComplete?: () => void;
}

// Standalone images take their turn among the narrations.
function isQueued(el: ParsedElement): el is Extract<ParsedElement, { type: 'narration' | 'image' }> {
  return el.type === 'narration' || el.type === 'image';
}

function getNarrationDeferMs(el: ParsedElement): number {
  if (!isQueued(el)) return 0;

  const deferMs = el.data.defer ? parseInt(el.data.defer, 10) : 0;
  return Number.isFinite(deferMs) ? deferMs : 0;
}

export function MagidElement({ el, onVisualComplete, onNarrationComplete }: ElementProps) {
  const sendCmd = useMagidCommand();

  switch (el.type) {
    case 'menu':      return <MenuScene data={el.data} />;
    case 'narration': return <NarrationText data={el.data} onComplete={onNarrationComplete} />;
    case 'image':     return <ImageElement data={el.data} onComplete={onNarrationComplete} />;
    case 'command':   return <CommandButton data={el.data} onClick={sendCmd} />;
    case 'visual':    return <VisualFade data={el.data} onComplete={onVisualComplete} />;
    case 'responses': return <ResponsesContainer elements={el.elements} />;
    case 'detached':  return null; // spliced into a menu's description by the store; nothing to render standalone
    default:          return null;
  }
}

interface Props {
  elements: ParsedElement[];
  onVisualComplete?: () => void;
  // A command is running: the scene stays on screen until the answer replaces it (no blank pane between scenes); its
  // buttons are disabled meanwhile (CommandButton), dimmed only when the answer takes a while (index.css).
  busy?: boolean;
}

export function MagidRoot({ elements, onVisualComplete, busy = false }: Props) {
  const [visibleNarrationCount, setVisibleNarrationCount] = useState(1);
  const prevElementsRef = useRef(elements);

  useEffect(() => {
    if (prevElementsRef.current === elements) return;
    prevElementsRef.current = elements;
    setVisibleNarrationCount(1);
  }, [elements]);

  const handleNarrationComplete = useCallback(() => {
    setVisibleNarrationCount((count) => count + 1);
  }, []);

  // Each element's turn among those revealed one after another (-1: not one of them, it shows at once).
  const turns: number[] = [];
  for (const el of elements) turns.push(isQueued(el) && getNarrationDeferMs(el) === 0 ? turns.filter((t) => t >= 0).length : -1);

  return (
      <div
          className={`magid-response-pane ${styles.responsePane}${busy ? ' magid-pending' : ''}`}
          aria-busy={busy || undefined}
      >
        {elements.map((el, i) => {
          if (!isQueued(el)) {
            return (
                <MagidElement
                    key={i}
                    el={el}
                    onVisualComplete={onVisualComplete}
                />
            );
          }

          const deferMs = getNarrationDeferMs(el);

          if (deferMs > 0) {
            return (
                <MagidElement
                    key={i}
                    el={el}
                    onVisualComplete={onVisualComplete}
                />
            );
          }

          const currentQueuedNarrationIndex = turns[i];

          if (currentQueuedNarrationIndex >= visibleNarrationCount) {
            return null;
          }

          const isActiveNarration =
              currentQueuedNarrationIndex === visibleNarrationCount - 1;

          return (
              <MagidElement
                  key={i}
                  el={el}
                  onVisualComplete={onVisualComplete}
                  onNarrationComplete={isActiveNarration ? handleNarrationComplete : undefined}
              />
          );
        })}
      </div>
  );
}