import { supabase } from "@/integrations/supabase/client";

const BUCKET = "restaurant-media";

const cache = new Map<string, { url: string; expires: number }>();

// Les URLs signées d'une même page sont demandées en un seul appel (au lieu d'un appel par image).
type Pending = { resolve: (u: string | null) => void };
const queue = new Map<string, Pending[]>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  flushTimer = null;
  const batch = [...queue.entries()];
  queue.clear();
  const paths = batch.map(([p]) => p);
  const done = (p: string, url: string | null) => {
    const waiters = batch.find(([k]) => k === p)?.[1] ?? [];
    for (const w of waiters) w.resolve(url);
  };
  try {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
    if (error || !data) throw error ?? new Error("signed urls");
    const now = Date.now();
    for (const row of data) {
      const p = row.path ?? "";
      if (row.signedUrl && p) {
        cache.set(p, { url: row.signedUrl, expires: now + 55 * 60 * 1000 });
        done(p, row.signedUrl);
      }
    }
    for (const p of paths) if (!cache.has(p)) done(p, null);
  } catch {
    for (const p of paths) done(p, null);
  }
}

export function signedUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return Promise.resolve(null);
  if (path.startsWith("http")) return Promise.resolve(path);
  const cached = cache.get(path);
  if (cached && cached.expires > Date.now()) return Promise.resolve(cached.url);
  return new Promise((resolve) => {
    const list = queue.get(path);
    if (list) list.push({ resolve });
    else queue.set(path, [{ resolve }]);
    if (!flushTimer) flushTimer = setTimeout(flush, 15);
  });
}

export async function uploadRestaurantFile(restaurantId: string, file: File): Promise<string> {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${restaurantId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function deleteRestaurantFile(path: string) {
  if (!path || path.startsWith("http")) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

export { BUCKET as RESTAURANT_BUCKET };
