import { useState, useEffect, useRef } from 'react';
import { PREF_KEYS, shortcutsEnabled } from '../prefs/prefHelper';
import { useTheme } from '../ui/useTheme';
import { useDialogFocus } from '../ui/useDialogFocus';
import type { ThemePref } from '../ui/theme';
import { useMagidStore, useMountOptions, usePrefs, useUrlHistory } from '../store/magidStore';
import { storyAllowed } from '../embed/options';

const THEME_CHOICES: [ThemePref, string][] = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']];

interface Props {
  baseUrl: string;
  onBaseUrlChange: (url: string) => void;
  onClose: () => void;
  onMessage: (msg: string) => void;
  onOpenStats: () => void;
  focusOnUrl?: boolean;
}

export function OptionsModal({ baseUrl, onBaseUrlChange, onClose, onMessage, onOpenStats, focusOnUrl }: Props) {
  const xmlList        = useMagidStore((s) => s.xmlList);
  // the server's allowed-commands (can) and the caller's categories (mayUse) must both allow a control
  const canSelectStory = useMagidStore((s) => s.can('set-xml') && s.mayUse('choose-story'));
  const canShowStats   = useMagidStore((s) => s.can('server-stats') && s.mayUse('monitor'));
  const refreshXmlList = useMagidStore((s) => s.refreshXmlList);
  const selectStory    = useMagidStore((s) => s.selectStory);
  const beginStory     = useMagidStore((s) => s.beginStory);
  const hasSession     = useMagidStore((s) => !!s.sessionId);
  const prefs          = usePrefs();
  const urlHistory     = useUrlHistory();
  const mountOptions   = useMountOptions();
  // With closed or bound servers (config.json) the client's servers are fixed: there is no address to set here. With
  // closed stories, only the client's are listed.
  const serversFixed   = mountOptions.serverFreedom !== 'open';
  const offeredXmls    = (Array.isArray(xmlList) ? xmlList : []).filter((x) => storyAllowed(mountOptions, x.path));

  const [themePref, setThemePref] = useTheme();
  // focus inside, Tab trapped, Esc closes, focus back to the opener (magid-ui-kit.md §5.11)
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [serverAddr, setServerAddr]     = useState(() => prefs.get(PREF_KEYS.SERVER_ADDRESS, baseUrl));
  const [selectedXml, setSelectedXml]  = useState(() => {
    const saved = prefs.get(PREF_KEYS.STORY_XML);
    return saved && storyAllowed(mountOptions, saved) ? saved : '';
  });
  const [startupArm, setStartupArm]    = useState(() => prefs.getBoolean(PREF_KEYS.STARTUP_ARM_XML));
  const [ignoreTimelines, setIgnoreTimelines] = useState(() => prefs.getBoolean(PREF_KEYS.NARRATION_IGNORE_TIMELINES));
  const [ignoreTextTL, setIgnoreTextTL]       = useState(() => prefs.getBoolean(PREF_KEYS.NARRATION_IGNORE_TEXT_TL));
  const [ignoreMaximize, setIgnoreMaximize]   = useState(() => prefs.getBoolean(PREF_KEYS.VIEWPORT_IGNORE_MAXIMIZE));
  const [debugAlwaysAllowConnectivity, setDebugAlwaysAllowConnectivity] = useState(() => prefs.getBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY));
  const [shortcuts, setShortcuts]      = useState(() => shortcutsEnabled(prefs));
  const [storyHotkeys, setStoryHotkeys] = useState(() => prefs.get(PREF_KEYS.STORY_HOTKEYS, 'true') !== 'false');
  const [volume, setVolume]            = useState(() => {
    const raw = parseFloat(prefs.get(PREF_KEYS.MUSIC_VOLUME, ''));
    return isNaN(raw) ? 0.8 : raw;
  });
  const [refreshingXmls, setRefreshingXmls] = useState(false);
  const [armingXml, setArmingXml]           = useState(false);
  const [urlHistoryList]                    = useState(() => urlHistory.get());
  const urlInputRef = useRef<HTMLInputElement>(null);

  // Focus the URL input once on mount, if requested.
  useEffect(() => {
    if (focusOnUrl) urlInputRef.current?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRefreshXmls = async () => {
    setRefreshingXmls(true);
    await refreshXmlList();
    setRefreshingXmls(false);
  };

  const handleArmXml = async () => {
    if (!selectedXml) return;
    setArmingXml(true);
    try {
      const ok = await selectStory(selectedXml);
      if (!ok) {
        // Server rejected the XML (e.g. a parse error) — the resulting message/block
        // state is already surfaced by the store; stay open so the user can pick another.
        setArmingXml(false);
        return;
      }

      prefs.set(PREF_KEYS.STORY_XML, selectedXml);

      const entry = xmlList.find((x) => x.path === selectedXml);
      const fileName = selectedXml.split(/[\\/]/).pop() || selectedXml;
      const fullAddress = entry?.absolutePath || selectedXml;
      onMessage(`XML armed: ${entry?.name || fileName} (${fullAddress})`);
      onClose();
    } catch {
      onMessage('Failed to arm XML');
      setArmingXml(false);
    }
  };

  // ▶ Begin: connect if needed, arm the story and show it (the store's beginStory)
  const handleBegin = async () => {
    if (!selectedXml) return;
    setArmingXml(true);
    try {
      if (!await beginStory(selectedXml)) { setArmingXml(false); return; }
      const entry = xmlList.find((x) => x.path === selectedXml);
      onMessage(`Story begun: ${entry?.name || selectedXml.split(/[\\/]/).pop() || selectedXml}`);
      onClose();
    } catch {
      onMessage('Failed to begin the story');
      setArmingXml(false);
    }
  };

  const handleSave = () => {
    if (!serversFixed) prefs.set(PREF_KEYS.SERVER_ADDRESS, serverAddr);
    prefs.set(PREF_KEYS.STORY_XML, selectedXml);
    prefs.setBoolean(PREF_KEYS.STARTUP_ARM_XML, startupArm);
    prefs.setBoolean(PREF_KEYS.NARRATION_IGNORE_TIMELINES, ignoreTimelines);
    prefs.setBoolean(PREF_KEYS.NARRATION_IGNORE_TEXT_TL, ignoreTextTL);
    prefs.setBoolean(PREF_KEYS.VIEWPORT_IGNORE_MAXIMIZE, ignoreMaximize);
    prefs.setBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY, debugAlwaysAllowConnectivity);
    prefs.setBoolean(PREF_KEYS.SHORTCUTS, shortcuts);
    prefs.setBoolean(PREF_KEYS.STORY_HOTKEYS, storyHotkeys);
    prefs.setDouble(PREF_KEYS.MUSIC_VOLUME, volume);
    if (!serversFixed) onBaseUrlChange(serverAddr);
    onClose();
  };

  return (
    <div className="mg-backdrop mg-chrome" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="mg-modal" role="dialog" aria-modal="true" aria-labelledby="mg-opt-title">
        <div className="mg-modal__body">
          <h2 id="mg-opt-title" className="mg-modal__title">Options</h2>

          {!serversFixed && <label className="mg-field">
            <span className="mg-field__label">Server address</span>
            <input
              ref={urlInputRef}
              list="magid-url-history"
              type="text"
              value={serverAddr}
              onChange={(e) => setServerAddr(e.target.value)}
              className="mg-input mg-ghost"
              placeholder="http://localhost:8090"
            />
            <datalist id="magid-url-history">
              {urlHistoryList.map((u) => <option key={u} value={u} />)}
            </datalist>
          </label>}

          {/* the theme (magid-ui-kit.md §3.4): saved at once; Cancel doesn't revert it */}
          <fieldset className="mg-segmented" role="radiogroup" aria-label="Theme">
            <legend className="mg-field__label">Theme</legend>
            {THEME_CHOICES.map(([value, label]) => (
              <label key={value} className={themePref === value ? 'is-checked' : undefined}>
                <input type="radio" name="mg-theme" value={value} checked={themePref === value}
                       onChange={() => setThemePref(value)} /> {label}
              </label>
            ))}
          </fieldset>

          {canSelectStory && <>
          <div className="mg-field">
            <div className="mg-row" style={{ alignItems: 'center' }}>
              <label className="mg-field__label" htmlFor="mg-xml">Story XML</label>
              <button
                className="mg-btn mg-ghost mg-btn--icon mg-btn--neutral"
                onClick={handleRefreshXmls}
                disabled={refreshingXmls}
                title="Refresh XML list from server"
                aria-label="Refresh XML list from server"
              >
                {refreshingXmls ? '…' : '↻'}
              </button>
            </div>
            <select
              value={selectedXml}
              onChange={(e) => setSelectedXml(e.target.value)}
              id="mg-xml" className="mg-select mg-ghost"
            >
              <option value="">— none —</option>
              {offeredXmls.map((x) => (
                <option key={x.path} value={x.path}>
                  {x.name || x.path}
                </option>
              ))}
            </select>
            {/* Arm sets the story in the current session (it shows with the next scene); ▶ Begin connects if needed,
                arms it and starts it */}
            <div className="mg-row">
              <button
                onClick={handleArmXml}
                disabled={!selectedXml || armingXml || !hasSession}
                title={hasSession ? undefined : 'Not connected: ▶ Begin connects first'}
                className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
              >
                {armingXml ? 'Arming…' : 'Arm'}
              </button>
              <button
                onClick={handleBegin}
                disabled={!selectedXml || armingXml}
                className="mg-btn mg-btn--sm mg-ghost mg-btn--confirm"
              >
                ▶ Begin
              </button>
            </div>
            {!hasSession && <p className="mg-field__hint">Not connected: ▶ Begin connects first.</p>}
          </div>

          {selectedXml && (
            <p className="mg-field__hint">Active XML: {selectedXml}</p>
          )}

          <label className="mg-check">
            <input type="checkbox" checked={startupArm} onChange={(e) => setStartupArm(e.target.checked)} />
            Auto-load XML on startup
          </label>
          </>}
          <label className="mg-check">
            <input type="checkbox" checked={ignoreTimelines} onChange={(e) => setIgnoreTimelines(e.target.checked)} />
            Ignore narration timelines
          </label>
          <label className="mg-check">
            <input type="checkbox" checked={ignoreTextTL} onChange={(e) => setIgnoreTextTL(e.target.checked)} />
            Ignore text timelines (skip typewriter)
          </label>
          <label className="mg-check">
            <input type="checkbox" checked={ignoreMaximize} onChange={(e) => setIgnoreMaximize(e.target.checked)} />
            Ignore maximization requests
          </label>
          <label className="mg-check">
            <input type="checkbox" checked={shortcuts} onChange={(e) => setShortcuts(e.target.checked)} />
            Keyboard shortcuts (M: menu, O: Options)
          </label>
          <label className="mg-check">
            <input
              type="checkbox"
              checked={storyHotkeys}
              disabled={!shortcuts}
              onChange={(e) => setStoryHotkeys(e.target.checked)}
            />
            Story hotkeys: keys a story gives its choices
          </label>
          <label className="mg-check">
            <input
              type="checkbox"
              checked={debugAlwaysAllowConnectivity}
              onChange={(e) => setDebugAlwaysAllowConnectivity(e.target.checked)}
            />
            Debug mode: Always allow connectivity
          </label>

          <label className="mg-field">
            <span className="mg-field__label">Music volume ({Math.round(volume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="mg-slider"
            />
          </label>

          <div className="mg-modal__actions">
            {canShowStats && <button onClick={onOpenStats} className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral">Server Stats</button>}
            <button onClick={handleSave} className="mg-btn mg-btn--sm mg-ghost mg-btn--confirm">Save</button>
            <button onClick={onClose} className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral">Cancel</button>
          </div>

          <p className="mg-modal__footer">Magid React client {__APP_VERSION__} · client core {__CORE_VERSION__}</p>
        </div>
      </div>
    </div>
  );
}
