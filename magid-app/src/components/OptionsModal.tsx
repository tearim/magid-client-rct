import { useState, useEffect, useRef } from 'react';
import { PREF_KEYS } from '../prefs/prefHelper';
import styles from './OptionsModal.module.css';
import { useTheme } from '../ui/useTheme';
import type { ThemePref } from '../ui/theme';
import { useMagidStore, usePrefs, useUrlHistory } from '../store/magidStore';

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
  const prefs          = usePrefs();
  const urlHistory     = useUrlHistory();

  const [themePref, setThemePref] = useTheme();
  const [serverAddr, setServerAddr]     = useState(() => prefs.get(PREF_KEYS.SERVER_ADDRESS, baseUrl));
  const [selectedXml, setSelectedXml]  = useState(() => prefs.get(PREF_KEYS.STORY_XML));
  const [startupArm, setStartupArm]    = useState(() => prefs.getBoolean(PREF_KEYS.STARTUP_ARM_XML));
  const [ignoreTimelines, setIgnoreTimelines] = useState(() => prefs.getBoolean(PREF_KEYS.NARRATION_IGNORE_TIMELINES));
  const [ignoreTextTL, setIgnoreTextTL]       = useState(() => prefs.getBoolean(PREF_KEYS.NARRATION_IGNORE_TEXT_TL));
  const [ignoreMaximize, setIgnoreMaximize]   = useState(() => prefs.getBoolean(PREF_KEYS.VIEWPORT_IGNORE_MAXIMIZE));
  const [debugAlwaysAllowConnectivity, setDebugAlwaysAllowConnectivity] = useState(() => prefs.getBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY));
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

  const handleSave = () => {
    prefs.set(PREF_KEYS.SERVER_ADDRESS, serverAddr);
    prefs.set(PREF_KEYS.STORY_XML, selectedXml);
    prefs.setBoolean(PREF_KEYS.STARTUP_ARM_XML, startupArm);
    prefs.setBoolean(PREF_KEYS.NARRATION_IGNORE_TIMELINES, ignoreTimelines);
    prefs.setBoolean(PREF_KEYS.NARRATION_IGNORE_TEXT_TL, ignoreTextTL);
    prefs.setBoolean(PREF_KEYS.VIEWPORT_IGNORE_MAXIMIZE, ignoreMaximize);
    prefs.setBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY, debugAlwaysAllowConnectivity);
    prefs.setDouble(PREF_KEYS.MUSIC_VOLUME, volume);
    onBaseUrlChange(serverAddr);
    onClose();
  };

  return (
    <div className={`${styles.backdrop} mg-chrome`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal} role="dialog" aria-label="Options">
        <h2 className={styles.title}>Options</h2>

        <label className={styles.field}>
          Server address
          <input
            ref={urlInputRef}
            list="magid-url-history"
            type="text"
            value={serverAddr}
            onChange={(e) => setServerAddr(e.target.value)}
            className={styles.input}
            placeholder="http://localhost:8090"
          />
          <datalist id="magid-url-history">
            {urlHistoryList.map((u) => <option key={u} value={u} />)}
          </datalist>
        </label>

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
        <label className={styles.field}>
          <span className={styles.xmlLabel}>
            Story XML
            <button
              className={styles.refreshBtn}
              onClick={handleRefreshXmls}
              disabled={refreshingXmls}
              title="Refresh XML list from server"
            >
              {refreshingXmls ? '…' : '↻'}
            </button>
          </span>
          <div className={styles.xmlRow}>
            <select
              value={selectedXml}
              onChange={(e) => setSelectedXml(e.target.value)}
              className={styles.input}
            >
              <option value="">— none —</option>
              {(Array.isArray(xmlList) ? xmlList : []).map((x) => (
                <option key={x.path} value={x.path}>
                  {x.name || x.path}
                </option>
              ))}
            </select>
            <button
              onClick={handleArmXml}
              disabled={!selectedXml || armingXml}
              className={styles.armBtn}
            >
              {armingXml ? 'Arming…' : 'Arm XML'}
            </button>
          </div>
        </label>

        {selectedXml && (
          <p className={styles.hint}>Active XML: {selectedXml}</p>
        )}

        <label className={styles.checkRow}>
          <input type="checkbox" checked={startupArm} onChange={(e) => setStartupArm(e.target.checked)} />
          Auto-load XML on startup
        </label>
        </>}
        <label className={styles.checkRow}>
          <input type="checkbox" checked={ignoreTimelines} onChange={(e) => setIgnoreTimelines(e.target.checked)} />
          Ignore narration timelines
        </label>
        <label className={styles.checkRow}>
          <input type="checkbox" checked={ignoreTextTL} onChange={(e) => setIgnoreTextTL(e.target.checked)} />
          Ignore text timelines (skip typewriter)
        </label>
        <label className={styles.checkRow}>
          <input type="checkbox" checked={ignoreMaximize} onChange={(e) => setIgnoreMaximize(e.target.checked)} />
          Ignore maximization requests
        </label>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={debugAlwaysAllowConnectivity}
            onChange={(e) => setDebugAlwaysAllowConnectivity(e.target.checked)}
          />
          Debug mode: Always allow connectivity
        </label>

        <label className={styles.field}>
          Music volume ({Math.round(volume * 100)}%)
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className={styles.slider}
          />
        </label>

        <div className={styles.actions}>
          {canShowStats && <button onClick={onOpenStats} className={styles.statsBtn}>Server Stats</button>}
          <button onClick={handleSave} className={styles.saveBtn}>Save</button>
          <button onClick={onClose} className={styles.cancelBtn}>Cancel</button>
        </div>

        <p className={styles.versions}>Magid React client {__APP_VERSION__} · client core {__CORE_VERSION__}</p>
      </div>
    </div>
  );
}
