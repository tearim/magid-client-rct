import { useState, useEffect, useCallback } from 'react';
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
import { DEFAULT_SERVER } from './embed/options';
import styles from './App.module.css';

export default function App() {
  const { elements, isLoading, error, baseUrl, setBaseUrl, sendCommand, selectStory, resetStory, can, mayUse, connected,
          menuClass, sessionId, endSession, serverConnected, connectivityBlockedError } = useMagidStore();

  const impliedMenuClass = useImpliedClasses(menuClass);
  const prefs = usePrefs();
  const urlHistory = useUrlHistory();
  const clientConfig = useClientConfig();
  const storeApi = useMagidStoreApi();
  const { chrome, baseUrl: mountBaseUrl, story } = useMountOptions();

  const debugAlwaysAllowConnectivity = prefs.getBoolean(PREF_KEYS.DEBUG_ALWAYS_ALLOW_CONNECTIVITY);
  const connectDisabled = !!connectivityBlockedError && !debugAlwaysAllowConnectivity;


  const [showOptions, setShowOptions]        = useState(false);
  const [showStats, setShowStats]            = useState(false);
  const [focusOnUrl, setFocusOnUrl]          = useState(false);
  const [confirmEndSession, setConfirmEndSession] = useState(false);
  const [statusMsg, setStatusMsg]       = useState('');
  const statusTimerRef = { current: 0 as ReturnType<typeof setTimeout> };

  const showMessage = useCallback((text: string, durationMs = 5000) => {
    setStatusMsg(text);
    clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => setStatusMsg(''), durationMs);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Startup sequence
  useEffect(() => {
    if (chrome === 'story') {
      // The operator chose server and story (mount options); a stored session resumes where the player left off, and
      // only a new session (none stored, or the stored one expired) loads the story.
      setBaseUrl(mountBaseUrl ?? DEFAULT_SERVER);
      const startStory = async () => {
        const storedSession = storeApi.getState().sessionId;
        await sendCommand('');
        const newSession = !storedSession || storeApi.getState().sessionId !== storedSession;
        if (story && newSession && await selectStory(story)) await sendCommand('');
      };
      void startStory();
      return;
    }

    // A server the app was mounted with (the page link's magidServer) wins over the saved one and is saved, so the
    // options show it and the next visit without the parameter keeps it.
    if (mountBaseUrl) prefs.set(PREF_KEYS.SERVER_ADDRESS, mountBaseUrl);
    const savedUrl = prefs.get(PREF_KEYS.SERVER_ADDRESS, DEFAULT_SERVER);
    setBaseUrl(savedUrl);

    async function startup() {
      const armXml    = prefs.getBoolean(PREF_KEYS.STARTUP_ARM_XML);
      const storyXml  = prefs.get(PREF_KEYS.STORY_XML);
      if (armXml && storyXml) {
        await sendCommand('');
        if (!await selectStory(storyXml)) showMessage('Failed to load saved XML');
      }

      void sendCommand('');
    }

    void startup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show server errors in the status bar
  useEffect(() => {
    if (error) showMessage(error);
  }, [error, showMessage]);

  // Save the URL to history the first time a session is established.
  useEffect(() => {
    if (sessionId) urlHistory.add(baseUrl);
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleConnect = () => {
    if (!baseUrl) {
      handleOptions(true);
    } else {
      void sendCommand('');
    }
  };

  const handleResetServer = async () => {
    await resetStory();
    await sendCommand('');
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
      <header className={styles.header}>
        <button
          className={styles.optionsBtn}
          onClick={() => handleOptions()}
          aria-label="Open options"
        >
          ☰ Options
        </button>

        <div className={styles.headerRight}>
          {statusMsg && <span className={styles.statusMsg}>{statusMsg}</span>}
          {isLoading && <span className={styles.spinner} aria-label="Loading" />}
          <span className={`${styles.connDot} ${connected ? styles.connDotOn : ''}`} title={connected ? 'Connected' : 'Disconnected'} />
          {can('reload-xml') && mayUse('restart') && (
            <button
              className={styles.resetBtn}
              onClick={handleResetServer}
              disabled={isLoading}
              title="Reload the XML and restart the story from the beginning"
            >
              Reset server
            </button>
          )}
          {clientConfig.showConnectButton && (
            <button
              className={styles.connectBtn}
              onClick={handleConnect}
              disabled={isLoading || connectDisabled}
              title={connectDisabled ? connectivityBlockedError?.message : undefined}
            >
              Connect
            </button>
          )}
          {sessionId && (
            confirmEndSession ? (
              <span className={styles.endSessionConfirm}>
                End session?
                <button
                  className={styles.endSessionYes}
                  disabled={isLoading}
                  onClick={() => { setConfirmEndSession(false); void endSession(); }}
                >
                  Yes
                </button>
                <button
                  className={styles.endSessionNo}
                  onClick={() => setConfirmEndSession(false)}
                >
                  No
                </button>
              </span>
            ) : (
              <button
                className={styles.endSessionBtn}
                disabled={isLoading}
                onClick={() => setConfirmEndSession(true)}
              >
                End session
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

      <main className={[styles.main, impliedMenuClass].filter(Boolean).join(' ')}>
        {elements.length > 0
          ? <MagidRoot key={sceneKey(elements)} elements={elements} busy={isLoading} />
          : isLoading
            ? null
            : serverConnected
              ? <ServerLobbyPage onConnect={handleConnect} connectDisabled={connectDisabled} />
              : <WelcomePage connectFunction={handleConnect} optionsFunction={() => handleOptions()} connectDisabled={connectDisabled} />}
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
