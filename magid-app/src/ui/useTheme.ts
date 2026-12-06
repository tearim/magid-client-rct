import { useCallback, useEffect, useState } from 'react';
import { applyTheme, followSystemTheme, getThemePref, setThemePref, type ThemePref } from './theme';

/**
 * The theme preference for React (magid-ui-kit.md §3.3): `[pref, setPref]`. Setting it stores and applies it at
 * once; while mounted, "system" follows the OS.
 *
 * @author Mark-Marion Gondelman (Orchestration)
 * @author Code: Claude Code (agentic implementation)
 */
export function useTheme(): [ThemePref, (pref: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(getThemePref);

  useEffect(() => {
    applyTheme(pref);
    return followSystemTheme();
  }, [pref]);

  const choose = useCallback((next: ThemePref) => {
    setThemePref(next);
    setPref(next);
  }, []);

  return [pref, choose];
}
