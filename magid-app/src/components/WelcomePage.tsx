import { useMagidStore } from '../store/magidStore';
import styles from './WelcomePage.module.css';
import { MagidLogo } from './MagidLogo';
import type { ServerEntry } from '../prefs/prefHelper';

interface Props {
  connectFunction: () => void;
  optionsFunction: () => void;
  connectDisabled?: boolean;
  /** Servers connected to before, newest first. */
  servers?: ServerEntry[];
  /** Connects to a remembered server; with `story`, arms that story again. */
  connectTo?: (url: string, story?: string) => void;
}

// "host:port" of an absolute address; a relative one (a proxy path such as /magid) as it is
function hostOf(url: string): string {
  try {
    return /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? new URL(url).host : url;
  } catch {
    return url;
  }
}

export function WelcomePage({ connectFunction, optionsFunction, connectDisabled, servers = [], connectTo }: Props) {
  const serverName        = useMagidStore((s) => s.serverName);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon        = useMagidStore((s) => s.serverIcon);

  return (
    <div className={`${styles.root} mg-chrome`}>
      <div className={styles.card}>
        {serverIcon
          ? <img src={serverIcon} className={styles.serverIcon} alt="" aria-hidden="true" />
          : <MagidLogo className={styles.logo} />}

        <h1 className={styles.title}>
          {serverName ?? 'Welcome to the Magid Client'}
        </h1>

        {serverDescription && (
          <p className={styles.body}>{serverDescription}</p>
        )}

        <p className={styles.body}>
          Press <button
            type="button"
            className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
            onClick={connectFunction}
            disabled={connectDisabled}
          >Connect</button> to connect to a Magid server.
          Press <button
            type="button"
            className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
            onClick={optionsFunction}
          >Options</button> if you need to set the server address.
        </p>

        {servers.length > 0 && connectTo && (
          <ul className={styles.servers} aria-label="Servers you connected to before">
            {servers.map(({ url, name, story }) => (
              <li key={url} className={`mg-card ${styles.server}`}>
                <span className={styles.serverName}>
                  {name ?? hostOf(url)}
                  {name && <span className={styles.serverHost}>@{hostOf(url)}</span>}
                </span>
                {/* shown on hover and keyboard focus; always on touch screens (magid-ui-kit.md: no hover-only controls) */}
                <span className={styles.serverActions}>
                  <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                          disabled={connectDisabled} onClick={() => connectTo(url)}
                          aria-label={`Connect to ${name ?? hostOf(url)}`}>Connect</button>
                  {story && (
                    <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--confirm"
                            disabled={connectDisabled} onClick={() => connectTo(url, story)}
                            title={story} aria-label={`Connect to ${name ?? hostOf(url)} and reload ${story}`}>
                      Connect and reload last story
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        <p className={`mg-card mg-msg mg-msg--warning ${styles.warning}`}>
          <span className="mg-msg__icon" aria-hidden="true">⚠</span>
          Be careful with unknown servers — they can contain malicious content.
        </p>
      </div>
    </div>
  );
}
