import { useState, useEffect, useMemo, useRef } from 'react';
import {
  getConsequentalTypingConfig, parseMagidCss, prepareDisplayText, resolveCleanText, truncateHtml,
  type NarrationResponse,
} from '@magiden/client-core';
import { useTypewriter } from '../hooks/useTypewriter';
import { PREF_KEYS } from '../prefs/prefHelper';
import { renderWithBreaks, TypingStyle } from '../lib/renderText';
import { renderHtml } from '../lib/renderHtml';
import { useMagidHost, useMagidInstance, useMagidStore, usePrefs } from '../store/magidStore';
import { useImpliedClasses } from '../hooks/useImpliedClasses';
import { DetachedElement } from './DetachedElement';
import { MagidImage } from './MagidImage';
import { StreamText } from './StreamText';

interface Props {
  data: NarrationResponse;
  onComplete?: () => void;
}

export function NarrationText({ data, onComplete }: Props) {
  const rawText = data.narration ?? data.text ?? '';
  const deferMs = data.defer ? parseInt(data.defer, 10) : 0;
  const normalizedDeferMs = Number.isFinite(deferMs) ? deferMs : 0;
  const prefs = usePrefs();
  // A deferred text shows once its wait is over; another text, or another wait, waits again.
  const deferKey = `${normalizedDeferMs}:${rawText}`;
  const [waitedFor, setWaitedFor] = useState<string | null>(null);
  const visible = normalizedDeferMs === 0 || waitedFor === deferKey;
  const [skipTimelines, setSkipTimelines] = useState(() => prefs.getBoolean(PREF_KEYS.NARRATION_IGNORE_TEXT_TL));
  const completionReportedRef = useRef(false);
  const { keyTarget } = useMagidHost();
  const { typingTexts } = useMagidInstance();
  const className = useImpliedClasses(data.class);
  const htmlPolicy = useMagidStore((s) => s.htmlPolicy);
  const baseUrl = useMagidStore((s) => s.baseUrl);
  const fileRequestToken = useMagidStore((s) => s.fileRequestToken);
  // Detached elements (e.g. an <img> inside the text) go where their anchor is.
  const detached = data['detached-elements'];
  const anchors = useMemo(() => (detached ?? []).map((d) => d['text-anchor'] ?? ''), [detached]);
  // Tags and anchors are parsed once; the typewriter only sees the visible text, so they appear whole, never typed out.
  const { nodes, timeline } = useMemo(
    () => prepareDisplayText(rawText, htmlPolicy, { baseUrl, fileRequestToken, anchors }),
    [rawText, htmlPolicy, baseUrl, fileRequestToken, anchors],
  );

  useEffect(() => {
    completionReportedRef.current = false;

    if (normalizedDeferMs === 0) return;

    const t = setTimeout(() => setWaitedFor(deferKey), normalizedDeferMs);
    return () => clearTimeout(t);
  }, [deferKey, normalizedDeferMs]);

  useEffect(() => {
    // The window in the full app; the Magid area (while it has focus) when embedded.
    const handler = (e: Event) => {
      // an Esc that closes a dialog skips nothing
      const target = e.composedPath()[0];
      if (e.defaultPrevented || (target instanceof Element && target.closest('[role="dialog"]'))) return;
      if ((e as KeyboardEvent).key === 'Escape') setSkipTimelines(true);
    };
    keyTarget.addEventListener('keydown', handler);
    return () => keyTarget.removeEventListener('keydown', handler);
  }, [keyTarget]);


  const consequentalTypingConfig = getConsequentalTypingConfig(className);
  const displayed = useTypewriter(timeline, skipTimelines, consequentalTypingConfig);
  const cleanText = resolveCleanText(timeline);
  const typing = visible && displayed !== cleanText;
  // Known to the shortcuts (useShortcuts): Esc skips this text before it collapses the menu.
  useEffect(() => {
    if (!typing) return;
    const text = {};
    typingTexts.add(text);
    return () => { typingTexts.delete(text); };
  }, [typing, typingTexts]);
  const completed = normalizedDeferMs === 0 && visible && displayed === cleanText;

  useEffect(() => {
    if (!completed) return;
    if (completionReportedRef.current) return;

    completionReportedRef.current = true;
    onComplete?.();
  }, [completed, onComplete]);

  if (!visible) return null;

  const classes = ['magid-default-narration', className].filter(Boolean).join(' ');
  const style = data.css ? parseMagidCss(data.css) : undefined;


  let typingStyle = undefined;
  if ( consequentalTypingConfig.typeEachLetter ) {
    typingStyle = TypingStyle.byLetter;
  }
  if ( consequentalTypingConfig.typeEachLetter && className?.includes(("animate-independent") ) ) {
    typingStyle = TypingStyle.byLetterIsolating;
  }
  if ( consequentalTypingConfig.typeEachWord ) {
    typingStyle = TypingStyle.byWord;
  }
  if ( consequentalTypingConfig.typeEachWord && className?.includes(("animate-independent") ) ) {
    typingStyle = TypingStyle.byWordIsolating;
  }


  return (
      <div className={classes} style={style}>
        {/* `<show image="…">`: the narration's own image; its class and css stay on the narration. */}
        {data.image && <div className="magid-narration-image"><MagidImage data={{ image: data.image }} /></div>}
        {renderHtml(
          truncateHtml(nodes, displayed.length),
          (text, isLast) =>
            // The reveal effects (last letters/words) belong at the reveal edge; the isolating ones apply everywhere.
            isLast || typingStyle === TypingStyle.byLetterIsolating || typingStyle === TypingStyle.byWordIsolating
              ? renderWithBreaks(text, typingStyle, consequentalTypingConfig.animationResets)
              : renderWithBreaks(text),
          (anchor) => {
            const d = detached?.find((e) => e['text-anchor'] === anchor);
            return d && <DetachedElement data={d} />;
          },
          (id) => <StreamText id={id} />,
        )}
      </div>
  );
}
