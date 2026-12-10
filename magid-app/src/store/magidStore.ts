import { createContext, useContext } from 'react';
import { createStore, useStore, type StoreApi } from 'zustand';
import { MagidClient, type MagidClientState } from '@magiden/client-core';
import { createStylesheetSync, type StylesheetTarget } from '../lib/cssUtils';
import { CLIENT_TYPE } from '../api/magidClient';
import type { ClientConfig } from '../config/clientConfig';
import { DEFAULT_SERVER, serverAllowed, storyAllowed, type ResolvedMountOptions } from '../embed/options';
import { createPrefs, createUrlHistory, PREF_KEYS, type Prefs, type UrlHistory } from '../prefs/prefHelper';

// React adapter over @magiden/client-core's MagidClient: the protocol (session, scene/freshness recovery, config, detached
// elements, story loading) lives in the core. One MagidInstance per mount (embed/mountMagid.tsx): its store mirrors the
// client's state for components and adds what is React-UI only: toasts and the browser side effects (stylesheets,
// fullscreen), aimed at the instance's MagidHost instead of the page.

export interface Toast {
  id: string;
  message: string;
}

interface MagidActions {
  // Changes the server; a server the client's server freedom doesn't allow is refused (false), the server unchanged.
  setBaseUrl: (url: string) => boolean;
  // A reply to the story (button, `update-symbol`, '' for the current menu); the core sends it as `cmd=story-reply`.
  sendCommand: (cmd: string) => Promise<void>;
  // Arms a story (set-xml) in the current session; it shows with the next command. Needs a session. A story the
  // client's story freedom doesn't allow is refused (false), and so is beginStory's.
  selectStory: (xmlPath: string) => Promise<boolean>;
  // Begins a story as the player chose it: opens a session if there is none, arms `xmlPath` (none: the story the server
  // started with) and shows it, leaving the server lobby. False when the story couldn't be armed.
  beginStory: (xmlPath?: string) => Promise<boolean>;
  // Holds a new session's first scene back and shows the server lobby instead, until a story is begun.
  enterLobby: () => void;
  resetStory: () => Promise<boolean>;
  refreshXmlList: () => Promise<void>;
  setUserInput: (name: string, value: string) => void;
  endSession: () => Promise<void>;
  can: (command: string) => boolean;
  // Whether the caller may use a command category ('restart', 'choose-story', 'monitor', …), as the server announced
  // it; everything until it has (client-core 0.9.2, mayUse). A control needs can(command) and mayUse(its category).
  mayUse: (category: string) => boolean;
  addToast: (message: string) => void;
  dismissToast: (id: string) => void;
}

export type MagidState = MagidClientState & {
  toasts: Toast[];
  // The server lobby is shown (a story is to be chosen); the session's scene, if any, waits behind it.
  lobby: boolean;
} & MagidActions;

// Where an instance's page-level effects go. The full app aims them at the page; an embedded instance at its element.
export interface MagidHost {
  // The app's root element (inside the shadow root, if there is one).
  root: HTMLElement;
  // Keyboard shortcuts (Escape skips typing) listen here.
  keyTarget: Window | HTMLElement;
  // What a story's `viewport: maximized` makes fullscreen; null: nothing.
  fullscreenTarget: HTMLElement | null;
  // Applies -mg-window-width/-height (px): to the page in the full app, to the Magid area when embedded.
  setWindowSize: (width: number | undefined, height: number | undefined) => void;
  // Fades render into this element (embedded); null: fixed over the window.
  overlayTarget: HTMLElement | null;
  stylesheets: StylesheetTarget;
}

export interface MagidInstance {
  client: MagidClient;
  store: StoreApi<MagidState>;
  prefs: Prefs;
  urlHistory: UrlHistory;
  options: ResolvedMountOptions;
  host: MagidHost;
  dispose(): void;
}

