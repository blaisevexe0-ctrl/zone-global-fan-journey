import { sb } from "./db";

/**
 * Small typed wrapper around public.site_settings (key + payload jsonb).
 * Reads are public (site_public), writes require an administrator (site_admin).
 */
export async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const { data, error } = await sb.from("site_settings").select("payload").eq("key", key).maybeSingle();
  if (error) return fallback;
  const payload = (data?.payload ?? null) as T | null;
  return payload ?? fallback;
}

export async function writeSetting(key: string, payload: unknown): Promise<void> {
  const existing = await sb.from("site_settings").select("key").eq("key", key).maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) {
    const { error } = await sb.from("site_settings").update({ payload: payload as never }).eq("key", key);
    if (error) throw error;
    return;
  }
  const { error } = await sb.from("site_settings").insert({ key, payload: payload as never });
  if (error) throw error;
}
