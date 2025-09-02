import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@ui";
import { HOST_SOURCE, WIDGET_SOURCE } from "@lib/config";
import { randomId, shorten } from "@lib/utils";
import type { HostToWidget, SolanaState } from "@lib/types";
import type { WidgetMsg } from "./types";

const ConnectWalletButton = () => {
  const instanceIdRef = useRef<string>(randomId());
  const [state, setState] = useState<SolanaState>({
    connected: false,
    chain: null,
    publicKeyBase58: null,
  });
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const post = useCallback((msg: WidgetMsg) => {
    window.parent.postMessage(
      { source: WIDGET_SOURCE, instanceId: instanceIdRef.current, ...msg },
      "*"
    );
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      const msg = ev.data as HostToWidget;
      if (!msg || (msg as any).source !== HOST_SOURCE) return;

      switch (msg.type) {
        case "WALLET/STATE":
          setState(msg.payload);
          break;
        case "WALLET/CONNECT_RESULT":
          setConnecting(false);
          if (!msg.ok) setError(msg.error ?? "Failed to connect");
          if (msg.payload) setState(msg.payload);
          break;
        case "WALLET/DISCONNECT_RESULT":
          if (!msg.ok) setError(msg.error ?? "Failed to disconnect");
          if (msg.payload) setState(msg.payload);
          break;
      }
    }

    window.addEventListener("message", onMessage);
    post({ type: "WALLET/REQUEST_STATE" });
    return () => window.removeEventListener("message", onMessage);
  }, [post]);

  const onConnect = () => {
    setError(null);
    setConnecting(true);
    post({ type: "WALLET/CONNECT", chain: "solana" });
  };

  const onDisconnect = () => {
    setError(null);
    post({ type: "WALLET/DISCONNECT" });
  };

  const copyAddress = async () => {
    const addr = state.publicKeyBase58 ?? "";
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="grid gap-2 font-sans text-fg">
      {state.connected ? (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-sm shadow-soft ring-1 ring-inset ring-border">
            <span className="tabular-nums">
              {shorten(state.publicKeyBase58 || "")}
            </span>
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={copyAddress}
            title="Copy address"
          >
            {copied ? "Copied" : "Copy"}
          </Button>

          <Button variant="ghost" size="sm" onClick={onDisconnect}>
            Disconnect
          </Button>
        </div>
      ) : (
        <Button
          variant="primary"
          size="md"
          disabled={connecting}
          onClick={onConnect}
          aria-busy={connecting}
          className="gap-2"
          loading={connecting}
        >
          {connecting ? "Connecting…" : "Connect Wallet"}
        </Button>
      )}

      {error && (
        <div role="status" className="text-xs text-destructive">
          {error}
        </div>
      )}
    </div>
  );
};

export default ConnectWalletButton;
