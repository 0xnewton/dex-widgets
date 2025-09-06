import { FirebaseAuthHost } from "@lib/auth-host/firebase-auth-host";
import { BC_NAME, HOST_SOURCE, WIDGET_SOURCE } from "../config";
import type {
  BridgeConfig,
  HostAuthToWidget,
  HostToWidget,
  SolanaState,
  WidgetToHost,
} from "../types";
import { bytesToBase64, hexToBytes } from "../utils";
import { SolanaHost } from "../web3-host/solana-host";
import type { BridgeAuthState } from "@lib/types/auth";

class WalletBridgeHost {
  private cfg: BridgeConfig;
  private sol: SolanaHost;

  // --- wallet state ---
  private state: SolanaState = {
    connected: false,
    chain: null,
    publicKeyBase58: null,
  };

  // --- broadcast plumbing ---
  private bc: BroadcastChannel | null = null;
  private widgetOrigins = new WeakMap<Window, string>(); // Window -> origin for replies
  private clients = new Set<Window>(); // iterable set of widget windows

  // --- auth ---
  private auth = new FirebaseAuthHost();
  private authState: BridgeAuthState = { authenticated: false, user: null };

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

    // start Firebase auth listener -> keeps authState in sync & broadcasts
    this.auth.init((s) => {
      this.authState = s;
      this.broadcastAuth();
    });

    // initial emits so any already-mounted widgets get something fast
    this.broadcastWallet();
    this.broadcastAuth();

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
    if (!(ev.source && typeof ev.source.postMessage === "function")) return;

    // track the widget window + its origin for future broadcasts/replies
    const win = ev.source as Window;
    this.clients.add(win);
    this.widgetOrigins.set(win, origin);

    try {
      switch (msg.type) {
        case "WALLET/REQUEST_STATE":
          this.sendStateTo(win);
          break;

        case "WALLET/CONNECT":
          await this.handleConnect(win);
          break;

        case "WALLET/DISCONNECT":
          await this.handleDisconnect(win);
          break;

        case "WALLET/SIGN_MESSAGE":
          await this.handleSignMessage(win, msg.payload);
          break;

        case "WALLET/SEND_TX":
          await this.handleSendTx(win, msg.payload);
          break;

        case "WALLET/SIGN_TX":
          await this.handleSignTx(win, msg.payload);
          break;

        case "IFRAME/RESIZE":
          // no-op here
          break;

        // ===== AUTH =====
        case "AUTH/REQUEST_STATE": {
          this.sendAuthStateTo(win, origin);
          break;
        }
        case "AUTH/SIGN_IN": {
          try {
            if (msg.provider === "twitter") {
              await this.auth.signInWithTwitter();
            } else {
              throw new Error("Unsupported provider: " + msg.provider);
            }
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/SIGN_IN_RESULT",
              ok: true,
            });
            // onAuthStateChanged will trigger broadcastAuth()
          } catch (e) {
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/SIGN_IN_RESULT",
              ok: false,
              error: e?.message || String(e),
            });
          }
          break;
        }
        case "AUTH/SIGN_OUT": {
          try {
            await this.auth.signOut();
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/SIGN_OUT_RESULT",
              ok: true,
            });
            // broadcast happens via onAuthStateChanged
          } catch (e) {
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/SIGN_OUT_RESULT",
              ok: false,
              error: e?.message || String(e),
            });
          }
          break;
        }
        case "AUTH/GET_TOKEN": {
          try {
            const token = await this.auth.getFreshIdToken();
            const ok = !!token;
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/TOKEN_RESULT",
              ok,
              token: token ?? null,
              error: ok ? undefined : "No token",
            });
          } catch (e) {
            this.reply(win, {
              source: HOST_SOURCE,
              type: "AUTH/TOKEN_RESULT",
              ok: false,
              error: e?.message || String(e),
            });
          }
          break;
        }
      }
    } catch (e) {
      this.log("Error handling", msg.type, e?.message);
    }
  };

  // ---- wallet ops ----

  private async handleSignTx(
    replyTo: Window,
    payload: { serializedTxBase64: string }
  ) {
    try {
      const { signedBase64, signatureBase58 } = await this.sol.signTx(
        payload.serializedTxBase64
      );
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SIGN_TX_RESULT",
        ok: true,
        signedTxBase64: signedBase64,
        signatureBase58,
      });
    } catch (e) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SIGN_TX_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  private async handleConnect(replyTo: Window) {
    try {
      this.state = await this.sol.connect();
      this.broadcastWallet();
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/CONNECT_RESULT",
        ok: true,
        payload: this.state,
      });
    } catch (e) {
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
      this.broadcastWallet();
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/DISCONNECT_RESULT",
        ok: true,
        payload: this.state,
      });
    } catch (e) {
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
    } catch (e) {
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
    } catch (e) {
      this.reply(replyTo, {
        source: HOST_SOURCE,
        type: "WALLET/SEND_TX_RESULT",
        ok: false,
        error: e?.message || String(e),
      });
    }
  }

  // ---- broadcasting helpers ----

  /** Send wallet state to one known window */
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

  /** Broadcast wallet state to all widgets (windows + BroadcastChannel) */
  private broadcastWallet() {
    const msg: HostToWidget = {
      source: HOST_SOURCE,
      type: "WALLET/STATE",
      payload: this.state,
    };
    this.broadcastToAllWidgets(msg);
  }

  /** Broadcast auth state to all widgets (windows + BroadcastChannel) */
  private broadcastAuth() {
    const msg: HostAuthToWidget = {
      source: HOST_SOURCE,
      type: "AUTH/STATE",
      payload: this.authState,
    };
    this.broadcastToAllWidgets(msg);
  }

  /** Send auth state to exactly one target (using its stored origin) */
  private sendAuthStateTo(target: Window, origin: string) {
    const msg: HostAuthToWidget = {
      source: HOST_SOURCE,
      type: "AUTH/STATE",
      payload: this.authState,
    };
    target.postMessage(msg, origin || "*");
  }

  /** Generic broadcaster: every known iframe + BroadcastChannel */
  private broadcastToAllWidgets(msg: HostToWidget | HostAuthToWidget) {
    // 1) windows we’ve seen (cross-origin safe)
    for (const win of this.clients) {
      const origin = this.widgetOrigins.get(win) || "*";
      this.safePost(win, origin, msg);
    }
    // 2) same-origin BroadcastChannel
    try {
      this.bc?.postMessage(msg);
    } catch {}
  }

  /** Safe postMessage with cleanup if the target went away */
  private safePost(target: Window, origin: string, msg: unknown) {
    try {
      target.postMessage(msg, origin === "null" ? "*" : origin);
    } catch {
      // window likely navigated/closed; drop it
      try {
        this.clients.delete(target);
      } catch {}
      try {
        this.widgetOrigins.delete(target);
      } catch {}
    }
  }

  // ---- misc ----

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
  const cfg = window.DEX_BRIDGE_CONFIG;
  if (!cfg || !Array.isArray(cfg.widgetOrigins) || !cfg.widgetOrigins.length) {
    console.warn("[WalletBridgeHost] Missing widgetOrigins; not started.");
    return;
  }
  const host = new WalletBridgeHost(cfg);
  host.init();
  window.__DEX_WALLET_BRIDGE__ = host;
})();
