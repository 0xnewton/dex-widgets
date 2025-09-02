import { BC_NAME, HOST_SOURCE, WIDGET_SOURCE } from "../config";
import type {
  BridgeConfig,
  HostToWidget,
  SolanaState,
  WidgetToHost,
} from "../types";
import { bytesToBase64, hexToBytes } from "../utils";
import { SolanaHost } from "../web3-providers/solana-host";

class WalletBridgeHost {
  private cfg: BridgeConfig;
  private sol: SolanaHost;
  private state: SolanaState = {
    connected: false,
    chain: null,
    publicKeyBase58: null,
  };
  private bc: BroadcastChannel | null = null;
  private widgetOrigins = new WeakMap<Window, string>();

  constructor(cfg: BridgeConfig) {
    this.cfg = cfg;
    this.sol = new SolanaHost();
    if ("BroadcastChannel" in window) {
      try {
        this.bc = new BroadcastChannel(BC_NAME);
      } catch {}
    }
  }

  init() {
    window.addEventListener("message", this.onMessage);
    this.broadcastState();
    this.log("Solana WalletBridgeHost initialized");
  }

  destroy() {
    window.removeEventListener("message", this.onMessage);
    try {
      this.bc?.close();
    } catch {}
  }

  private onMessage = async (ev: MessageEvent) => {
    const origin = ev.origin;
    const msg: WidgetToHost = ev.data;

    if (!msg || msg.source !== WIDGET_SOURCE) return;
    if (!this.isAllowed(origin)) return this.log("Blocked origin", origin);
    if (!(ev.source && typeof (ev.source as any).postMessage === "function"))
      return;

    this.widgetOrigins.set(ev.source as Window, origin);

    try {
      switch (msg.type) {
        case "WALLET/REQUEST_STATE":
          this.sendStateTo(ev.source as Window);
          break;
        case "WALLET/CONNECT":
          await this.handleConnect(ev.source as Window);
          break;
        case "WALLET/DISCONNECT":
          await this.handleDisconnect(ev.source as Window);
          break;
        case "WALLET/SIGN_MESSAGE":
          await this.handleSignMessage(ev.source as Window, msg.payload);
          break;
        case "WALLET/SEND_TX":
          await this.handleSendTx(ev.source as Window, msg.payload);
          break;
        case "IFRAME/RESIZE":
          break;
      }
    } catch (e: any) {
      this.log("Error handling", (msg as any).type, e?.message);
    }
  };

  private async handleConnect(replyTo: Window) {
    try {
      this.state = await this.sol.connect();
      this.broadcastState();
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/CONNECT_RESULT",
        ok: true,
        payload: this.state,
      });
    } catch (e: any) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/CONNECT_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  private async handleDisconnect(replyTo: Window) {
    try {
      await this.sol.disconnect();
      this.state = { connected: false, chain: null, publicKeyBase58: null };
      this.broadcastState();
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/DISCONNECT_RESULT",
        ok: true,
        payload: this.state,
      });
    } catch (e: any) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/DISCONNECT_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  private async handleSignMessage(
    replyTo: Window,
    payload: { message: string; isHex?: boolean }
  ) {
    try {
      const bytes = payload.isHex
        ? hexToBytes(payload.message)
        : new TextEncoder().encode(payload.message);
      const sig = await this.sol.signMessage(bytes);
      const resultBase64 = bytesToBase64(sig);
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SIGN_MESSAGE_RESULT",
        ok: true,
        resultBase64,
      });
    } catch (e: any) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SIGN_MESSAGE_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  private async handleSendTx(
    replyTo: Window,
    payload: { serializedTxBase64: string }
  ) {
    try {
      const txid = await this.sol.sendTx(payload.serializedTxBase64);
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SEND_TX_RESULT",
        ok: true,
        txid,
      });
    } catch (e: any) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SEND_TX_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  private broadcastState() {
    try {
      this.bc?.postMessage({ type: "WALLET/STATE", payload: this.state });
    } catch {}
  }

  private sendStateTo(target: Window) {
    const origin = this.widgetOrigins.get(target) || "*";
    target.postMessage(
      {
        source: HOST_SOURCE,
        type: "WALLET/STATE",
        payload: this.state,
      } as HostToWidget,
      origin
    );
  }

  private reply(target: Window, msg: HostToWidget) {
    const origin = this.widgetOrigins.get(target) || "*";
    target.postMessage(msg, origin);
  }

  private isAllowed(origin: string) {
    return (
      Array.isArray(this.cfg.widgetOrigins) &&
      this.cfg.widgetOrigins.includes(origin)
    );
  }
  private log(...args: any[]) {
    if (this.cfg.debug) console.debug("[WalletBridgeHost]", ...args);
  }
}

export { WalletBridgeHost };

// Auto-init when loaded as a script (kept out of widgets)
(() => {
  if (typeof window === "undefined") return;
  const cfg = (window as any).DEX_BRIDGE_CONFIG;
  if (!cfg || !Array.isArray(cfg.widgetOrigins) || !cfg.widgetOrigins.length) {
    console.warn("[WalletBridgeHost] Missing widgetOrigins; not started.");
    return;
  }
  const host = new WalletBridgeHost(cfg);
  host.init();
  (window as any).__DEX_WALLET_BRIDGE__ = host;
})();
