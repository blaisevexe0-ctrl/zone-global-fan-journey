import { readSetting, writeSetting } from "./settings";

/**
 * Fan zone store — fan polls, fan letters and artist follows.
 *
 * Supabase schema changes are not available for this project (the management API
 * rejects the available key), so — like the artist directory — this feature keeps a
 * single JSON document in public.site_settings under "fan.zone". Reads are public,
 * writes require an administrator through the existing site_settings policies.
 *
 * Real fan votes and simulated (NPC) votes are stored in separate maps so the admin
 * dashboard can always tell them apart. Simulated votes never count as fan activity.
 */

export type PollOption = { id: string; label: string };

export type Poll = {
  id: string;
  question: string;
  description: string;
  options: PollOption[];
  closesAt: string | null;
  status: "open" | "closed";
  createdAt: string;
  /** optionId -> simulated vote count (kept separate from real votes) */
  npcVotes: Record<string, number>;
};

export type LetterStatus = "pending" | "approved" | "rejected";

export type FanLetter = {
  id: string;
  artistId: string;
  artistName: string;
  userId: string;
  authorName: string;
  body: string;
  createdAt: string;
  status: LetterStatus;
  moderatedAt: string | null;
};

export type FanStore = {
  polls: Poll[];
  /** pollId -> userId -> optionId (one vote per member per poll) */
  votes: Record<string, Record<string, string>>;
  letters: FanLetter[];
  /** userId -> artist ids the member follows */
  follows: Record<string, string[]>;
};

export const FAN_ZONE_KEY = "fan.zone";

export const EMPTY_STORE: FanStore = { polls: [], votes: {}, letters: [], follows: {} };

