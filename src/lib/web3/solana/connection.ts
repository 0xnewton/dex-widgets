import { BASE_RPC_ENDPOINT_URL } from "@lib/config";
import { Connection, type Commitment } from "@solana/web3.js";

export const makeTimeoutFetch =
  (timeoutMs = 8000) =>
  async (input: RequestInfo | URL, init?: RequestInit) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort("timeout"), timeoutMs);
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(id);
    }
  };

export type CreateConnOpts = {
  endpoint?: string;
  commitment?: Commitment; // "confirmed" default
  timeoutMs?: number; // client-side fetch timeout (ms)
};

const resolveRpcEndpoint = (path = "/rpc/solana") => {
  return BASE_RPC_ENDPOINT_URL + path;
};

/** Create a fresh Connection (no global singleton). */
export function createSolanaConnection(opts: CreateConnOpts = {}): Connection {
  const endpoint = opts.endpoint ?? resolveRpcEndpoint();
  const commitment = opts.commitment ?? "confirmed";
  const fetch = makeTimeoutFetch(opts.timeoutMs ?? 8000);
  return new Connection(endpoint, { commitment, fetch });
}
