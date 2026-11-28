// Written by Xodia when this app was brought in: its server features are switched off.
// Each one answers in the browser with an empty value that is safe to read, loop over and print;
// sign-in and session reads answer null (signed out); one only a click or submit uses fails with a
// plain error a visitor can read (its name stays in the console), so the app shows its own error message. Replace a stand-in with a call to your own
// service to bring its feature back. Never put a secret key in this site's code.
// serverTask: a feature that came back as a server task in api/; it falls back to switched off
// while the task can't answer.
/* eslint-disable @typescript-eslint/no-explicit-any */

export type ServerOffKind = "email" | "ai" | "database" | "payment" | "other";

const WORDS: Record<ServerOffKind, string> = {
  email: "Sends an email",
  ai: "Asks an AI",
  database: "Reads or saves data",
  payment: "Takes a payment",
  other: "Runs on a server",
};

/** What a visitor reads when they use a switched-off feature: no names, no causes. */
export const VISITOR_MESSAGE = "This feature isn't available on this site yet. Please contact the site another way.";

const told = new Set<string>();

function tell(name: string, kind: ServerOffKind): void {
  if (told.has(name)) return;
  told.add(name);
  console.info(`[Xodia] ${WORDS[kind] ?? WORDS.other} (${name}) is switched off here: it needs a server.`);
  try {
    if (typeof window !== "undefined" && window.parent && window.parent !== window) {
      window.parent.postMessage({ source: "xodia-server-off", name, kind }, "*");
    }
  } catch {
    // the editor isn't listening: nothing to do
  }
}

const EMPTY_FNS: Record<string, (...args: any[]) => any> = {
  map: () => [], filter: () => [], flatMap: () => [], slice: () => [], concat: (...a: any[]) => ([] as any[]).concat(...a), sort: () => [], reverse: () => [], flat: () => [],
  forEach: () => undefined, some: () => false, every: () => true, find: () => undefined, findLast: () => undefined, findIndex: () => -1, indexOf: () => -1, lastIndexOf: () => -1,
  includes: () => false, join: () => "", reduce: (_f: any, init?: any) => init, reduceRight: (_f: any, init?: any) => init, at: () => undefined,
  keys: () => [][Symbol.iterator](), values: () => [][Symbol.iterator](), entries: () => [][Symbol.iterator](),
  toString: () => "", toLocaleString: () => "", valueOf: () => "", toJSON: () => null, trim: () => "", toLowerCase: () => "", toUpperCase: () => "", split: () => [], replace: () => "", startsWith: () => false, endsWith: () => false,
  toFixed: () => "0", get: () => undefined, has: () => false,
};

/** Safe to read from, loop over and print: every property is another placeholder, it loops as empty and prints as "". */
function placeholder(): any {
  const target = () => undefined;
  const self: any = new Proxy(target, {
    get(_t, prop) {
      if (prop === "then") return undefined;
      if (prop === Symbol.iterator) return () => [][Symbol.iterator]();
      if (prop === Symbol.asyncIterator) return async function* () {};
      if (prop === Symbol.toPrimitive) return (hint: string) => (hint === "number" ? 0 : "");
      if (prop === Symbol.toStringTag) return "Empty";
      if (prop === "length" || prop === "size" || prop === "count" || prop === "total") return 0;
      if (prop === "$$typeof") return undefined;
      if (typeof prop === "string" && prop in EMPTY_FNS) return EMPTY_FNS[prop];
      if (typeof prop === "symbol") return undefined;
      return self;
    },
    apply() {
      return self;
    },
    has() {
      return false;
    },
    ownKeys() {
      return [];
    },
    getOwnPropertyDescriptor() {
      return undefined;
    },
  });
  return self;
}

/**
 * A switched-off server function. Page loads get an empty placeholder (identity reads get null,
 * signed out); a feature only clicks and submits use (action) rejects with a visitor-safe message
 * (the name and kind go to the console for the owner), so the app shows its own error, as if its
 * server were down, instead of a success message for something that never happened.
 */
export function serverOff(name: string, kind: ServerOffKind, opts?: { identity?: boolean; action?: boolean }): (...args: any[]) => Promise<any> {
  return async (..._args: any[]) => {
    tell(name, kind);
    if (opts?.action) {
      // the owner's detail stays in the console; a visitor of the published site reads only what to do
      console.warn(`[Xodia] ${WORDS[kind] ?? WORDS.other} (${name}, ${kind}) was used, but it is switched off: it needs a server. Visitors see: "${VISITOR_MESSAGE}"`);
      throw new Error(VISITOR_MESSAGE);
    }
    return opts?.identity ? null : placeholder();
  };
}

/** A switched-off server value (a client or a setting only the server had): the empty placeholder. */
export function serverOffValue(name: string, kind: ServerOffKind): any {
  void name;
  void kind;
  return placeholder();
}

/** What a visitor reads when what they typed was refused by a server task. */
export const CHECK_MESSAGE = "Please check what you entered and try again.";

/**
 * A server feature that came back as a server task (api/ in this site): it posts what the page
 * passed as `data` to the task's address as JSON and answers with the JSON the task returns. When
 * the task can't answer (server tasks are off for this site, a key isn't added yet, it is resting or
 * failed), it behaves like a switched-off feature, so pages still show.
 */
export function serverTask(name: string, kind: ServerOffKind, path: string, opts?: { identity?: boolean; action?: boolean }): (...args: any[]) => Promise<any> {
  const off = serverOff(name, kind, opts);
  return async (...args: any[]) => {
    const data = args[0]?.data;
    let res: Response;
    try {
      res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: data === undefined ? "" : JSON.stringify(data) });
    } catch {
      return off(...args);
    }
    if (res.status === 400) throw new Error(CHECK_MESSAGE);
    if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) {
      try {
        return await res.json();
      } catch {
        // not an answer from the task
      }
    }
    return off(...args);
  };
}