export function createMagidInstance(options: ResolvedMountOptions, host: MagidHost): MagidInstance {
  const prefs = createPrefs(options.storagePrefix);
  const client = new MagidClient({
    baseUrl: options.baseUrl ?? options.servers[0] ?? DEFAULT_SERVER,
    clientType: CLIENT_TYPE,
    storage: { get: (key) => prefs.get(key) || null, set: (key, value) => prefs.set(key, value) },
    disabledCommands: options.clientConfig.showResetServerButton ? [] : ['reload-xml'],
    // Streamed texts (the core's streams.ts): a server without them ignores the request and sends whole texts.
    streams: true,
  });

  const urlHistory = createUrlHistory(prefs);

  const store = createStore<MagidState>((set) => ({
    ...client.getState(),
    toasts: [],
    lobby: false,

    // The client's freedoms (mount options: config.json) are enforced here, whatever a link, a saved setting or a
    // control asks for; the screens only leave out what would be refused.
    setBaseUrl: (url) => {
      if (!serverAllowed(options, url)) return false;
      client.setBaseUrl(url);
      return true;
    },
    sendCommand: (cmd) => client.send(cmd),
    // a story armed on a server is remembered with it (the server lobby lists the last ones played)
    selectStory: async (xmlPath) => {
      if (!storyAllowed(options, xmlPath)) return false;
      const ok = await client.selectStory(xmlPath);
      if (ok) {
        const { baseUrl, xmlList } = client.getState();
        const entry = Array.isArray(xmlList) ? xmlList.find((x) => x.path === xmlPath) : undefined;
        urlHistory.addStory(baseUrl, xmlPath, entry?.name || undefined);
      }
      return ok;
    },
    beginStory: async (xmlPath) => {
      if (xmlPath && !storyAllowed(options, xmlPath)) return false;
      prefs.setBoolean(PREF_KEYS.SESSION_ENDED, false);
      if (!client.getState().sessionId) await client.send('');
      if (xmlPath) {
        if (!await store.getState().selectStory(xmlPath)) return false;
        prefs.set(PREF_KEYS.STORY_XML, xmlPath);
        await client.send('');
      }
      set({ lobby: false });
      return true;
    },
    enterLobby: () => set({ lobby: true }),
    resetStory: () => client.resetStory(),
    refreshXmlList: () => client.refreshXmlList(),
    setUserInput: (name, value) => client.setUserInput(name, value),
    // The player ended the session: the client opens no new one by itself (no startup connect, no auto-loaded story)
    // until they connect again.
    endSession: async () => {
      await client.endSession();
      prefs.setBoolean(PREF_KEYS.SESSION_ENDED, true);
      set({ lobby: false });
    },
    can: (command) => client.can(command),
    mayUse: (category) => client.mayUse(category),

    addToast: (message) => {
      const id = crypto.randomUUID();
      set((s) => ({ toasts: [...s.toasts, { id, message }] }));
    },

    dismissToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },
  }));

  const stylesheets = createStylesheetSync(host.stylesheets);
  const unsubscribers = [
    client.subscribe((state) => {
      store.setState(state);
      stylesheets.sync(state.stylesheets, state.baseUrl, state.fileRequestToken ?? undefined, state.sessionId ?? undefined);
    }),
    client.on('notice', ({ message }) => store.getState().addToast(message)),
    client.on('viewport', ({ mode }) => {
      if (mode === 'maximized' && host.fullscreenTarget && !prefs.getBoolean(PREF_KEYS.VIEWPORT_IGNORE_MAXIMIZE)) {
        host.fullscreenTarget.requestFullscreen?.().catch(() => {});
      }
    }),
  ];

  return {
    client,
    store,
    prefs,
    urlHistory,
    options,
    host,
    dispose() {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      client.closeStreams();
      stylesheets.clear();
    },
  };
}

export const MagidContext = createContext<MagidInstance | null>(null);

export function useMagidInstance(): MagidInstance {
  const instance = useContext(MagidContext);
  if (!instance) throw new Error('Magid components need a MagidContext (mount them with mountMagid)');
  return instance;
}

const wholeState = (s: MagidState) => s;

export function useMagidStore(): MagidState;
export function useMagidStore<T>(selector: (s: MagidState) => T): T;
export function useMagidStore<T>(selector?: (s: MagidState) => T): T | MagidState {
  return useStore(useMagidInstance().store, (selector ?? wholeState) as (s: MagidState) => T | MagidState);
}

// For reading the state outside rendering (event handlers, effects): useMagidStoreApi().getState().
export function useMagidStoreApi(): StoreApi<MagidState> {
  return useMagidInstance().store;
}

export function usePrefs(): Prefs {
  return useMagidInstance().prefs;
}

export function useUrlHistory(): UrlHistory {
  return useMagidInstance().urlHistory;
}

export function useMountOptions(): ResolvedMountOptions {
  return useMagidInstance().options;
}

export function useClientConfig(): ClientConfig {
  return useMagidInstance().options.clientConfig;
}

export function useMagidHost(): MagidHost {
  return useMagidInstance().host;
}
