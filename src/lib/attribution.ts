/**
 * Single source of truth for "who published this?".
 *
 * The announcement bug was caused by the UI *guessing* the author from `source_kind`
 * (`post.source_kind ? 'CM ENTERTAINMENT' : 'ZONÉ Fan'`). Any announcement written by the
 * CM ENTERTAINMENT admin account without `source_kind` was therefore relabelled "ZONÉ Fan",
 * even though the publisher was the agency.
 *
 * Attribution is resolved here, once, from the stored publisher identity first and only
 * falls back to heuristics that can never invent a fan author for official content.
 */

export const AGENCY_NAME = "CM ENTERTAINMENT";
/** Used only for genuinely anonymous fan content — never for official content. */
export const ANON_FAN_LABEL = "ZONÉ Fan";

export type AuthorKind = "agency" | "artist" | "fan";

export type ResolvedAuthor = {
  id: string | null;
  name: string;
  avatarUrl: string | null;
  kind: AuthorKind;
  verified: boolean;
};

/** Fields read from a `posts` / `Announcement` row (all optional: older rows lack some). */
export type AuthorSource = {
  user_id?: string | null;
  artist_id?: number | string | null;
  source_kind?: string | null;
  author_id?: string | null;
  author_name?: string | null;
  author_avatar_url?: string | null;
  author_kind?: string | null;
};

export type AuthorDirectory = {
  /** Stage name of the artist row referenced by `artist_id`. */
  artistName?: string | null;
  artistImage?: string | null;
  /** Profile of the authenticated publisher, when known. */
  profile?: { full_name?: string | null; username?: string | null; avatar_url?: string | null } | null;
};

const clean = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length ? t : null;
};

function profileName(profile: AuthorDirectory["profile"]): string | null {
  return clean(profile?.full_name) ?? clean(profile?.username);
}

/**
 * Resolve the publisher of a post or announcement.
 *
 * Precedence (first match wins):
 *  1. An explicitly stored author (`author_kind` / `author_name`) — the real publisher.
 *  2. `artist_id` — an official artist account published it.
 *  3. `source_kind` — agency-published official content (releases, announcements, …).
 *  4. No `user_id` — a row that no end user owns was written by the agency/admin path.
 *  5. Otherwise a real fan account, shown under their own profile name.
 */
export function resolveAuthor(post: AuthorSource, dir: AuthorDirectory = {}): ResolvedAuthor {
  const storedKind = clean(post.author_kind)?.toLowerCase();
  const storedName = clean(post.author_name);
  const storedAvatar = clean(post.author_avatar_url);
  const storedId = clean(post.author_id);

  const artistName = clean(dir.artistName);
  const hasArtist = post.artist_id !== null && post.artist_id !== undefined && String(post.artist_id).length > 0;

  if (storedKind === "agency") {
    return { id: storedId, name: storedName ?? AGENCY_NAME, avatarUrl: storedAvatar, kind: "agency", verified: true };
  }
  if (storedKind === "artist") {
    return {
      id: storedId,
      name: storedName ?? artistName ?? AGENCY_NAME,
      avatarUrl: storedAvatar ?? clean(dir.artistImage),
      kind: "artist",
      verified: true,
    };
  }
  if (storedKind === "fan") {
    const name = storedName ?? profileName(dir.profile) ?? ANON_FAN_LABEL;
    return { id: storedId, name, avatarUrl: storedAvatar ?? clean(dir.profile?.avatar_url), kind: "fan", verified: false };
  }

  // No explicit author stored: derive from the row's own identity.
  if (hasArtist) {
    return {
      id: storedId ?? (clean(post.user_id) ?? null),
      name: artistName ?? storedName ?? AGENCY_NAME,
      avatarUrl: clean(dir.artistImage) ?? storedAvatar,
      kind: "artist",
      verified: true,
    };
  }
  if (clean(post.source_kind)) {
    return { id: storedId ?? (clean(post.user_id) ?? null), name: storedName ?? AGENCY_NAME, avatarUrl: storedAvatar, kind: "agency", verified: true };
  }
  if (!clean(post.user_id)) {
    // Nobody owns this row as a user: it came from the agency publishing path.
    return { id: storedId, name: storedName ?? AGENCY_NAME, avatarUrl: storedAvatar, kind: "agency", verified: true };
  }

  const name = storedName ?? profileName(dir.profile);
  return {
    id: storedId ?? clean(post.user_id),
    name: name ?? ANON_FAN_LABEL,
    avatarUrl: storedAvatar ?? clean(dir.profile?.avatar_url),
    kind: "fan",
    verified: false,
  };
}

/** True when the row is official content (agency or a verified artist). */
export function isOfficialAuthor(author: ResolvedAuthor): boolean {
  return author.kind === "agency" || author.kind === "artist";
}

/**
 * Payload written when the agency publishes, so the publisher is stored rather than guessed.
 * `authorId` must be the authenticated user's id (never a hardcoded account).
 */
export function agencyAuthorColumns(authorId: string | null, authorName?: string | null) {
  return {
    author_id: authorId,
    author_kind: "agency" as const,
    author_name: clean(authorName) ?? AGENCY_NAME,
  };
}

/** Payload written when an artist account publishes on its own behalf. */
export function artistAuthorColumns(authorId: string | null, stageName: string, avatarUrl?: string | null) {
  return {
    author_id: authorId,
    author_kind: "artist" as const,
    author_name: clean(stageName) ?? AGENCY_NAME,
    author_avatar_url: clean(avatarUrl),
  };
}
