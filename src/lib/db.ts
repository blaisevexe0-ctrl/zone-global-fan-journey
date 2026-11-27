import { supabase } from "@/integrations/supabase/client";

// Untyped handle for tables/RPCs added after the generated types; RLS still applies.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sb = supabase as any;
export { supabase };

export function errMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong. Please try again.";
}

export async function uploadImage(file: File): Promise<string> {
  const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
  const up = await supabase.storage.from("media").upload(path, file, { upsert: false });
  if (up.error) throw up.error;
  // Workspace blocks public buckets, so store a long-lived signed URL.
  const signed = await supabase.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}
