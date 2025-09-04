import { JUP_API_ENDPOINT } from "./constants";
import type { SolanaToken } from "@lib/types";
import type { JupClientOptions, RequestOptions } from "./types";
import { buildQuery, jitter, parseRetryAfterSeconds, sleep } from "./utils";
import { JupApiError } from "./errors";
import {
  SwapApi,
  createJupiterApiClient,
  type QuoteGetRequest,
  type QuoteResponse,
} from "@jup-ag/api";

export class JupClient {
  private baseUrl: string;
  private apiKey?: string;
  private maxRetries: number;
  private initialBackoffMs: number;
  private timeoutMs: number;
  private nextRevalidate?: number;
  private _fetch: typeof fetch;
  client: SwapApi;

  constructor(opts: JupClientOptions = {}) {
    this.baseUrl = opts.baseUrl ?? JUP_API_ENDPOINT;
    this.apiKey = opts.apiKey;
    this.maxRetries = opts.maxRetries ?? 5;
    this.initialBackoffMs = opts.initialBackoffMs ?? 300; // base
    this.timeoutMs = opts.timeoutMs ?? 15_000;
    this.nextRevalidate = opts.nextRevalidate;
    this._fetch = (opts.fetchImpl ?? fetch).bind(globalThis);
    this.client = createJupiterApiClient();
  }

  /** Generic, typed request method */
  async request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const url = `${this.baseUrl}${path}${buildQuery(opts.query)}`;
    const method = (opts.method ?? "GET") as "GET" | "POST";

    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      ...(opts.headers ?? {}),
    };

    let lastErr: unknown;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const res = await this._fetch(url, {
          method,
          headers,
          body:
            method === "POST" && opts.body != null
              ? JSON.stringify(opts.body)
              : undefined,
          signal: opts.signal ?? controller.signal,
          // Next.js cache hint (no-op elsewhere)
          ...(this.nextRevalidate
            ? { next: { revalidate: this.nextRevalidate } }
            : {}),
        });

        clearTimeout(timer);

        if (res.ok) {
          // try to parse JSON; some endpoints might be 204
          const text = await res.text();
          return (text ? JSON.parse(text) : null) as T;
        }

        // Handle rate limit & transient errors with retries
        if (
          res.status === 429 ||
          res.status === 502 ||
          res.status === 503 ||
          res.status === 504
        ) {
          if (attempt < this.maxRetries) {
            const retryAfter = parseRetryAfterSeconds(res.headers);
            const backoffMs =
              retryAfter != null
                ? retryAfter * 1000
                : jitter(this.initialBackoffMs * Math.pow(2, attempt));
            await sleep(backoffMs);
            continue;
          }
        }

        // Non-retryable (or exhausted retries)
        let body: unknown;
        try {
          body = await res.json();
        } catch {
          body = await res.text().catch(() => undefined);
        }
        throw new JupApiError(
          `Jupiter API error ${res.status} on ${method} ${path}`,
          res.status,
          body
        );
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;

        // AbortError or network error: retry if budget remains
        const isAbort = err?.name === "AbortError";
        const isNetwork =
          !isAbort &&
          (err?.code === "ECONNRESET" ||
            err?.code === "ENOTFOUND" ||
            err?.type === "system");

        if ((isAbort || isNetwork) && attempt < this.maxRetries) {
          const backoffMs = jitter(
            this.initialBackoffMs * Math.pow(2, attempt)
          );
          await sleep(backoffMs);
          continue;
        }

        // If we threw a JupApiError above, let it bubble
        if (err instanceof JupApiError) throw err;

        // Otherwise wrap unknown network errors
        throw new JupApiError(
          `Network error on ${method} ${path}: ${String(err?.message ?? err)}`,
          0
        );
      }
    }

    // Should never reach if we throw inside loop, but for safety:
    throw lastErr instanceof Error
      ? lastErr
      : new Error("Unknown Jupiter API failure");
  }

  async getTokens(tokensOpts: {
    tag?: string;
    limit?: number;
  }): Promise<SolanaToken[]> {
    const tag = tokensOpts.tag ?? "verified";
    const limit = Math.max(1, Math.min(5000, tokensOpts.limit ?? 100));
    const tokens = await this.request<SolanaToken[]>(`/tokens/v2/tag`, {
      method: "GET",
      query: { query: tag },
    });
    return tokens.slice(0, limit);
  }

  async searchTokens(query: string): Promise<SolanaToken[]> {
    const q = query.trim();
    if (!q) return [];
    return this.request<SolanaToken[]>(`/ultra/v1/search`, {
      method: "GET",
      query: { query: q },
    });
  }

  async getQuote(params: QuoteGetRequest): Promise<QuoteResponse> {
    return this.client.quoteGet(params);
  }
}

// Export a default instance you can reuse everywhere
export const jup = new JupClient({
  baseUrl: JUP_API_ENDPOINT,
  // apiKey: process.env.JUP_API_KEY, // uncomment if you use Pro/Ultra
  maxRetries: 5,
  initialBackoffMs: 300,
  timeoutMs: 20_000,
});
