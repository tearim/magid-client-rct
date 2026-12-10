import { useMagidStore, useMountOptions, useUrlHistory } from '../store/magidStore';
import { storyAllowed } from '../embed/options';
import { serverTints } from '../ui/serverTints';
import styles from './ServerLobbyPage.module.css';
import { MagidLogo } from './MagidLogo';

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}

interface StoryCardProps {
  title: string;
  detail: string;
  onBegin: () => void;
  disabled: boolean;
}

// One story: its name and file; ▶ Begin shows on hover and keyboard focus (always on touch screens).
function StoryCard({ title, detail, onBegin, disabled }: StoryCardProps) {
  return (
    <li className={`mg-card mg-card--hover ${styles.story}`}>
      <span className={styles.storyName}>
        {title}
        <span className={styles.storyFile}>{detail}</span>
      </span>
      <span className={styles.actions}>
        <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--confirm" disabled={disabled}
                onClick={onBegin} aria-label={`Begin ${title}`}>▶ Begin</button>
      </span>
    </li>
  );
}

/**
 * The server lobby: who the server is, and the stories to begin there: the one the server starts with, the last five
 * played on it, then all it lists (the last two only where the player may choose a story). A new session waits here;
 * its first scene shows when the player begins the default story.
 *
 * With the client's stories closed (config.json, `client-stories`), it offers only those the server lists, and not
 * the default story, which may be another; where the player may not choose, the default story is all there is.
 */
export function ServerLobbyPage() {
  const baseUrl           = useMagidStore((s) => s.baseUrl);
  const serverName        = useMagidStore((s) => s.serverName);
  const serverVersion     = useMagidStore((s) => s.serverVersion);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon        = useMagidStore((s) => s.serverIcon);
  const xmlList           = useMagidStore((s) => s.xmlList);
  const isLoading         = useMagidStore((s) => s.isLoading);
  const canChoose         = useMagidStore((s) => s.can('set-xml') && s.mayUse('choose-story'));
  const beginStory        = useMagidStore((s) => s.beginStory);
  const urlHistory        = useUrlHistory();
  const mountOptions      = useMountOptions();
  const closedStories     = !!mountOptions.stories;

  const servers = urlHistory.entries();
  const here = servers.findIndex((server) => server.url === baseUrl);
  const tint = here >= 0 ? serverTints(servers.map((server) => server.url))[here] : undefined;
  const played = (here >= 0 ? servers[here].stories : []).filter((story) => storyAllowed(mountOptions, story.path));
  const stories = (Array.isArray(xmlList) ? xmlList : []).filter((story) => storyAllowed(mountOptions, story.path));
  const begin = (path?: string) => void beginStory(path);

  return (
    <div className={`${styles.root} mg-chrome`}>
      <div className={`mg-card ${tint !== undefined ? 'mg-tint' : ''} ${styles.card}`} data-cat={tint}>
        {serverIcon
          ? <img src={serverIcon} className={styles.icon} alt="" aria-hidden="true" />
          : <MagidLogo variant="plain" className={styles.logo} />}

        <div className={styles.nameRow}>
          <h1 className={styles.name}>{serverName ?? 'Magid Server'}</h1>
          {serverVersion && <span className="mg-badge">v{serverVersion}</span>}
        </div>

        {serverDescription && <p className={styles.description}>{serverDescription}</p>}
      </div>

      {!(closedStories && canChoose) && (
        <section className={styles.section} aria-labelledby="mg-lobby-start">
          <h2 id="mg-lobby-start" className={styles.sectionTitle}>Begin</h2>
          <ul className={styles.stories}>
            <StoryCard title="Default story" detail="the one the server starts with" onBegin={() => begin()} disabled={isLoading} />
          </ul>
        </section>
      )}

      {canChoose && played.length > 0 && (
        <section className={styles.section} aria-labelledby="mg-lobby-played">
          <h2 id="mg-lobby-played" className={styles.sectionTitle}>Last played</h2>
          <ul className={styles.stories}>
            {played.map((story) => (
              <StoryCard key={story.path} title={story.name || fileName(story.path)} detail={story.path}
                         onBegin={() => begin(story.path)} disabled={isLoading} />
            ))}
          </ul>
        </section>
      )}

      {canChoose && (
        <section className={styles.section} aria-labelledby="mg-lobby-all">
          <h2 id="mg-lobby-all" className={styles.sectionTitle}>
            {closedStories ? 'Stories' : 'All stories'} <span className={styles.storyCount}>{stories.length}</span>
          </h2>
          {stories.length > 0 ? (
            <ul className={styles.stories}>
              {stories.map((story) => (
                <StoryCard key={story.path} title={story.name || fileName(story.path)} detail={story.path}
                           onBegin={() => begin(story.path)} disabled={isLoading} />
              ))}
            </ul>
          ) : (
            <p className={styles.noStories}>
              {closedStories ? 'This server lists none of the stories offered here.' : 'This server lists no stories.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
