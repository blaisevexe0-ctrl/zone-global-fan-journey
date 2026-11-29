/**
 * Session behaviour for the cinematic intro: it plays once per browser session,
 * can be skipped, and can be replayed on demand.
 */

export const INTRO_SESSION_KEY = "cm-entertainment:intro-seen";

export type IntroStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Store = IntroStore;

/** sessionStorage when available (SSR, private mode and blocked storage are tolerated). */
export function introStorage(): Store | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** The intro should play on a first visit in this session and stay skipped afterwards. */
export function shouldPlayIntro(store: Store | null = introStorage()): boolean {
  if (!store) return true;
  try {
    return store.getItem(INTRO_SESSION_KEY) !== "1";
  } catch {
    return true;
  }
}

export function markIntroSeen(store: Store | null = introStorage()): void {
  if (!store) return;
  try {
    store.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    // storage full or blocked: the intro simply plays again next navigation
  }
}

/** Replay: forget the session flag so the intro plays again immediately. */
export function resetIntroSession(store: Store | null = introStorage()): void {
  if (!store) return;
  try {
    store.removeItem(INTRO_SESSION_KEY);
  } catch {
    // nothing to clear
  }
}
