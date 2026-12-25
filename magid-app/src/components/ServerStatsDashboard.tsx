import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchServerStats, javaHashCode } from '../api/magidClient';
import type { ServerStats, ServerStatsSession } from '@magiden/client-core';
import { useMagidStore } from '../store/magidStore';
import styles from './ServerStatsDashboard.module.css';
import { MagidLogo } from './MagidLogo';
import { useDialogFocus } from '../ui/useDialogFocus';

const KNOWN_HEADER_KEYS = new Set([
  'session-count', 'session-max', 'session-ttl', 'session-short-ttl',
  'session-next-evict', 'session-next-evict-explanation',
]);

const KNOWN_SESSION_KEYS = new Set([
  'is-admin', 'uid-hash', 'file-path', 'is-short-lived',
  'command-count', 'file-request-count', 'last-active-time', 'last-active-time-explanation',
]);

const POLL_OPTIONS = [2, 5, 10, 30] as const;
type PollSeconds = typeof POLL_OPTIONS[number];

function fmtMs(ms: number): string {
  if (ms < 1_000) return `${ms}ms`;
  if (ms < 60_000) return `${Math.round(ms / 1_000)}s`;
  const m = Math.floor(ms / 60_000);
  const s = Math.floor((ms % 60_000) / 1_000);
  if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm ? `${h}h ${rm}m` : `${h}h`;
}

// a limit the server may withhold (-1)
function fmtLimit(ms: number): string {
  return ms < 0 ? '—' : fmtMs(ms);
}

function relTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 0) return `in ${fmtMs(-diff)}`;
  if (diff < 3_000) return 'just now';
  return `${fmtMs(diff)} ago`;
}

function capColorClass(ratio: number): string {
  if (ratio < 0.6) return styles.ok;
  if (ratio < 0.8) return styles.warn;
  if (ratio < 0.9) return styles.high;
  return styles.crit;
}

function hexHash(n: number): string {
  return (n >>> 0).toString(16).padStart(8, '0').toUpperCase();
}

function fileName(p: string): string {
  return p.replace(/\\/g, '/').split('/').pop() ?? p;
}

function extraEntries(obj: Record<string, unknown>, known: Set<string>): [string, unknown][] {
  return Object.entries(obj).filter(([k]) => !known.has(k));
}

