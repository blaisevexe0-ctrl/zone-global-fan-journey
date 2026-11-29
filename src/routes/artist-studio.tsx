import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgeCheck, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useIsAdmin, useUser } from "@/lib/auth";
import {
  artistIdentityQuery,
  artistOwnPostsQuery,
  deleteArtistPost,
  saveArtistPost,
  updateArtistProfile,
  uploadArtistMedia,
  type ArtistMedia,
} from "@/lib/artist-updates";
import { canManageArtistPost } from "@/lib/artist-updates";

export const Route = createFileRoute("/artist-studio")({
  component: ArtistStudio,
});

function ArtistStudio() {
  const { data: user, isLoading: userLoading } = useUser();
  const { data: isAdmin = false } = useIsAdmin();
  const identity = useQuery(artistIdentityQuery(user?.id));
  const me = identity.data ?? null;

  if (userLoading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-5 py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking your artist account…
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-4xl px-5 py-16">
        <h1 className="text-2xl font-bold tracking-tight">Artist Studio</h1>
        <p className="mt-3 text-sm text-muted-foreground">Sign in with your official artist account to manage your posts.</p>
        <Button asChild className="mt-6">
          <Link to="/auth">Sign in</Link>
        </Button>
      </main>
    );
  }

  if (identity.isLoading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-5 py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking your artist account…
        </p>
      </main>
    );
  }

  if (!me) {
    return (
      <main className="mx-auto w-full max-w-4xl px-5 py-16">
        <h1 className="text-2xl font-bold tracking-tight">Artist Studio</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This account is not linked to an official ZONÉ BOY artist yet. An administrator links an account to SEOHA, JUN, RYU or RAON in the
          artist accounts table, after which this dashboard opens automatically.
        </p>
        {isAdmin && (
          <p className="mt-2 text-sm text-muted-foreground">
            You are signed in as an administrator — link artist accounts from{" "}
            <Link to="/admin" className="underline">
              the admin area
            </Link>
            .
          </p>
        )}
      </main>
    );
  }

  return <StudioBody userId={user.id} identity={me} isAdmin={isAdmin} />;
}

