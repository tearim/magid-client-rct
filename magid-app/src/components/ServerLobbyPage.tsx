import { useMagidStore } from '../store/magidStore';
import styles from './ServerLobbyPage.module.css';
import { MagidLogo } from './MagidLogo';

interface Props {
  onConnect: () => void;
  connectDisabled?: boolean;
}

export function ServerLobbyPage({ onConnect, connectDisabled }: Props) {
  const sessionId        = useMagidStore((s) => s.sessionId);
  const serverName       = useMagidStore((s) => s.serverName);
  const serverVersion    = useMagidStore((s) => s.serverVersion);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon       = useMagidStore((s) => s.serverIcon);
  const xmlList          = useMagidStore((s) => s.xmlList);

  const storyCount = Array.isArray(xmlList) ? xmlList.length : 0;

  return (
    <div className={`${styles.root} mg-chrome`}>
      <div className={`mg-card ${styles.card}`}>

        {/* Icon / branding */}
        {serverIcon
          ? <img src={serverIcon} className={styles.icon} alt="" aria-hidden="true" />
          : <MagidLogo variant="plain" className={styles.logo} />}

        {/* Name + version */}
        <div className={styles.nameRow}>
          <h1 className={styles.name}>{serverName ?? 'Magid Server'}</h1>
          {serverVersion && <span className="mg-badge">v{serverVersion}</span>}
        </div>

        {/* Description */}
        {serverDescription && (
          <p className={styles.description}>{serverDescription}</p>
        )}

        <hr className={styles.divider} />

        {/* Story count */}
        {storyCount > 0 ? (
          <p className={styles.storyInfo}>
            <span className={styles.storyCount}>{storyCount}</span>
            {' '}{storyCount === 1 ? 'story' : 'stories'} available
          </p>
        ) : (
          <p className={styles.noStories}>
            This server unfortunately does not have any stories.
          </p>
        )}

        {/* Connect CTA — only when session is not active */}
        {!sessionId && (
          <button className="mg-btn mg-ghost mg-btn--neutral" onClick={onConnect} disabled={connectDisabled}>
            Connect
          </button>
        )}

        {/* Hint when session is already active */}
        {sessionId && storyCount > 0 && (
          <p className={styles.hint}>Open <strong>Options</strong> to select and arm a story.</p>
        )}
      </div>
    </div>
  );
}
