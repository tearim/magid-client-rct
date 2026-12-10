import { useMagidStore } from '../store/magidStore';
import styles from './WelcomePage.module.css';
import { MagidLogo } from './MagidLogo';
import type { ServerEntry } from '../prefs/prefHelper';
import { serverTints } from '../ui/serverTints';

interface Props {
  connectFunction: () => void;
  optionsFunction: () => void;
  connectDisabled?: boolean;
  /** Servers connected to before, newest first; with `serversFixed`, the client's own. */
  servers?: ServerEntry[];
  /** Connects to a listed server (its stories are listed in the server lobby). */
  connectTo?: (url: string) => void;
  /**
   * The client's servers are closed or bound (config.json): `servers` are the only ones, there is no address to set
   * and no unknown server to warn about.
   */
  serversFixed?: boolean;
}

// "host:port" of an absolute address; a relative one (a proxy path such as /magid) as it is
function hostOf(url: string): string {
  try {
    return /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? new URL(url).host : url;
  } catch {
    return url;
  }
}

export function WelcomePage({ connectFunction, optionsFunction, connectDisabled, servers = [], connectTo,
                              serversFixed = false }: Props) {
  const serverName        = useMagidStore((s) => s.serverName);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon        = useMagidStore((s) => s.serverIcon);
  const tints             = serverTints(servers.map((server) => server.url));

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

        {serversFixed ? (
          servers.length > 1 ? <p className={styles.body}>Choose a server to connect to.</p> : (
            <p className={styles.body}>
              Press <button
                type="button"
                className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                onClick={connectFunction}
                disabled={connectDisabled}
              >Connect</button> to begin.
            </p>
          )
        ) : (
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
        )}

        {servers.length > (serversFixed ? 1 : 0) && connectTo && (
          <ul className={styles.servers} aria-label={serversFixed ? 'Servers' : 'Servers you connected to before'}>
            {servers.map(({ url, name }, i) => {
              const label = name ?? hostOf(url);
              return (
                <li key={url} className={`mg-card mg-card--hover mg-tint ${styles.server}`} data-cat={tints[i]}>
                  <span className={styles.serverName}>
                    {label}
                    {name && <span className={styles.serverHost}>@{hostOf(url)}</span>}
                  </span>
                  {/* shown on hover and keyboard focus; always on touch screens (no hover-only controls) */}
                  <span className={styles.actions}>
                    <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                            disabled={connectDisabled} onClick={() => connectTo(url)}
                            aria-label={`Connect to ${label}`}>Connect</button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {!serversFixed && (
          <p className={`mg-card mg-msg mg-msg--warning ${styles.warning}`}>
            <span className="mg-msg__icon" aria-hidden="true">⚠</span>
            Be careful with unknown servers — they can contain malicious content.
          </p>
        )}
      </div>
    </div>
  );
}
