import { useState, useEffect, useCallback, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MagidRoot } from './components/MagidRoot';
import { StoryErrorBoundary } from './components/StoryErrorBoundary';
import { WelcomePage } from './components/WelcomePage';
import { ServerLobbyPage } from './components/ServerLobbyPage';
import { AddServerModal } from './components/AddServerModal';
import { ServerInfoModal } from './components/ServerInfoModal';
import { OptionsModal } from './components/OptionsModal';
import { ServerStatsDashboard } from './components/ServerStatsDashboard';
import { MenuHint, MenuToggle } from './components/MenuToggle';
import { ToastContainer } from './components/ToastContainer';
import {
  useClientConfig, useMagidHost, useMagidStore, useMagidStoreApi, useMountOptions, usePrefs, useUrlHistory,
} from './store/magidStore';
import { useImpliedClasses } from './hooks/useImpliedClasses';
import { useShortcuts } from './hooks/useShortcuts';
import { PREF_KEYS, shortcutsEnabled, type ServerEntry } from './prefs/prefHelper';
import { DEFAULT_SERVER, normalizeServer, serverAllowed, storyAllowed } from './embed/options';
import styles from './App.module.css';

export default function App() {
  const { elements, sceneSerial, isLoading, baseUrl, setBaseUrl, sendCommand, beginStory, resetStory, can, mayUse, connected,
          menuClass, sessionId, endSession, serverConnected, connectivityBlockedError, serverName, lobby,
          opening, connect: openSession, beginLinkedStory, beginOperatorStory, refreshXmlList, menu, setMenu,
          addProblem } = useMagidStore();

  const impliedMenuClass = useImpliedClasses(menuClass);
  const prefs = usePrefs();
  const urlHistory = useUrlHistory();
  const clientConfig = useClientConfig();
  const storeApi = useMagidStoreApi();
  const mountOptions = useMountOptions();
  const { chrome, baseUrl: mountBaseUrl, story, serverFreedom, defaultServer, linkStory, reloaded } = mountOptions;
  const host = useMagidHost();
  const reading = chrome === 'full' && menu === 'reading';

  const debugAlwaysAllowConnectivity = prefs.getBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY);
  const connectDisabled = !!connectivityBlockedError && !debugAlwaysAllowConnectivity;


  const [showOptions, setShowOptions]        = useState(false);
  const [showStats, setShowStats]            = useState(false);
  const [addingServer, setAddingServer]      = useState(false);
  const [infoServer, setInfoServer]          = useState<ServerEntry | null>(null);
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
    // On a reload the link's story isn't begun again: the session, or its end, stays as the player left it.
    const stored = storeApi.getState().sessionId;
    const linked = reloaded && (stored || prefs.getBoolean(PREF_KEYS.SESSION_ENDED)) ? undefined : linkStory;

    if (chrome === 'story') {
      // The operator (or the link) chose server and story; a stored session resumes where the player left off, and
      // only a new session loads the story: with closed stories and none named, the first of them.
      const savedServer = mountOptions.mode === 'app' ? prefs.get(PREF_KEYS.SERVER_ADDRESS) : '';
      setBaseUrl(mountBaseUrl ?? mountOptions.servers[0] ?? defaultServer ?? (savedServer || DEFAULT_SERVER));
      void (async () => {
        if (linked && await beginLinkedStory(linked)) return;
        await beginOperatorStory(story ?? mountOptions.stories?.[0]);
      })();
      return;
    }

    // A server the app was mounted with (the page link's) wins over the saved one and is saved, so the options show it
    // and the next visit without the parameter keeps it.
    // With closed servers, a saved server outside the pool gives way to the pool's first.
    if (mountBaseUrl) prefs.set(PREF_KEYS.SERVER_ADDRESS, mountBaseUrl);
    const savedUrl = prefs.get(PREF_KEYS.SERVER_ADDRESS, defaultServer ?? DEFAULT_SERVER);
    setBaseUrl(serverAllowed(mountOptions, savedUrl) ? savedUrl : mountOptions.servers[0]);

    async function startup() {
      if (linked) {
        await beginLinkedStory(linked);
        return;
      }
      // A bound server always auto-connects; it has no welcome page to wait at.
      // After End session the client opens no session by itself: the welcome page waits for Connect.
      if (prefs.getBoolean(PREF_KEYS.SESSION_ENDED) && serverFreedom !== 'bound') return;
      const storyXml = prefs.get(PREF_KEYS.STORY_XML);
      if (prefs.getBoolean(PREF_KEYS.STARTUP_ARM_XML) && storyXml && storyAllowed(mountOptions, storyXml)) {
        if (stored) await sendCommand('');  // the stored session may be gone; this replaces it
        if (await beginStory(storyXml)) return;
        addProblem('Failed to load saved XML');
      }
      await openSession();
    }

    void startup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show server errors in the status bar, each as it arrives; where no status bar is on screen, as a notice.
  useEffect(() => storeApi.subscribe((state, previous) => {
    if (!state.error || state.error === previous.error) return;
    showMessage(state.error);
    if (chrome === 'story' ? state.elements.length > 0 : state.menu === 'reading') {
      state.addProblem(state.connected ? state.error : `Connection lost: ${state.error}`);
    }
  }), [storeApi, showMessage, chrome]);

  // Save the URL to history the first time a session is established, with the server's name once it is known.
  useEffect(() => {
    if (sessionId) urlHistory.add(baseUrl);
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sessionId && serverName) urlHistory.setName(baseUrl, serverName);
  }, [sessionId, serverName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Connect: opens a session (the store's connect); with one, the current scene is fetched again.
  const connect = () => {
    prefs.setBoolean(PREF_KEYS.SESSION_ENDED, false);
    void openSession();
  };

  const handleConnect = () => {
    if (!baseUrl) handleOptions(true);
    else connect();
  };

  // A server of the welcome page, remembered or just added: connect to it.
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
  const lobbyShown = serverConnected && !opening && (lobby || (elements.length === 0 && !isLoading));
  const storyShown = !lobby && (elements.length > 0 || ((isLoading || opening) && !!sessionId));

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

  // The menu (magid-ui-kit.md §13). The toggle moves between the header and the story's corner; when the focus was in
  // the part that goes, it stays with the toggle.
  const actionsId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const [toggleTakesFocus, setToggleTakesFocus] = useState(false);
  const [menuOpened, setMenuOpened] = useState(false);
  const changeMenu = (next: typeof menu) => {
    if (next === menu) return;
    const focused = (host.root.getRootNode() as Document | ShadowRoot).activeElement;
    setToggleTakesFocus(!!focused && (!!headerRef.current?.contains(focused) || focused.matches('.mg-menu-toggle')));
    setMenuOpened(next === 'expanded');
    setMenu(next);
  };
  const menuFixed = mountOptions.menus === 'always';
  const menuChanges = !menuFixed && chrome === 'full';
  useShortcuts({
    toggleMenu: menuChanges ? () => changeMenu(reading ? 'expanded' : 'reading') : undefined,
    collapseMenu: menuChanges ? () => changeMenu('reading') : undefined,
    openOptions: chrome === 'full' ? () => handleOptions() : undefined,
    dialogOpen: showOptions || showStats || addingServer || !!infoServer,
  });
  const shortcuts = shortcutsEnabled(prefs);
  const status = connectivityBlockedError ? 'error' : connected ? 'online' : 'offline';
  const toggle = !menuFixed && (
    <MenuToggle key={menu} expanded={!reading} status={status} controls={actionsId} takeFocus={toggleTakesFocus}
                shortcuts={shortcuts} onToggle={() => changeMenu(reading ? 'expanded' : 'reading')} />
  );

  // The story on screen, one mount per scene (sceneSerial: an update of the scene, an async input's, is no new scene
  // and keeps what is on screen, focus and typing included). An exception in it shows an error line in its place (keeping the header,
  // so the player can Refresh or End session) until a scene replaces it.
  const storyView = (
    <StoryErrorBoundary key={sceneSerial} onRetry={() => void sendCommand('')} busy={isLoading}
                        className={styles.storyStatus}>
      <MagidRoot elements={elements} busy={isLoading} />
    </StoryErrorBoundary>
  );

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
            ? storyView
            : <div className={styles.storyStatus}>{statusMsg || (isLoading ? 'Loading…' : '')}</div>}
        </main>
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <header ref={headerRef} className="mg-header mg-chrome" data-menu={reading ? 'reading' : 'expanded'}
              data-opened={menuOpened || undefined}>
        <div className="mg-header__group" id={actionsId}>
        <button
          className="mg-btn mg-ghost mg-btn--neutral"
          onClick={() => handleOptions()}
          aria-haspopup="dialog"
          aria-keyshortcuts={shortcuts ? 'O Alt+O' : undefined}
          title={shortcuts ? 'Options (O)' : undefined}
        >
          <svg className="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M2 4h6M11 4h3M2 12h3M8 12h6"/><circle cx="9.5" cy="4" r="1.5"/><circle cx="6.5" cy="12" r="1.5"/></svg>
          Options
        </button>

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
          {sessionId && serverFreedom !== 'bound' && (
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
        </div>
        <span className="mg-status mg-header__status" data-state={status} role="status">
          {status === 'error' ? 'Error' : connected ? 'Online' : 'Offline'}
        </span>
        {!reading && toggle}
      </header>
      {/* beside the shell, not in it: the container of the kit's container queries may hold fixed elements back */}
      {reading && toggle && createPortal(<>{toggle}<MenuHint /></>, host.root)}

      {connectivityBlockedError && !debugAlwaysAllowConnectivity && (
        <div className={styles.blockedBanner} role="alert">
          <strong>[{connectivityBlockedError.code}]</strong> {connectivityBlockedError.message}
        </div>
      )}

      <main className={[styles.main, reading && styles.mainReading, !lobby && impliedMenuClass].filter(Boolean).join(' ')}>
        {opening ? null : lobby && serverConnected
          ? <ServerLobbyPage />
          : elements.length > 0
            ? storyView
            : isLoading
              ? null
              : serverConnected
                ? <ServerLobbyPage />
                : <WelcomePage connectFunction={handleConnect} connectDisabled={connectDisabled}
                               onAddServer={() => setAddingServer(true)} onServerInfo={setInfoServer}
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

      {addingServer && (
        <AddServerModal connectDisabled={connectDisabled} onConnect={handleConnectTo}
                        onClose={() => setAddingServer(false)} />
      )}

      {infoServer && <ServerInfoModal server={infoServer} onClose={() => setInfoServer(null)} />}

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
