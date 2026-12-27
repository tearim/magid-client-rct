import { useMagidStore } from '../store/magidStore';
import styles from './WelcomePage.module.css';
import { MagidLogo } from './MagidLogo';
import type { ServerEntry } from '../prefs/prefHelper';
import { serverTints } from '../ui/serverTints';
import { serversByName } from '../lib/servers';
import { ServerCard } from './ServerCard';

interface Props {
  /** Connects to the client's one server (`serversFixed`). */
  connectFunction: () => void;
  /** Asks for the address of a new server. */
  onAddServer: () => void;
  /** Shows what is known about a listed server. */
  onServerInfo: (server: ServerEntry) => void;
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

export function WelcomePage({ connectFunction, onAddServer, onServerInfo, connectDisabled, servers = [], connectTo,
                              serversFixed = false }: Props) {
  const serverName        = useMagidStore((s) => s.serverName);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon        = useMagidStore((s) => s.serverIcon);
  const tints             = serverTints(servers.map((server) => server.url));

  const card = (server: ServerEntry) => (
    <ServerCard key={server.url} server={server} tint={tints[servers.indexOf(server)]} connectDisabled={connectDisabled}
                onConnect={() => connectTo?.(server.url)}
                onInfo={serversFixed ? undefined : () => onServerInfo(server)} />
  );
  const addButton = (
    <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral" onClick={onAddServer}
            aria-haspopup="dialog" aria-label="add a new server">add</button>
  );
  const latest = serversFixed ? undefined : servers[0];

  return (
    <div className={`${styles.root} mg-chrome`}>
      <div className={`${styles.card} ${latest ? styles.wide : ''}`}>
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
            {latest ? <>Select a server to connect or {addButton} a new server.</> : <>To begin, {addButton} a server.</>}
          </p>
        )}

        {serversFixed && servers.length > 1 && (
          <ul className={styles.servers} aria-label="Servers">{servers.map(card)}</ul>
        )}

        {latest && <>
          <section className={`${styles.section} ${styles.latest}`} aria-labelledby="mg-servers-latest">
            <h2 id="mg-servers-latest" className={styles.sectionTitle}>Latest</h2>
            <ul className={styles.servers}>{card(latest)}</ul>
          </section>
          {/* the latest one is here as well, so that the alphabet has no gap */}
          <section className={styles.section} aria-labelledby="mg-servers-all">
            <h2 id="mg-servers-all" className={styles.sectionTitle}>All servers</h2>
            <ul className={styles.servers}>{serversByName(servers).map(card)}</ul>
          </section>
          <p className={styles.body}>or {addButton} a new server</p>
        </>}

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