function newId(prefix: string): string {
  return `${prefix}_${Date.now ? Date.now().toString(36) : Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function loadFanStore(): Promise<FanStore> {
  const raw = await readSetting<Partial<FanStore>>(FAN_ZONE_KEY, {});
  return {
    polls: Array.isArray(raw.polls) ? raw.polls : [],
    votes: raw.votes && typeof raw.votes === "object" ? raw.votes : {},
    letters: Array.isArray(raw.letters) ? raw.letters : [],
    follows: raw.follows && typeof raw.follows === "object" ? raw.follows : {},
  };
}

export async function saveFanStore(store: FanStore): Promise<void> {
  await writeSetting(FAN_ZONE_KEY, store);
}

export function pollIsOpen(poll: Poll): boolean {
  if (poll.status !== "open") return false;
  if (!poll.closesAt) return true;
  const closes = new Date(poll.closesAt).getTime();
  return Number.isNaN(closes) || closes > Date.now();
}

export type PollResult = PollOption & { real: number; npc: number; total: number; percent: number };

export function pollResults(poll: Poll, votes: Record<string, string> = {}): PollResult[] {
  const realCounts: Record<string, number> = {};
  for (const optionId of Object.values(votes)) {
    realCounts[optionId] = (realCounts[optionId] ?? 0) + 1;
  }
  const rows = poll.options.map((option) => {
    const real = realCounts[option.id] ?? 0;
    const npc = poll.npcVotes?.[option.id] ?? 0;
    return { ...option, real, npc, total: real + npc, percent: 0 };
  });
  const grand = rows.reduce((sum, row) => sum + row.total, 0);
  return rows.map((row) => ({ ...row, percent: grand ? Math.round((row.total / grand) * 100) : 0 }));
}

export function totalRealVotes(poll: Poll, votes: Record<string, string> = {}): number {
  return Object.values(votes).length;
}

export function totalSimulatedVotes(poll: Poll): number {
  return Object.values(poll.npcVotes ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
}

/** Deterministic simulated interest so the same poll always shows the same seed numbers. */
function seedNpcVotes(pollId: string, optionCount: number): Record<string, number> {
  const seedBase = [...pollId].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const out: Record<string, number> = {};
  for (let i = 0; i < optionCount; i += 1) {
    out[`opt_${i + 1}`] = 3 + ((seedBase + i * 7) % 19);
  }
  return out;
}

export type NewPoll = { question: string; description?: string; options: string[]; closesAt?: string | null };

export async function createPoll(input: NewPoll): Promise<Poll> {
  const question = input.question.trim();
  if (question.length < 4) throw new Error("Give the poll a question of at least 4 characters.");
  const labels = input.options.map((o) => o.trim()).filter((label) => label.length > 0);
  if (labels.length < 2) throw new Error("A poll needs at least two options.");
  if (labels.length > 12) throw new Error("A poll supports up to 12 options.");
  const store = await loadFanStore();
  const id = newId("poll");
  const poll: Poll = {
    id,
    question,
    description: (input.description ?? "").trim(),
    options: labels.map((label, index) => ({ id: `opt_${index + 1}`, label })),
    closesAt: input.closesAt ?? null,
    status: "open",
    createdAt: new Date().toISOString(),
    npcVotes: seedNpcVotes(id, labels.length),
  };
  store.polls = [poll, ...store.polls];
  await saveFanStore(store);
  return poll;
}

export async function setPollStatus(pollId: string, status: "open" | "closed"): Promise<void> {
  const store = await loadFanStore();
  store.polls = store.polls.map((poll) => (poll.id === pollId ? { ...poll, status } : poll));
  await saveFanStore(store);
}

export async function deletePoll(pollId: string): Promise<void> {
  const store = await loadFanStore();
  store.polls = store.polls.filter((poll) => poll.id !== pollId);
  delete store.votes[pollId];
  await saveFanStore(store);
}

export type VoteResult = { poll: Poll; optionId: string };

export async function castVote(pollId: string, userId: string, optionId: string): Promise<VoteResult> {
  const store = await loadFanStore();
  const poll = store.polls.find((item) => item.id === pollId);
  if (!poll) throw new Error("This poll no longer exists.");
  if (!pollIsOpen(poll)) throw new Error("This poll is closed.");
  if (!poll.options.some((o) => o.id === optionId)) throw new Error("Choose one of the poll options.");
  const existing = store.votes[pollId] ?? {};
  if (existing[userId]) throw new Error("You have already voted in this poll.");
  store.votes[pollId] = { ...existing, [userId]: optionId };
  await saveFanStore(store);
  return { poll, optionId };
}

export async function myVote(pollId: string, userId: string): Promise<string | null> {
  const store = await loadFanStore();
  return store.votes[pollId]?.[userId] ?? null;
}

export type NewLetter = { artistId: string; artistName: string; userId: string; authorName: string; body: string };

export async function submitLetter(input: NewLetter): Promise<FanLetter> {
  const body = input.body.trim();
  if (!input.artistId) throw new Error("Choose the artist this letter is for.");
  if (body.length < 10) throw new Error("Write at least 10 characters.");
  if (body.length > 4000) throw new Error("Keep your letter under 4000 characters.");
  const store = await loadFanStore();
  const letter: FanLetter = {
    id: newId("letter"),
    artistId: input.artistId,
    artistName: input.artistName,
    userId: input.userId,
    authorName: input.authorName,
    body,
    createdAt: new Date().toISOString(),
    status: "pending",
    moderatedAt: null,
  };
  store.letters = [letter, ...store.letters];
  await saveFanStore(store);
  return letter;
}

export async function listLetters(status?: LetterStatus): Promise<FanLetter[]> {
  const store = await loadFanStore();
  const rows = status ? store.letters.filter((letter) => letter.status === status) : store.letters;
  return [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function myLetters(userId: string): Promise<FanLetter[]> {
  const rows = await listLetters();
  return rows.filter((letter) => letter.userId === userId);
}

export async function moderateLetter(letterId: string, status: LetterStatus): Promise<void> {
  const store = await loadFanStore();
  store.letters = store.letters.map((letter) =>
    letter.id === letterId ? { ...letter, status, moderatedAt: new Date().toISOString() } : letter,
  );
  await saveFanStore(store);
}

export async function deleteLetter(letterId: string): Promise<void> {
  const store = await loadFanStore();
  store.letters = store.letters.filter((letter) => letter.id !== letterId);
  await saveFanStore(store);
}

export type FollowResult = { following: boolean; count: number };

export async function toggleFollow(userId: string, artistId: string): Promise<FollowResult> {
  const store = await loadFanStore();
  const current = new Set(store.follows[userId] ?? []);
  if (current.has(artistId)) current.delete(artistId);
  else current.add(artistId);
  store.follows = { ...store.follows, [userId]: [...current] };
  await saveFanStore(store);
  return { following: current.has(artistId), count: followCount(store, artistId) };
}

export function followCount(store: FanStore, artistId: string): number {
  return Object.values(store.follows).filter((ids) => ids.includes(artistId)).length;
}

export function followedArtists(store: FanStore, userId: string): string[] {
  return store.follows[userId] ?? [];
}

export type ArtisetFollowRow = { artistId: string; followers: number };

export function followLeaderboard(store: FanStore): ArtisetFollowRow[] {
  const counts: Record<string, number> = {};
  for (const ids of Object.values(store.follows)) {
    for (const artistId of ids) counts[artistId] = (counts[artistId] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([artistId, followers]) => ({ artistId, followers }))
    .sort((a, b) => b.followers - a.followers);
}
