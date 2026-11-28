import { readSetting, writeSetting } from "./settings";

/* ------------------------------------------------------------------ *
 * Simulated (NPC) fan activity.
 * Nothing here ever touches real payments or real user statistics:
 * activity is stored in site_settings, labelled SIMULATED in the UI and
 * separated from real counts. No duplicate activity is generated for the
 * same published item.
 * ------------------------------------------------------------------ */

export type NpcAccount = {
  id: string;
  username: string;
  displayName: string;
  personality: string;
  favoriteArtist: string;
  accent: string;
};

export const NPC_ROSTER: NpcAccount[] = [
  { id: "npc-mira", username: "mira_zone04", displayName: "Mira", personality: "Soft stan who writes long appreciation posts", favoriteArtist: "ZONÉ", accent: "#8b5cf6" },
  { id: "npc-jae", username: "jae.streams", displayName: "Jae", personality: "Streaming organiser, always posts numbers", favoriteArtist: "ZONÉ", accent: "#0ea5e9" },
  { id: "npc-leni", username: "leni.vvip", displayName: "Leni", personality: "VVIP ticket hunter and tour planner", favoriteArtist: "ZONÉ", accent: "#f59e0b" },
  { id: "npc-tobi", username: "tobi_edits", displayName: "Tobi", personality: "Video editor who shares edits instantly", favoriteArtist: "ZONÉ", accent: "#ef4444" },
  { id: "npc-sana", username: "sana.merch", displayName: "Sana", personality: "Collector who buys every merch drop", favoriteArtist: "ZONÉ", accent: "#10b981" },
  { id: "npc-rio", username: "rio_frommanila", displayName: "Rio", personality: "Manila fan campaigning for a local stop", favoriteArtist: "ZONÉ", accent: "#6366f1" },
  { id: "npc-hana", username: "hana.discography", displayName: "Hana", personality: "Discography nerd who ranks every b-side", favoriteArtist: "ZONÉ", accent: "#ec4899" },
  { id: "npc-dami", username: "dami_firstfan", displayName: "Dami", personality: "Day-one fan who remembers every era", favoriteArtist: "ZONÉ", accent: "#14b8a6" },
  { id: "npc-noel", username: "noel.letterz", displayName: "Noel", personality: "Writes fan letters every comeback", favoriteArtist: "ZONÉ", accent: "#a855f7" },
  { id: "npc-kai", username: "kai_polls", displayName: "Kai", personality: "Runs fan polls and voting reminders", favoriteArtist: "ZONÉ", accent: "#22d3ee" },
  { id: "npc-yuna", username: "yuna.gallery", displayName: "Yuna", personality: "Curates photo threads from every schedule", favoriteArtist: "ZONÉ", accent: "#fb923c" },
  { id: "npc-eli", username: "eli.worldtour", displayName: "Eli", personality: "Maps every tour city and ticket demand", favoriteArtist: "ZONÉ", accent: "#84cc16" },
];

export type NpcActivityKind = "reaction" | "comment" | "share" | "discussion" | "demand" | "order";

export type NpcActivity = {
  id: string;
  kind: NpcActivityKind;
  npcId: string;
  refId: string;
  refType: string;
  label: string;
  message: string;
  createdAt: string;
  likes: number;
  shares: number;
  orderValue: number | null;
  postId: string | null;
};

export type NpcSettings = {
  enabled: boolean;
  reactions: boolean;
  comments: boolean;
  shares: boolean;
  orders: boolean;
  discussions: boolean;
};

export const NPC_DEFAULTS: NpcSettings = {
  enabled: true,
  reactions: true,
  comments: true,
  shares: true,
  orders: true,
  discussions: true,
};

const SETTINGS_KEY = "npc.settings";
const ACTIVITY_KEY = "npc.activity";

export async function readNpcSettings(): Promise<NpcSettings> {
  const stored = await readSetting<Partial<NpcSettings>>(SETTINGS_KEY, {});
  return { ...NPC_DEFAULTS, ...(stored ?? {}) };
}

export async function writeNpcSettings(patch: Partial<NpcSettings>): Promise<NpcSettings> {
  const current = await readNpcSettings();
  const next = { ...current, ...patch };
  await writeSetting(SETTINGS_KEY, next);
  return next;
}

export async function readNpcActivity(): Promise<NpcActivity[]> {
  const rows = await readSetting<NpcActivity[]>(ACTIVITY_KEY, []);
  return Array.isArray(rows) ? rows.filter((row) => row && typeof row.id === "string") : [];
}

