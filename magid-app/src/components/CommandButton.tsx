import { useState, useEffect, useMemo, useRef } from 'react';
import { parseMagidCss, type CommandResponse } from '@magiden/client-core';
import { useMagidInstance, useMagidStore } from '../store/magidStore';
import { useImpliedClasses } from '../hooks/useImpliedClasses';
import { storyHotkeysEnabled } from '../prefs/prefHelper';
import { hotkeysAria, hotkeysOf, hotkeysTitle, matchesHotkey, mayPickChoice } from '../lib/hotkeys';

interface Props {
  data: CommandResponse;
  onClick: (cmd: string) => void;
  positionClass?: string;
}

export function CommandButton({ data, onClick, positionClass }: Props) {
  const { host, prefs, store } = useMagidInstance();
  const isLoading = useMagidStore((s) => s.isLoading);
  const deferMs = data['command-defer'] ? parseInt(data['command-defer'], 10) : 0;
  const [visible, setVisible] = useState(deferMs === 0);
  const commandClass = useImpliedClasses(data['command-class']);
  const hotkeys = useMemo(() => hotkeysOf(data), [data]);
  const reply = data['command-name'] ?? (data as unknown as Record<string, string>)['command-text'] ?? '';
  const pick = useRef(() => onClick(reply));
  useEffect(() => { pick.current = () => onClick(reply); });

  useEffect(() => {
    if (deferMs === 0) return;
    const t = setTimeout(() => setVisible(true), deferMs);
    return () => clearTimeout(t);
  }, [deferMs]);

  // The choice's hotkeys, while it is on screen. In the capture phase, so that they come before the client's own
  // letters (useShortcuts leaves a handled event alone). Options turns them off: Story hotkeys, or Keyboard shortcuts.
  useEffect(() => {
    if (!visible || hotkeys.length === 0) return;
    const onKey = (event: Event) => {
      const e = event as KeyboardEvent;
      if (!mayPickChoice(e) || !hotkeys.some((h) => matchesHotkey(e, h))) return;
      if (!storyHotkeysEnabled(prefs) || store.getState().isLoading) return;
      e.preventDefault();
      pick.current();
    };
    host.keyTarget.addEventListener('keydown', onKey, true);
    return () => host.keyTarget.removeEventListener('keydown', onKey, true);
  }, [visible, hotkeys, host, prefs, store]);

  if (!visible) return null;

  const classes = ['magid-common-button', commandClass, positionClass]
    .filter(Boolean)
    .join(' ');
  const style = data['command-css'] ? parseMagidCss(data['command-css']) : undefined;

  return (
    <button
      className={classes}
      style={style}
      disabled={isLoading}
      onClick={() => onClick(reply)}
      aria-label={data['command-description']}
      aria-keyshortcuts={hotkeysAria(hotkeys)}
      title={hotkeysTitle(hotkeys)}
    >
      {data['command-description']}
    </button>
  );
}
