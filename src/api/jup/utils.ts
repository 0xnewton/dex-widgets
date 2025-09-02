import type { RequestOptions } from "./types";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const jitter = (ms: number) => {
  // full jitter (0..ms)
  return Math.floor(Math.random() * Math.max(1, ms));
};

export const buildQuery = (q?: RequestOptions["query"]) => {
  if (!q) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null) continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
};

export const parseRetryAfterSeconds = (h: Headers): number | null => {
  // Retry-After can be seconds or a date
  const ra = h.get("Retry-After");
  if (ra) {
    const secs = Number(ra);
    if (!Number.isNaN(secs)) return Math.max(0, secs);
    const date = Date.parse(ra);
    if (!Number.isNaN(date)) {
      const diffMs = date - Date.now();
      return Math.max(0, Math.ceil(diffMs / 1000));
    }
  }
  // Some providers expose sliding-window reset
  const reset = h.get("X-RateLimit-Reset");
  if (reset) {
    const epochSec = Number(reset);
    if (!Number.isNaN(epochSec)) {
      const diffMs = epochSec * 1000 - Date.now();
      return Math.max(0, Math.ceil(diffMs / 1000));
    }
  }
  return null;
};