function StudioBody({
  userId,
  identity,
  isAdmin,
}: {
  userId: string;
  identity: NonNullable<ReturnType<typeof useIdentityType>>;
  isAdmin: boolean;
}) {
  const queryClient = useQueryClient();
  const [caption, setCaption] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");
  const [media, setMedia] = useState<ArtistMedia[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const history = useQuery(artistOwnPostsQuery(identity));

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["artist-updates"] }),
      queryClient.invalidateQueries({ queryKey: ["artist-own-posts"] }),
    ]);
  };

  const resetComposer = () => {
    setCaption("");
    setMedia([]);
    setEditingId(null);
    setStatus("published");
    if (fileInput.current) fileInput.current.value = "";
  };

  const onPickFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const uploaded: ArtistMedia[] = [];
      for (const file of Array.from(files)) {
        const isVideo = file.type.startsWith("video/");
        if (!isVideo && !file.type.startsWith("image/")) {
          toast.error(`${file.name} is not a photo or video.`);
          continue;
        }
        const url = await uploadArtistMedia(file, userId);
        uploaded.push({ url, type: isVideo ? "video" : "image" });
      }
      setMedia((current) => [...current, ...uploaded]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const submit = async (nextStatus: "draft" | "published") => {
    if (!caption.trim() && media.length === 0) {
      toast.error("Add a caption or a photo/video first.");
      return;
    }
    setBusy(true);
    try {
      await saveArtistPost(
        {
          artistId: identity.artistId,
          authorId: userId,
          authorName: identity.artistName,
          authorAvatar: identity.avatar,
          caption: caption.trim(),
          media,
          status: nextStatus,
        },
        editingId ?? undefined,
      );
      toast.success(nextStatus === "draft" ? "Draft saved." : "Update published.");
      resetComposer();
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the post.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (row: Record<string, unknown>) => {
    setEditingId(String(row["id"]));
    setCaption(String(row["content"] ?? ""));
    const raw = row["media_urls"];
    const existing: ArtistMedia[] = Array.isArray(raw)
      ? (raw as { url?: unknown; type?: unknown }[])
          .filter((item) => typeof item?.url === "string")
          .map((item) => ({ url: String(item.url), type: item.type === "video" ? "video" : "image" }))
      : [];
    if (!existing.length && typeof row["image_url"] === "string" && row["image_url"]) {
      existing.push({ url: String(row["image_url"]), type: String(row["media_type"] ?? "image") === "video" ? "video" : "image" });
    }
    setMedia(existing);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (row: Record<string, unknown>) => {
    if (!canManageArtistPost(row, identity, isAdmin)) {
      toast.error("You can only delete your own posts.");
      return;
    }
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    try {
      await deleteArtistPost(String(row["id"]));
      toast.success("Post deleted.");
      if (editingId === String(row["id"])) resetComposer();
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the post.");
    }
  };

  const posts = useMemo(() => history.data ?? [], [history.data]);

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-14">
      <header className="flex flex-wrap items-center gap-4">
        {identity.avatar ? (
          <img src={identity.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-full border border-border text-lg font-semibold">{identity.member[0]}</span>
        )}
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            {identity.artistName}
            <BadgeCheck aria-label="Verified official artist" className="h-5 w-5" />
          </h1>
          <p className="text-sm text-muted-foreground">
            Artist Studio · {identity.member}
            {isAdmin ? " · administrator access" : ""}
          </p>
        </div>
      </header>

      <section aria-labelledby="composer-title" className="mt-10 rounded-lg border border-border bg-card p-5">
        <h2 id="composer-title" className="text-sm font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          {editingId ? "Edit post" : "New post"}
        </h2>
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(status);
          }}
        >
          <Textarea
            aria-label="Caption"
            placeholder="Share an update with your fans"
            value={caption}
            maxLength={5000}
            onChange={(event) => setCaption(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/*,video/*"
              multiple
              aria-label="Upload photos or videos"
              className="hidden"
              onChange={(event) => void onPickFiles(event.target.files)}
            />
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileInput.current?.click()}>
              <Upload /> Add photos / videos
            </Button>
            <span className="text-xs text-muted-foreground">{media.length ? `${media.length} attached` : "Photos and videos supported"}</span>
          </div>

          {media.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {media.map((item) => (
                <li key={item.url} className="relative">
                  {item.type === "video" ? (
                    <video src={item.url} className="h-24 w-24 rounded object-cover" muted playsInline />
                  ) : (
                    <img src={item.url} alt="" className="h-24 w-24 rounded object-cover" />
                  )}
                  <button
                    type="button"
                    aria-label="Remove attachment"
                    className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full border border-border bg-background text-xs"
                    onClick={() => setMedia((current) => current.filter((entry) => entry.url !== item.url))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy} onClick={() => setStatus("published")}>
              {busy ? <Loader2 className="animate-spin" /> : <Plus />} {editingId ? "Save & publish" : "Publish"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void submit("draft")}>
              Save draft
            </Button>
            {editingId && (
              <Button type="button" variant="ghost" onClick={resetComposer}>
                Cancel edit
              </Button>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="history-title" className="mt-10">
        <h2 id="history-title" className="text-sm font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Posting history
        </h2>
        {history.isLoading ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your posts…
          </p>
        ) : posts.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No posts yet. Your published updates appear on the homepage feed instantly.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {posts.map((row) => {
              const isDraft = String(row["status"] ?? "").toLowerCase() === "draft";
              return (
                <li key={String(row["id"])} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                        {isDraft ? "Draft" : "Published"} · {new Date(String(row["created_at"] ?? "")).toLocaleString()}
                      </p>
                      <p className="mt-2 whitespace-pre-line break-words text-sm">{String(row["content"] ?? "") || "(no caption)"}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => startEdit(row)}>
                        <Pencil /> Edit
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => void remove(row)}>
                        <Trash2 /> Delete
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ProfilePanel identity={identity} userId={userId} onSaved={refresh} />
    </main>
  );
}

function useIdentityType() {
  return null as { artistId: number; artistName: string; member: string; avatar: string | null } | null;
}

function ProfilePanel({
  identity,
  userId,
  onSaved,
}: {
  identity: { artistId: number; artistName: string; avatar: string | null; coverImage: string | null };
  userId: string;
  onSaved: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);

  const upload = async (file: File | undefined, field: "profile_image" | "cover_image") => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadArtistMedia(file, userId);
      await updateArtistProfile(identity.artistId, { [field]: url });
      toast.success(field === "profile_image" ? "Profile photo updated." : "Cover image updated.");
      await onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="profile-title" className="mt-10 rounded-lg border border-border bg-card p-5">
      <h2 id="profile-title" className="text-sm font-semibold uppercase tracking-[0.22em] text-muted-foreground">
        Your profile
      </h2>
      <div className="mt-4 flex flex-wrap gap-6">
        <label className="flex cursor-pointer items-center gap-3">
          <span className="text-sm">Profile photo</span>
          <Input
            type="file"
            accept="image/*"
            disabled={busy}
            className="w-56"
            onChange={(event) => void upload(event.target.files?.[0], "profile_image")}
          />
        </label>
        <label className="flex cursor-pointer items-center gap-3">
          <span className="text-sm">Cover image</span>
          <Input
            type="file"
            accept="image/*"
            disabled={busy}
            className="w-56"
            onChange={(event) => void upload(event.target.files?.[0], "cover_image")}
          />
        </label>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Your official name and verified badge come from the CM ENTERTAINMENT artist records.
      </p>
    </section>
  );
}
