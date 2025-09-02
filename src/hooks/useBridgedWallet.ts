import * as React from "react";
import { HOST_SOURCE, WIDGET_SOURCE, BC_NAME } from "@lib/config";
import type { HostToWidget, SolanaState, WidgetToHost } from "@lib/types";
import { randomId, bytesToBase64 } from "@lib/utils";

export type UseBridgedWalletOptions = {
  /** Ask the host for current state on mount (default true) */
  autoRequestState?: boolean;
  /** Also listen to BroadcastChannel (same-origin dev) (default true) */
  listenBroadcastChannel?: boolean;
  /** Timeout (ms) for request/response pairs (default 15000) */
  rpcTimeoutMs?: number;
};

export function useBridgedWallet(opts?: UseBridgedWalletOptions) {
  const {
    autoRequestState = true,
    listenBroadcastChannel = true,
    rpcTimeoutMs = 15_000,
  } = opts || {};

  const instanceIdRef = React.useRef<string>(randomId());
  const [state, setState] = React.useState<SolanaState>({
    connected: false,
    chain: null,
    publicKeyBase58: null,
  });
  const [connecting, setConnecting] = React.useState(false);
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // post to host
  const post = React.useCallback((msg: WidgetToHost) => {
    window.parent.postMessage(
      { instanceId: instanceIdRef.current, ...msg, source: WIDGET_SOURCE },
      "*"
    );
  }, []);

  // one-shot wait for a particular reply type
  const waitFor = React.useCallback(
    <T extends HostToWidget["type"]>(
      type: T
    ): Promise<Extract<HostToWidget, { type: T }>> =>
      new Promise((resolve, reject) => {
        const onMessage = (ev: MessageEvent) => {
          const m = ev.data as HostToWidget;
          if (!m || m.source !== HOST_SOURCE) return;
          if (m.type === type) {
            cleanup();
            resolve(m as Extract<HostToWidget, { type: T }>);
          }
        };
        const timer = setTimeout(() => {
          cleanup();
          reject(new Error(`Timed out waiting for ${type}`));
        }, rpcTimeoutMs);

        const cleanup = () => {
          clearTimeout(timer);
          window.removeEventListener("message", onMessage);
        };

        window.addEventListener("message", onMessage);
      }),
    [rpcTimeoutMs]
  );

  // subscribe to state pushes + (optional) BroadcastChannel
  React.useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const m = ev.data as HostToWidget;
      if (!m || m.source !== HOST_SOURCE) return;

      switch (m.type) {
        case "WALLET/STATE":
          setState(m.payload);
          break;
        case "WALLET/CONNECT_RESULT":
          setConnecting(false);
          if (!m.ok) setError(m.error ?? "Failed to connect");
          if (m.payload) setState(m.payload);
          break;
        case "WALLET/DISCONNECT_RESULT":
          setWorking(false);
          if (!m.ok) setError(m.error ?? "Failed to disconnect");
          if (m.payload) setState(m.payload);
          break;
      }
    };

    window.addEventListener("message", onMessage);

    let bc: BroadcastChannel | null = null;
    if (listenBroadcastChannel) {
      try {
        bc = new BroadcastChannel(BC_NAME);
        bc.addEventListener("message", onMessage as any);
      } catch {}
    }

    if (autoRequestState)
      post({ type: "WALLET/REQUEST_STATE", source: WIDGET_SOURCE });

    return () => {
      window.removeEventListener("message", onMessage);
      try {
        bc?.removeEventListener("message", onMessage as any);
        bc?.close();
      } catch {}
    };
  }, [post, autoRequestState, listenBroadcastChannel]);

  // actions
  const connect = React.useCallback(() => {
    setError(null);
    setConnecting(true);
    post({
      type: "WALLET/CONNECT",
      chain: "solana",
      source: WIDGET_SOURCE,
    });
  }, [post]);

  const disconnect = React.useCallback(() => {
    setError(null);
    setWorking(true);
    post({ type: "WALLET/DISCONNECT", source: WIDGET_SOURCE });
  }, [post]);

  const signMessage = React.useCallback(
    async (
      message: string | Uint8Array,
      { isHex = false }: { isHex?: boolean } = {}
    ) => {
      const msgStr =
        typeof message === "string"
          ? message
          : // if bytes provided, send base16? Your host accepts raw string + isHex; we'll send hex.
            Array.from(message)
              .map((b) => b.toString(16).padStart(2, "0"))
              .join("");
      setError(null);
      post({
        type: "WALLET/SIGN_MESSAGE",
        payload: {
          message: msgStr,
          isHex: typeof message !== "string" || isHex,
        },
        source: WIDGET_SOURCE,
      });
      const res = await waitFor("WALLET/SIGN_MESSAGE_RESULT");
      if (!res.ok) throw new Error(res.error ?? "signMessage failed");
      return res.resultBase64!; // base64 signature
    },
    [post, waitFor]
  );

  const sendTx = React.useCallback(
    async (tx: string | Uint8Array) => {
      const serializedTxBase64 =
        typeof tx === "string" ? tx : bytesToBase64(tx as Uint8Array);
      setError(null);
      post({
        type: "WALLET/SEND_TX",
        payload: { serializedTxBase64 },
        source: WIDGET_SOURCE,
      });
      const res = await waitFor("WALLET/SEND_TX_RESULT");
      if (!res.ok) throw new Error(res.error ?? "sendTx failed");
      return res.txid!;
    },
    [post, waitFor]
  );

  const copyAddress = React.useCallback(async () => {
    const addr = state.publicKeyBase58 ?? "";
    if (!addr) return false;
    try {
      await navigator.clipboard.writeText(addr);
      return true;
    } catch {
      return false;
    }
  }, [state.publicKeyBase58]);

  return {
    // state
    state,
    connected: state.connected,
    pubkey: state.publicKeyBase58,
    connecting,
    working,
    error,

    // actions
    connect,
    disconnect,
    requestState: () =>
      post({ type: "WALLET/REQUEST_STATE", source: WIDGET_SOURCE }),
    signMessage,
    sendTx,
    copyAddress,

    // low-level
    postRaw: post,
    instanceId: instanceIdRef.current,
  };
}
