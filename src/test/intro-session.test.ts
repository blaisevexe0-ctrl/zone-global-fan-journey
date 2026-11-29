import { describe, expect, it } from "vitest";
import {
  INTRO_SESSION_KEY,
  markIntroSeen,
  resetIntroSession,
  shouldPlayIntro,
  type IntroStore,
} from "@/lib/intro-session";

/** In-memory stand-in for sessionStorage. */
function memoryStore(initial: Record<string, string> = {}): IntroStore & { dump: () => Record<string, string> } {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
    removeItem: (key) => {
      delete data[key];
    },
    dump: () => ({ ...data }),
  };
}

/** Storage that throws, like a browser in private mode with storage blocked. */
const brokenStore: IntroStore = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

describe("cinematic intro session behaviour", () => {
  it("plays on a first visit in a fresh session", () => {
    expect(shouldPlayIntro(memoryStore())).toBe(true);
  });

  it("plays only once per browser session", () => {
    const store = memoryStore();
    expect(shouldPlayIntro(store)).toBe(true);
    markIntroSeen(store);
    expect(store.dump()[INTRO_SESSION_KEY]).toBe("1");
    expect(shouldPlayIntro(store)).toBe(false);
  });

  it("treats skipping the intro as having seen it", () => {
    const store = memoryStore();
    // The Skip button marks the intro seen, so it does not reappear on navigation.
    markIntroSeen(store);
    expect(shouldPlayIntro(store)).toBe(false);
  });

  it("replays on demand after a replay request", () => {
    const store = memoryStore();
    markIntroSeen(store);
    resetIntroSession(store);
    expect(shouldPlayIntro(store)).toBe(true);
    expect(store.dump()[INTRO_SESSION_KEY]).toBeUndefined();
  });

  it("plays again in a new session because the flag is session-scoped", () => {
    const firstSession = memoryStore();
    markIntroSeen(firstSession);
    expect(shouldPlayIntro(firstSession)).toBe(false);
    // A new tab/session starts with empty sessionStorage.
    expect(shouldPlayIntro(memoryStore())).toBe(true);
  });

  it("never blocks the homepage when storage is unavailable", () => {
    expect(() => markIntroSeen(brokenStore)).not.toThrow();
    expect(() => resetIntroSession(brokenStore)).not.toThrow();
    expect(() => markIntroSeen(null)).not.toThrow();
    expect(() => resetIntroSession(null)).not.toThrow();
    // Unreadable storage falls back to playing the intro rather than throwing.
    expect(shouldPlayIntro(brokenStore)).toBe(true);
  });
});