function hash(input: string): number {
  let value = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

function pick<T>(items: T[], seed: number, offset: number): T {
  const index = (seed + offset * 7919) % items.length;
  const value = items[index];
  if (value !== undefined) return value;
  const first = items[0];
  if (first === undefined) throw new Error("pick() needs at least one candidate");
  return first;
}

const TEMPLATES: Record<string, string[]> = {
  release: [
    "on repeat since it dropped — {label} is a whole era 🎧",
    "the bridge in {label} actually ruined me",
    "{label} deserves every stream, adding it to the playlist now",
    "first listen of {label} and I already need the live stage",
  ],
  tour: [
    "manifesting a stop for {label} — please bring the tour here 🙏",
    "who else is saving for {label}? ticket demand is going to be unreal",
    "already planning my outfit for {label}",
    "{label} announcement made my whole week",
  ],
  merch: [
    "the {label} drop is in my cart, no regrets",
    "just ordered {label} — the quality looks so good",
    "sold out in my size already? {label} is moving fast",
    "{label} restock please, I need two",
  ],
  announcement: [
    "not me refreshing the feed for {label} every five minutes",
    "{label}?? I am not okay",
    "this {label} news made my entire day",
    "reading {label} again because I still can't believe it",
  ],
  artist: [
    "the {label} update is so precious, protecting this account",
    "ZONÉ really said 'here is {label}' and left",
    "{label} — saving this post forever",
  ],
};

export type GenerateInput = {
  refId: string;
  refType: "release" | "tour" | "merch" | "announcement" | "artist";
  label: string;
  postId?: string | null;
  orderValue?: number | null;
};

/**
 * Creates simulated fan activity for a published item, once per item.
 * Returns the entries that were added (empty when disabled or already done).
 */
export async function generateNpcActivity(input: GenerateInput): Promise<NpcActivity[]> {
  const settings = await readNpcSettings();
  if (!settings.enabled) return [];

  const existing = await readNpcActivity();
  if (existing.some((row) => row.refId === input.refId && row.refType === input.refType)) return [];

  const seed = hash(`${input.refType}:${input.refId}`);
  const templates: string[] = TEMPLATES[input.refType] ?? TEMPLATES["announcement"] ?? ["{label}"];
  const createdAt = new Date().toISOString();
  const created: NpcActivity[] = [];

  const push = (kind: NpcActivityKind, index: number, orderValue: number | null) => {
    const npc = pick(NPC_ROSTER, seed, index);
    const template = pick(templates, seed, index + 3);
    created.push({
      id: `${input.refType}-${input.refId}-${kind}-${npc.id}`,
      kind,
      npcId: npc.id,
      refId: input.refId,
      refType: input.refType,
      label: input.label,
      message: template.replace("{label}", input.label),
      createdAt: new Date(new Date(createdAt).getTime() + index * 45_000).toISOString(),
      likes: 12 + ((seed + index * 37) % 240),
      shares: 1 + ((seed + index * 13) % 40),
      orderValue,
      postId: input.postId ?? null,
    });
  };

  if (settings.reactions) push("reaction", 0, null);
  if (settings.comments) push("comment", 1, null);
  if (settings.shares) push("share", 2, null);
  if (settings.discussions && (input.refType === "tour" || input.refType === "artist")) push("discussion", 3, null);
  if (settings.discussions && input.refType === "tour") push("demand", 4, null);
  if (settings.orders && input.refType === "merch") {
    const npc = pick(NPC_ROSTER, seed, 5);
    created.push({
      id: `merch-${input.refId}-order-${npc.id}`,
      kind: "order",
      npcId: npc.id,
      refId: input.refId,
      refType: input.refType,
      label: input.label,
      message: `simulated order placed for ${input.label}`,
      createdAt,
      likes: 0,
      shares: 0,
      orderValue: input.orderValue ?? null,
      postId: input.postId ?? null,
    });
  }

  if (created.length === 0) return [];
  await writeSetting(ACTIVITY_KEY, [...created, ...existing].slice(0, 400));
  return created;
}

export function npcById(id: string): NpcAccount | undefined {
  return NPC_ROSTER.find((npc) => npc.id === id);
}

export type NpcSummary = {
  activities: number;
  simulatedLikes: number;
  simulatedShares: number;
  simulatedOrders: number;
  simulatedOrderValue: number;
  activeAccounts: number;
};

export function summariseNpcActivity(rows: NpcActivity[]): NpcSummary {
  const accounts = new Set(rows.map((row) => row.npcId));
  return {
    activities: rows.length,
    simulatedLikes: rows.reduce((sum, row) => sum + row.likes, 0),
    simulatedShares: rows.reduce((sum, row) => sum + row.shares, 0),
    simulatedOrders: rows.filter((row) => row.kind === "order").length,
    simulatedOrderValue: rows.filter((row) => row.kind === "order").reduce((sum, row) => sum + (row.orderValue ?? 0), 0),
    activeAccounts: accounts.size,
  };
}
