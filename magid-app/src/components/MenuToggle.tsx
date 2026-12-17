import { useEffect, useRef, useState } from 'react';
import { PREF_KEYS } from '../prefs/prefHelper';
import { usePrefs } from '../store/magidStore';

const HINT_MS = 8000;

interface Props {
  expanded: boolean;
  status: 'online' | 'offline' | 'error';
  /** The id of the header's region it shows and hides. */
  controls: string;
  onToggle: () => void;
  /** Takes the focus when it appears: the toggle changes its place with the menu, and the focus goes with it. */
  takeFocus: boolean;
  /** Names the shortcut in the tooltip. */
  shortcuts: boolean;
}

/**
 * The menu toggle (magid-ui-kit.md §13): at the header's right edge, and alone over the story in reading mode, with the
 * status as a dot on it.
 */
export function MenuToggle({ expanded, status, controls, onToggle, takeFocus, shortcuts }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (takeFocus) button.current?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const label = expanded ? 'Hide menu' : 'Show menu';
  return (
    <button
      ref={button}
      type="button"
      className={`mg-btn mg-ghost mg-btn--icon mg-btn--neutral mg-menu-toggle${expanded ? '' : ' mg-menu-toggle--floating mg-chrome'}`}
      data-state={status}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-label={label}
      aria-description={!expanded && status !== 'online' ? `Status: ${status}` : undefined}
      aria-keyshortcuts={shortcuts ? 'M Alt+M' : undefined}
      title={shortcuts ? `${label} (M)` : label}
      onClick={onToggle}
    >
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        {expanded
          ? <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          : <g fill="currentColor" stroke="none"><circle cx="3" cy="8" r="1.5" /><circle cx="8" cy="8" r="1.5" /><circle cx="13" cy="8" r="1.5" /></g>}
      </svg>
    </button>
  );
}

/** "Menu is here", beside the floating toggle, the first time reading mode is entered, and never again. */
export function MenuHint() {
  const prefs = usePrefs();
  const [shown, setShown] = useState(() => !prefs.getBoolean(PREF_KEYS.MENU_HINT_SHOWN));
  useEffect(() => {
    if (!shown) return;
    prefs.setBoolean(PREF_KEYS.MENU_HINT_SHOWN, true);
    const timer = setTimeout(() => setShown(false), HINT_MS);
    return () => clearTimeout(timer);
  }, [shown, prefs]);

  if (!shown) return null;
  return (
    <button type="button" className="mg-menu-hint mg-chrome" onClick={() => setShown(false)}>
      <span role="status">Menu is here</span> <span aria-hidden="true">→</span>
    </button>
  );
}
