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
      <span className={`mg-corner mg-corner--${expanded ? 'in' : 'out'}`} aria-hidden="true">
        <span className="mg-corner__box" /><span className="mg-corner__line" />
      </span>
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
