import { useEffect } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { supabase, sb } from "./db";

export const SUPER_ADMIN_EMAIL = "blaisevexe0@gmail.com";

export type Profile = {
  id: string;
  full_name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  role?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: unknown;
};

export function useUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user ?? null;
    },
    staleTime: 30_000,
  });
}

export function useIsAdmin() {
  const u = useUser();
  return useQuery({
    queryKey: ["isAdmin", u.data?.id],
    enabled: !!u.data,
    queryFn: async () => {
      const { data } = await sb.rpc("is_admin");
      return Boolean(data);
    },
    staleTime: 30_000,
  });
}

/** Keeps header, dashboards and guards in sync after sign in, sign out and profile edits. */
export function useAuthListener() {
  const qc = useQueryClient();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED" ||
        event === "TOKEN_REFRESHED" ||
        event === "PASSWORD_RECOVERY"
      ) {
        void qc.invalidateQueries({ queryKey: ["me"] });
        void qc.invalidateQueries({ queryKey: ["isAdmin"] });
        void qc.invalidateQueries({ queryKey: ["profile"] });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);
}

/**
 * The signed-in user's row in public.profiles. A row is created on first use so
 * every account (email or Google) has a profile to edit.
 */
export function useProfile() {
  const user = useUser();
  const userId = user.data?.id;
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async (): Promise<Profile> => {
      const id = String(userId);
      const { data, error } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (data) return data as Profile;

      const meta = (user.data?.user_metadata ?? {}) as Record<string, unknown>;
      const fallback = {
        id,
        full_name: (meta["full_name"] as string | undefined) ?? (meta["name"] as string | undefined) ?? null,
        avatar_url: (meta["avatar_url"] as string | undefined) ?? (meta["picture"] as string | undefined) ?? null,
        username: null,
      };
      const inserted = await sb.from("profiles").insert(fallback).select("*").maybeSingle();
      if (inserted.data) return inserted.data as Profile;

      // A trigger may have created the row concurrently — read it again.
      const retry = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
      if (retry.data) return retry.data as Profile;
      return { ...fallback, role: null } as Profile;
    },
  });
}

export async function saveProfile(userId: string, patch: Record<string, unknown>): Promise<Profile> {
  const updated = await sb.from("profiles").update(patch).eq("id", userId).select("*").maybeSingle();
  if (updated.error) throw updated.error;
  if (updated.data) return updated.data as Profile;
  const inserted = await sb.from("profiles").insert({ id: userId, ...patch }).select("*").maybeSingle();
  if (inserted.error) throw inserted.error;
  return (inserted.data ?? { id: userId, ...patch }) as Profile;
}

async function shrinkImage(file: File, max = 360): Promise<Blob> {
  if (typeof document === "undefined" || !file.type.startsWith("image/")) return file;
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("That image could not be read."));
      element.src = url;
    });
    const scale = Math.min(1, max / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("That image could not be read."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads an avatar to the media bucket under avatars/<userId>/ and returns a
 * long-lived signed URL. If storage policies do not allow the upload yet, the
 * resized image is stored inline so profile pictures keep working.
 */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const blob = await shrinkImage(file);
  const path = `avatars/${userId}/${Date.now()}.jpg`;
  const upload = await supabase.storage.from("media").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
  if (!upload.error) {
    const signed = await supabase.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
    if (!signed.error) return signed.data.signedUrl;
  }
  return toDataUrl(blob);
}

export function homeFor(isAdmin: boolean | null | undefined): "/admin" | "/account" {
  return isAdmin ? "/admin" : "/account";
}

export async function signOutEverywhere(qc?: QueryClient) {
  if (qc) {
    await qc.cancelQueries();
    qc.clear();
  }
  await supabase.auth.signOut();
}
