import { useState, useEffect, useCallback, useRef } from 'react';
import { MagidRoot } from './components/MagidRoot';
import { sceneKey } from './lib/sceneKey';
import { WelcomePage } from './components/WelcomePage';
import { ServerLobbyPage } from './components/ServerLobbyPage';
import { OptionsModal } from './components/OptionsModal';
import { ServerStatsDashboard } from './components/ServerStatsDashboard';
import { ToastContainer } from './components/ToastContainer';
import {
  useClientConfig, useMagidStore, useMagidStoreApi, useMountOptions, usePrefs, useUrlHistory,
} from './store/magidStore';
import { useImpliedClasses } from './hooks/useImpliedClasses';
import { PREF_KEYS } from './prefs/prefHelper';
import { DEFAULT_SERVER, normalizeServer, serverAllowed, storyAllowed } from './embed/options';
import styles from './App.module.css';

export default function App() {
  const { elements, isLoading, baseUrl, setBaseUrl, sendCommand, selectStory, resetStory, can, mayUse, connected,
          menuClass, sessionId, endSession, serverConnected, connectivityBlockedError, serverName, lobby,
          enterLobby, refreshXmlList } = useMagidStore();

  const impliedMenuClass = useImpliedClasses(menuClass);
  const prefs = usePrefs();
  const urlHistory = useUrlHistory();
  const clientConfig = useClientConfig();
  const storeApi = useMagidStoreApi();
  const mountOptions = useMountOptions();
  const { chrome, baseUrl: mountBaseUrl, story, serverFreedom } = mountOptions;

  const debugAlwaysAllowConnectivity = prefs.getBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY);
  const connectDisabled = !!connectivityBlockedError && !debugAlwaysAllowConnectivity;


  const [showOptions, setShowOptions]        = useState(false);
  const [showStats, setShowStats]            = useState(false);
  const [focusOnUrl, setFocusOnUrl]          = useState(false);
  const [confirmEndSession, setConfirmEndSession] = useState(false);
  const [statusMsg, setStatusMsg]       = useState('');
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showMessage = useCallback((text: string, durationMs = 5000) => {
    setStatusMsg(text);
    clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => setStatusMsg(''), durationMs);
  }, []);

  // Startup sequence
  useEffect(() => {
    if (chrome === 'story') {
      // The operator chose server and story (mount options); a stored session resumes where the player left off, and
      // only a new session (none stored, or the stored one expired) loads the story. A server that doesn't let the
      // player choose (a story-bound one) already started its one story: asking for it would only be refused.
      setBaseUrl(mountBaseUrl ?? DEFAULT_SERVER);
      const startStory = async () => {
        const storedSession = storeApi.getState().sessionId;
        await sendCommand('');
        const state = storeApi.getState();
        const newSession = !storedSession || state.sessionId !== storedSession;
        const mayChoose = state.can('set-xml') && state.mayUse('choose-story');
        if (story && newSession && mayChoose && await selectStory(story)) await sendCommand('');
      };
      void startStory();
      return;
    }

    // A server the app was mounted with (the page link's magidServer) wins over the saved one and is saved, so the
    // options show it and the next visit without the parameter keeps it.
    // With closed servers, a saved server outside the pool gives way to the pool's first.
    if (mountBaseUrl) prefs.set(PREF_KEYS.SERVER_ADDRESS, mountBaseUrl);
    const savedUrl = prefs.get(PREF_KEYS.SERVER_ADDRESS, DEFAULT_SERVER);
    setBaseUrl(serverAllowed(mountOptions, savedUrl) ? savedUrl : mountOptions.servers[0]);

    async function startup() {
      // After End session the client opens no session by itself: the welcome page waits for Connect.
      if (prefs.getBoolean(PREF_KEYS.SESSION_ENDED)) return;
      const armXml    = prefs.getBoolean(PREF_KEYS.STARTUP_ARM_XML);
      const storyXml  = prefs.get(PREF_KEYS.STORY_XML);
      const arming    = armXml && !!storyXml && storyAllowed(mountOptions, storyXml);
      // A client bound to its server, or with closed stories, opens a new session on the server lobby: the story
      // the server starts with may not be one the player is offered. A stored session resumes where it was.
      if ((serverFreedom === 'bound' || mountOptions.stories) && !arming && !storeApi.getState().sessionId) {
        enterLobby();
      }
      if (arming) {
        await sendCommand('');
        if (!await selectStory(storyXml)) showMessage('Failed to load saved XML');
      }

      void sendCommand('');
    }

    void startup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show server errors in the status bar, each as it arrives
  useEffect(() => storeApi.subscribe((state, previous) => {
    if (state.error && state.error !== previous.error) showMessage(state.error);
  }), [storeApi, showMessage]);

  // Save the URL to history the first time a session is established, with the server's name once it is known.
  useEffect(() => {
    if (sessionId) urlHistory.add(baseUrl);
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sessionId && serverName) urlHistory.setName(baseUrl, serverName);
  }, [sessionId, serverName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Connect: without a session, a new one opens on the server lobby, where the player picks the story (the server's
  // first scene waits behind it); with one, the current scene is fetched again.
  const connect = () => {
    prefs.setBoolean(PREF_KEYS.SESSION_ENDED, false);
    if (!storeApi.getState().sessionId) enterLobby();
    void sendCommand('');
  };

  const handleConnect = () => {
    if (!baseUrl) handleOptions(true);
    else connect();
  };

  // A remembered server (welcome page): connect to it.
  const handleConnectTo = (url: string) => {
    if (!setBaseUrl(url)) return;
    prefs.set(PREF_KEYS.SERVER_ADDRESS, url);
    connect();
  };

  const handleResetServer = async () => {
    await resetStory();
    await sendCommand('');
  };

  // What the header offers follows the screen. Restart story and Refresh act on the story on screen; on the server
  // lobby there is none (▶ Begin starts one), and Connect has nothing left to do there either. A scene being fetched
  // counts as on screen, so the buttons don't blink between scenes.
  const lobbyShown = serverConnected && (lobby || (elements.length === 0 && !isLoading));
  const storyShown = !lobby && (elements.length > 0 || (isLoading && !!sessionId));

  // Ending the session from the server lobby ends no story: to the player it is leaving the server.
  const endSessionLabel = lobbyShown ? 'Disconnect' : 'End session';

  // The welcome page's servers: those connected to before; with closed or bound servers the client's own, each with
  // the name its session announced, if it has been visited.
  const welcomeServers = () => {
    const visited = urlHistory.entries();
    if (serverFreedom === 'open') return visited;
    return mountOptions.servers.map((url) =>
      visited.find((entry) => normalizeServer(entry.url) === url) ?? { url, stories: [] });
  };

  const handleBaseUrlChange = (url: string) => {
    setBaseUrl(url);
  };

  const handleOptions = (_focusOnUrl?: boolean) => {
    if ( _focusOnUrl) {
      setFocusOnUrl(true);
    } else {
      setFocusOnUrl(false);
    }
    setShowOptions(true);
  };

  if (chrome === 'story') {
    return (
      <div className={styles.shell}>
        {connectivityBlockedError && !debugAlwaysAllowConnectivity && (
          <div className={styles.blockedBanner} role="alert">
            <strong>[{connectivityBlockedError.code}]</strong> {connectivityBlockedError.message}
          </div>
        )}
        <main className={[styles.main, impliedMenuClass].filter(Boolean).join(' ')}>
          {elements.length > 0
            ? <MagidRoot key={sceneKey(elements)} elements={elements} busy={isLoading} />
            : <div className={styles.storyStatus}>{statusMsg || (isLoading ? 'Loading…' : '')}</div>}
        </main>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <header className="mg-header mg-chrome">
        <button
          className="mg-btn mg-ghost mg-btn--neutral"
          onClick={() => handleOptions()}
          aria-haspopup="dialog"
        >
          <svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12"/></svg>
          Options
        </button>

        <span className="mg-status mg-header__status" data-state={connected ? 'online' : 'offline'} role="status">
          {connected ? 'Online' : 'Offline'}
        </span>
        {statusMsg && <span className={styles.statusMsg}>{statusMsg}</span>}
        {isLoading && <span className={styles.spinner} aria-label="Loading" />}

        <div className="mg-header__actions">
          {storyShown && can('reload-xml') && mayUse('restart') && (
            <button
              className="mg-btn mg-ghost mg-btn--warm"
              onClick={handleResetServer}
              disabled={isLoading}
              title="Load the story's file again and start it from the beginning"
            >
              <svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 3v10"/><path d="M12.5 3.5 6.5 8l6 4.5z"/></svg>
              Restart story
            </button>
          )}
          {clientConfig.showConnectButton && !lobbyShown && (
            <button
              className="mg-btn mg-ghost mg-btn--neutral"
              onClick={handleConnect}
              disabled={isLoading || connectDisabled}
              title={connectDisabled ? connectivityBlockedError?.message
                : sessionId ? 'Fetch the current scene again' : undefined}
            >
              {/* with a session it fetches the current scene again; without one it opens one (the server lobby) */}
              {sessionId
                ? <><svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.55"/><path d="M13 2.5v3h-3"/></svg>Refresh</>
                : <><svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2v3M10 2v3"/><path d="M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0z"/><path d="M8 11v3"/></svg>Connect</>}
            </button>
          )}
          {lobbyShown && sessionId && can('list-xmls') && can('set-xml') && mayUse('choose-story') && (
            <button
              className="mg-btn mg-ghost mg-btn--neutral"
              onClick={() => void refreshXmlList()}
              disabled={isLoading}
              title="Load the list of stories from the server again"
            >
              <svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.55"/><path d="M13 2.5v3h-3"/></svg>
              Refresh list
            </button>
          )}
          {sessionId && (
            confirmEndSession ? (
              <span className={styles.endSessionConfirm}>
                {endSessionLabel}?
                <button
                  className="mg-btn mg-btn--sm mg-ghost mg-btn--danger"
                  disabled={isLoading}
                  onClick={() => { setConfirmEndSession(false); void endSession(); }}
                >
                  Yes
                </button>
                <button
                  className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
                  onClick={() => setConfirmEndSession(false)}
                >
                  No
                </button>
              </span>
            ) : (
              <button
                className="mg-btn mg-ghost mg-btn--danger"
                disabled={isLoading}
                onClick={() => setConfirmEndSession(true)}
              >
                <svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v6"/><path d="M4.6 4.6a5 5 0 1 0 6.8 0"/></svg>
                {endSessionLabel}
              </button>
            )
          )}
        </div>
      </header>

      {connectivityBlockedError && !debugAlwaysAllowConnectivity && (
        <div className={styles.blockedBanner} role="alert">
          <strong>[{connectivityBlockedError.code}]</strong> {connectivityBlockedError.message}
        </div>
      )}

      <main className={[styles.main, !lobby && impliedMenuClass].filter(Boolean).join(' ')}>
        {lobby && serverConnected
          ? <ServerLobbyPage />
          : elements.length > 0
            ? <MagidRoot key={sceneKey(elements)} elements={elements} busy={isLoading} />
            : isLoading
              ? null
              : serverConnected
                ? <ServerLobbyPage />
                : <WelcomePage connectFunction={handleConnect} optionsFunction={() => handleOptions()} connectDisabled={connectDisabled}
                               servers={welcomeServers()} serversFixed={serverFreedom !== 'open'}
                               connectTo={handleConnectTo} />}
      </main>

      {showOptions && (
        <OptionsModal
          baseUrl={baseUrl}
          onBaseUrlChange={handleBaseUrlChange}
          onClose={() => setShowOptions(false)}
          onMessage={showMessage}
          onOpenStats={() => { setShowOptions(false); setShowStats(true); }}
          focusOnUrl={focusOnUrl}
        />
      )}

      {showStats && (
        <ServerStatsDashboard
          baseUrl={baseUrl}
          onClose={() => setShowStats(false)}
        />
      )}

      <ToastContainer />
    </div>
  );
}
