export type JupClientOptions = {
  baseUrl?: string;
  apiKey?: string; // for Pro/Ultra
  maxRetries?: number; // retry on 429 + transient 5xx
  initialBackoffMs?: number; // base backoff
  timeoutMs?: number; // per request timeout
  // If you’re in Next.js and want ISR/SSR control:
  nextRevalidate?: number; // passed to fetch via { next: { revalidate } }
  fetchImpl?: typeof fetch; // inject for tests
};

export type RequestOptions = {
  method?: "GET" | "POST";
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown; // JSON body for POST
  signal?: AbortSignal;
  headers?: Record<string, string>;
};
