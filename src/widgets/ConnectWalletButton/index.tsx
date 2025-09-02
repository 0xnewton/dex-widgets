import { Button } from "@ui";
import { shorten } from "@lib/utils";
import { useBridgedWallet } from "@/hooks/useBridgedWallet";
import { useState } from "react";

const ConnectWalletButton = () => {
  const {
    connected,
    pubkey,
    connecting,
    error,
    connect,
    disconnect,
    copyAddress,
  } = useBridgedWallet();

  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    if (await copyAddress()) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  return (
    <div className="grid gap-2 font-sans text-fg">
      {connected ? (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-sm shadow-soft ring-1 ring-inset ring-border">
            <span className="tabular-nums">{shorten(pubkey || "")}</span>
          </span>

          <Button
            variant="ghost"
            size="sm"
            onClick={onCopy}
            title="Copy address"
          >
            {copied ? "Copied" : "Copy"}
          </Button>

          <Button variant="ghost" size="sm" onClick={() => disconnect()}>
            Disconnect
          </Button>
        </div>
      ) : (
        <Button
          variant="primary"
          size="md"
          disabled={connecting}
          onClick={() => connect()}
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
