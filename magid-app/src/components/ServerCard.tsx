import styles from './WelcomePage.module.css';
import type { ServerEntry } from '../prefs/prefHelper';
import { serverLabel, hostOf } from '../lib/servers';

interface Props {
  server: ServerEntry;
  /** Its category hue (serverTints). */
  tint: number;
  connectDisabled?: boolean;
  onConnect: () => void;
  /** Shows what is known about the server; without it the card offers Connect only (the client's own servers). */
  onInfo?: () => void;
}

/**
 * One server of the client lobby: its name and address, and what can be done with it. The buttons show on hover and
 * keyboard focus, and always on touch screens (no hover-only controls).
 */
export function ServerCard({ server, tint, connectDisabled, onConnect, onInfo }: Props) {
  const label = serverLabel(server);
  return (
    <li className={`mg-card mg-card--hover mg-tint ${styles.server}`} data-cat={tint}>
      <span className={styles.serverName}>
        {label}
        {server.name && <span className={styles.serverHost}>@{hostOf(server.url)}</span>}
      </span>
      <span className={styles.actions}>
        <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                disabled={connectDisabled} onClick={onConnect} aria-label={`Connect to ${label}`}>Connect</button>
        {onInfo && <>
          <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                  onClick={onInfo} aria-haspopup="dialog" aria-label={`Info about ${label}`}>Info</button>
          {/* a placeholder: taking a server off the remembered list isn't built yet */}
          <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                  disabled title="Not available yet" aria-label={`Remove ${label} (not available yet)`}>Remove</button>
        </>}
      </span>
    </li>
  );
}
