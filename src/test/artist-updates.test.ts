import { describe, expect, it } from "vitest";
import {
  OFFICIAL_MEMBERS,
  canManageArtistPost,
  filterArtistUpdates,
  isPublicPost,
  officialArtistsFrom,
  officialMemberOf,
  toArtistUpdate,
  type ArtistIdentity,
  type ArtistUpdate,
  type OfficialArtist,
} from "@/lib/artist-updates";

/**
 * Feed rules: only the four verified official artists may appear in
 * LATEST ARTIST UPDATES. Fan, community and unverified accounts never do.
 */

const artistRows = [
  { id: 1, name: "ZONÉ BOY SEOHA", stage_name: "SEOHA", slug: "seoha", Status: "Published", profile_image: "seoha.jpg" },
  { id: 2, name: "ZONÉ BOY JUN", stage_name: "JUN", slug: "jun", Status: "Published", profile_image: null },
  { id: 3, name: "ZONÉ BOY RYU", stage_name: "RYU", slug: "ryu", Status: "Published", profile_image: null },
  { id: 4, name: "ZONÉ BOY RAON", stage_name: "RAON", slug: "raon", Status: "Published", profile_image: null },
  { id: 5, name: "ZONÉ FAN", stage_name: "ZONÉ FAN", slug: "zone-fan", Status: "Published", profile_image: null },
  { id: 6, name: "Community Member", stage_name: null, slug: "community-member", Status: "Published", profile_image: null },
  { id: 7, name: "ZONÉ BOY JUNE", stage_name: "JUNE", slug: "june", Status: "Published", profile_image: null },
];

const official: OfficialArtist[] = officialArtistsFrom(artistRows);

describe("official artist resolution", () => {
  it("keeps exactly SEOHA, JUN, RYU and RAON in official order", () => {
    expect(official.map((artist) => artist.member)).toEqual([...OFFICIAL_MEMBERS]);
    expect(official.map((artist) => artist.id)).toEqual([1, 2, 3, 4]);
  });

  it("never treats a fan, community or lookalike account as an official artist", () => {
    expect(officialMemberOf({ stage_name: "ZONÉ FAN", name: "ZONÉ FAN", slug: "zone-fan" })).toBeNull();
    expect(officialMemberOf({ name: "Community Member", slug: "community-member" })).toBeNull();
    expect(officialMemberOf({ stage_name: "JUNE", name: "ZONÉ BOY JUNE" })).toBeNull();
    expect(officialMemberOf(null)).toBeNull();
  });

  it("matches the member name regardless of accents, case or slug form", () => {
    expect(officialMemberOf({ stage_name: "seoha" })).toBe("SEOHA");
    expect(officialMemberOf({ name: "Zoné Boy Ryu" })).toBe("RYU");
    expect(officialMemberOf({ slug: "zone-boy-raon" })).toBe("RAON");
  });

  it("ignores artists that are not published", () => {
    const rows = [{ id: 9, stage_name: "SEOHA", Status: "Draft" }];
    expect(officialArtistsFrom(rows)).toHaveLength(0);
  });
});

describe("artist updates feed", () => {
  const update = (member: ArtistUpdate["member"], id: string): ArtistUpdate => ({
    id,
    artistId: 1,
    member,
    artistName: member,
    avatar: null,
    caption: "hi",
    media: [],
    createdAt: "2026-11-29T10:00:00.000Z",
    likes: 0,
    comments: 0,
    authorId: "u",
  });

  it("filters by ALL, SEOHA, JUN, RYU and RAON only", () => {
    const updates = [update("SEOHA", "1"), update("JUN", "2"), update("RYU", "3"), update("RAON", "4")];
    expect(filterArtistUpdates(updates, "ALL")).toHaveLength(4);
    expect(filterArtistUpdates(updates, "SEOHA").map((u) => u.id)).toEqual(["1"]);
    expect(filterArtistUpdates(updates, "RAON").map((u) => u.id)).toEqual(["4"]);
  });

  it("hides drafts and unpublished posts from the public feed", () => {
    expect(isPublicPost({ status: "draft" })).toBe(false);
    expect(isPublicPost({ status: "Draft" })).toBe(false);
    expect(isPublicPost({ status: "pending" })).toBe(false);
    expect(isPublicPost({ status: "published" })).toBe(true);
    expect(isPublicPost({ status: "Published" })).toBe(true);
  });

  it("carries caption, media, timestamp and the real publisher id", () => {
    const row = {
      id: "p1",
      content: "Comeback teaser",
      created_at: "2026-11-29T10:00:00.000Z",
      image_url: "a.jpg",
      media_urls: [{ url: "b.mp4", type: "video" }],
      user_id: "artist-user",
      author_id: "artist-user",
    };
    const mapped = toArtistUpdate(row, official[0], 3, 2);
    expect(mapped.artistName).toBe("SEOHA");
    expect(mapped.caption).toBe("Comeback teaser");
    expect(mapped.media).toEqual([
      { url: "a.jpg", type: "image" },
      { url: "b.mp4", type: "video" },
    ]);
    expect(mapped.likes).toBe(3);
    expect(mapped.comments).toBe(2);
    expect(mapped.authorId).toBe("artist-user");
    expect(mapped.avatar).toBe("seoha.jpg");
  });

  it("lets an artist manage only their own posts", () => {
    const identity = { userId: "seoha-user", artistId: 1 } as ArtistIdentity;
    expect(canManageArtistPost({ artist_id: 1, user_id: "seoha-user" }, identity, false)).toBe(true);
    expect(canManageArtistPost({ artist_id: 2, user_id: "jun-user" }, identity, false)).toBe(false);
    expect(canManageArtistPost({ artist_id: 1, user_id: "someone-else" }, identity, false)).toBe(false);
    expect(canManageArtistPost({ artist_id: 2, user_id: "jun-user" }, null, false)).toBe(false);
  });

  it("retains administrator management access", () => {
    expect(canManageArtistPost({ artist_id: 2, user_id: "jun-user" }, null, true)).toBe(true);
  });
});