function renderVal(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

interface Props {
  baseUrl: string;
  onClose: () => void;
}

export function ServerStatsDashboard({ baseUrl, onClose }: Props) {
  const sessionId  = useMagidStore((s) => s.sessionId);
  const endSession = useMagidStore((s) => s.endSession);
  const myHash     = sessionId !== null ? javaHashCode(sessionId) : null;
  const [stats, setStats]             = useState<ServerStats | null>(null);
  const [error, setError]             = useState<string | null>(null);
  const [updatedAt, setUpdatedAt]     = useState<Date | null>(null);
  const [pollSecs, setPollSecs]       = useState<PollSeconds>(5);
  const [fetching, setFetching]       = useState(true);  // the dashboard opens fetching

  // The stats arrive (or fail) later: nothing here changes state before the server answered.
  const load = useCallback(() => fetchServerStats(baseUrl, sessionId ?? undefined).then(
    (data) => {
      setStats(data);
      setError(null);
      setUpdatedAt(new Date());
    },
    (e: unknown) => setError(e instanceof Error ? e.message : 'Request failed'),
  ).finally(() => setFetching(false)), [baseUrl, sessionId]);

  const doFetch = useCallback(() => {
    setFetching(true);
    return load();
  }, [load]);

  // Fetch on mount and whenever baseUrl/sessionId changes
  useEffect(() => { void load(); }, [load]);

  // Polling
  useEffect(() => {
    const id = window.setInterval(() => void doFetch(), pollSecs * 1_000);
    return () => window.clearInterval(id);
  }, [doFetch, pollSecs]);

  // a dialog: focus inside, Tab trapped, Esc closes, focus back to the opener (magid-ui-kit.md §5.11)
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);

  // Extra dynamic columns derived from all sessions
  const extraSessionKeys: string[] = stats
    ? Array.from(stats.sessions.reduce((acc, s) => {
        for (const k of Object.keys(s)) {
          if (!KNOWN_SESSION_KEYS.has(k)) acc.add(k);
        }
        return acc;
      }, new Set<string>()))
    : [];

  const h = stats?.header;
  // Below moderator the server withholds the limits: -1, and 0 for the next eviction (StorySessionManager.getStats).
  const hasMax = !!h && h['session-max'] > 0;
  const capacity = h && hasMax ? h['session-count'] / h['session-max'] : 0;
  const hasEvict = !!h && h['session-next-evict'] > 0;

  return (
    <div ref={dialogRef} className={`${styles.overlay} mg-chrome`} role="dialog" aria-modal="true" aria-label="Server stats">
      {/* Top bar */}
      <div className={styles.topbar}>
        <MagidLogo variant="plain" className={styles.titleIcon} />
        <h1 className={styles.title}>Server Stats</h1>
        {fetching && <span className={styles.pulse} title="Refreshing…" />}
        <div className={styles.pollGroup}>
          {POLL_OPTIONS.map((s) => (
            <button
              key={s}
              className={`${styles.pollBtn} ${pollSecs === s ? styles.pollBtnActive : ''}`}
              onClick={() => setPollSecs(s)}
            >
              {s}s
            </button>
          ))}
        </div>
        <button className={styles.refreshBtn} onClick={() => void doFetch()} disabled={fetching} title="Refresh now">
          ↻
        </button>
        <button className={styles.closeBtn} onClick={onClose} title="Close">✕</button>
      </div>

      {/* Scrollable content */}
      <div className={styles.content}>
        {error && <div className={styles.errorBanner}>{error}</div>}

        {h && (
          <>
            {/* Stat cards */}
            <div className={styles.cards}>
              <div className={styles.card}>
                <div className={styles.cardLabel}>Sessions</div>
                <div className={`${styles.cardValue} ${hasMax ? capColorClass(capacity) : ''}`}>
                  {h['session-count']}{hasMax && <span className={styles.cardOf}> / {h['session-max']}</span>}
                </div>
                {hasMax ? <>
                  <div className={styles.capBar}>
                    <div
                      className={`${styles.capFill} ${capColorClass(capacity)}`}
                      style={{ width: `${Math.min(capacity * 100, 100).toFixed(1)}%` }}
                    />
                  </div>
                  <div className={styles.cardSub}>{(capacity * 100).toFixed(0)}% capacity</div>
                </> : <div className={styles.cardSub}>limit shown to moderators</div>}
              </div>

              <div className={styles.card}>
                <div className={styles.cardLabel}>Session TTL</div>
                <div className={styles.cardValue}>{fmtLimit(h['session-ttl'])}</div>
                <div className={styles.cardSub}>{h['session-ttl'] < 0 ? 'shown to moderators' : 'idle timeout'}</div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardLabel}>Short-lived TTL</div>
                <div className={styles.cardValue}>{fmtLimit(h['session-short-ttl'])}</div>
                <div className={styles.cardSub}>{h['session-short-ttl'] < 0 ? 'shown to moderators' : 'for unauthenticated'}</div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardLabel}>Next Eviction</div>
                <div className={styles.cardValue}>{hasEvict ? relTime(h['session-next-evict']) : '—'}</div>
                <div className={styles.cardSub} title={hasEvict ? h['session-next-evict-explanation'] : undefined}>
                  {hasEvict ? new Date(h['session-next-evict']).toLocaleTimeString()
                    : hasMax ? 'none scheduled' : 'shown to moderators'}
                </div>
              </div>
            </div>

            {/* Extra header fields */}
            {extraEntries(h as Record<string, unknown>, KNOWN_HEADER_KEYS).length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionTitle}>Additional server info</div>
                <div className={styles.kvGrid}>
                  {extraEntries(h as Record<string, unknown>, KNOWN_HEADER_KEYS).map(([k, v]) => (
                    <div key={k} className={styles.kvRow}>
                      <span className={styles.kvKey}>{k}</span>
                      <span className={styles.kvVal}>{renderVal(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Sessions table */}
        {stats && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>
              Sessions
              <span className={styles.sectionCount}>{stats.sessions.length}</span>
            </div>
            {stats.sessions.length === 0 ? (
              <div className={styles.empty}>No active sessions</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table} role="table">
                  <thead>
                    <tr>
                      <th>UID</th>
                      <th>Story file</th>
                      <th>Role</th>
                      <th>Type</th>
                      <th>Commands</th>
                      <th>File reqs</th>
                      <th>Last active</th>
                      {extraSessionKeys.map((k) => <th key={k}>{k}</th>)}
                      <th><span className={styles.visuallyHidden}>Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.sessions.map((s, i) => (
                      <SessionRow
                        key={i}
                        session={s}
                        extraKeys={extraSessionKeys}
                        isMine={myHash !== null && s['uid-hash'] === myHash}
                        onEndSession={async () => { await endSession(); onClose(); }}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        {updatedAt && (
          <div className={styles.footer}>
            Last updated: {updatedAt.toLocaleTimeString()}
          </div>
        )}
      </div>
    </div>
  );
}

interface SessionRowProps {
  session: ServerStatsSession;
  extraKeys: string[];
  isMine: boolean;
  onEndSession: () => Promise<void>;
}

function SessionRow({ session: s, extraKeys, isMine, onEndSession }: SessionRowProps) {
  const [confirming, setConfirming] = useState(false);
  const [ending, setEnding]         = useState(false);

  const handleEnd = async () => {
    setEnding(true);
    await onEndSession();
    setEnding(false);
    setConfirming(false);
  };

  return (
    <tr role="row" className={isMine ? styles.myRow : undefined}>
      <td role="cell" data-label="UID">
        <span className={styles.hashChip} title={String(s['uid-hash'])}>
          {hexHash(s['uid-hash'])}
        </span>
        {isMine && <span className={styles.meBadge}>you</span>}
      </td>
      <td role="cell" data-label="Story file">
        <span className={styles.filepath} title={s['file-path']}>
          {fileName(s['file-path'])}
        </span>
      </td>
      <td role="cell" data-label="Role">
        {s['is-admin']
          ? <span className="mg-badge" data-role="admin">Admin</span>
          : <span className="mg-badge" data-role="player">User</span>}
      </td>
      <td role="cell" data-label="Type">
        {s['is-short-lived']
          ? <span className={`${styles.badge} ${styles.badgeShort}`}>Short</span>
          : <span className={styles.muted}>Standard</span>}
      </td>
      <td role="cell" className={styles.num} data-label="Commands">{s['command-count']}</td>
      <td role="cell" className={styles.num} data-label="File reqs">{s['file-request-count']}</td>
      <td role="cell" data-label="Last active">
        <span title={new Date(s['last-active-time']).toLocaleString()}>
          {relTime(s['last-active-time'])}
        </span>
      </td>
      {extraKeys.map((k) => (
        <td role="cell" key={k} data-label={k}>{renderVal(s[k])}</td>
      ))}
      <td role="cell" className={styles.actionCell}>
        {isMine && (
          confirming ? (
            <span className={styles.confirmInline}>
              End session?
              <button className={styles.confirmYes} onClick={handleEnd} disabled={ending}>
                {ending ? '…' : 'Yes'}
              </button>
              <button className={styles.confirmNo} onClick={() => setConfirming(false)} disabled={ending}>
                No
              </button>
            </span>
          ) : (
            <button className={styles.endSessionBtn} onClick={() => setConfirming(true)}>
              End session
            </button>
          )
        )}
      </td>
    </tr>
  );
}
