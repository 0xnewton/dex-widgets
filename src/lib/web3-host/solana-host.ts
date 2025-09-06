import type { SolanaState } from "../types";
import { base64ToBytes, bytesToBase64 } from "../utils";
import type { Web3Host } from "./interface";
import { getWallets } from "@wallet-standard/app";
import type { Wallet } from "@wallet-standard/base";
import {
  isStandardConnectWallet,
  isStandardDisconnectWallet,
  isStandardEventsWallet,
  isSolanaSignMessageWallet,
  isSolanaSignTransactionWallet,
  isSolanaSignAndSendTransactionWallet,
  dedupeByName,
  isSolanaStandardWallet,
} from "./utils";

const LS_PREFERRED = "dex:sol:preferredWalletName";

export class SolanaHost implements Web3Host<SolanaState> {
  private onChange: ((s: SolanaState) => void) | null = null;
  private walletsApi = getWallets(); // enumerates + listens
  private wallet: Wallet | null = null; // selected wallet
  private accountAddress: string | null = null; // selected account (base58)

  init(onChange: (s: SolanaState) => void) {
    this.onChange = onChange;

    // keep list fresh as wallets register/unregister
    this.walletsApi.on("register", () => {
      /* no-op; you could update a cache */
    });
    this.walletsApi.on("unregister", () => {
      /* no-op */
    });
  }

  /** Attempt to silently restore a session (no prompts) */
  async tryRehydrate(): Promise<SolanaState | null> {
    // 1) prefer previously chosen wallet by name
    const preferred = localStorage.getItem(LS_PREFERRED);
    const list = this.listWallets();
    let chosen = preferred ? list.find((w) => w.name === preferred) : undefined;

    // 2) or any wallet that already exposes authorized accounts
    if (!chosen) chosen = list.find((w) => (w.accounts?.length ?? 0) > 0);

    // 3) or legacy Phantom injection as a last resort
    if (!chosen && window.phantom?.solana) {
      const a = window.phantom.solana;
      try {
        if (a.isConnected && a.publicKey) {
          this.wallet = null;
          this.accountAddress =
            a.publicKey.toBase58?.() ?? a.publicKey?.toString?.() ?? null;
          this.emit();
          return this.snapshot();
        }
        await a.connect?.({ onlyIfTrusted: true }); // silent reconnect
        this.wallet = null;
        this.accountAddress = a.publicKey?.toBase58?.() ?? null;
        this.emit();
        return this.snapshot();
      } catch {
        /* swallow */
      }
    }

    if (chosen) {
      this.wallet = chosen;
      this.accountAddress = chosen.accounts?.[0]?.address ?? null; // authorized appears automatically
      this.attachWalletEvents();
      this.emit();
      return this.snapshot();
    }
    return null;
  }

  /** Connect with a user picker if needed */
  async connect(opts?: { forcePicker?: boolean }): Promise<SolanaState> {
    const list = this.listWallets(); // already filtered + deduped
    const preferred = localStorage.getItem(LS_PREFERRED) || undefined;

    let w: Wallet | null = null;

    // 1) Use last chosen wallet unless caller forces the picker
    if (!opts?.forcePicker && preferred) {
      w =
        list.find((x) => x.name.toLowerCase() === preferred.toLowerCase()) ??
        null;
    }

    // 2) If no preferred (or not found), decide whether to show picker
    if (!w) {
      if (list.length === 0) {
        // Legacy fallback: Phantom-style injection
        const a = window.phantom?.solana ?? window.solana;
        if (!a?.connect) throw new Error("No Solana wallet detected.");
        await a.connect();
        this.wallet = null;
        this.accountAddress = a.publicKey?.toBase58?.() ?? null;
        // remember Phantom as the preferred wallet for next time
        if (window.phantom?.solana)
          localStorage.setItem(LS_PREFERRED, "Phantom");
        this.attachLegacyEvents(a);
        this.emit();
        return this.snapshot();
      }

      // If there’s exactly one Standard wallet and we’re not forcing the picker, just use it
      if (list.length === 1 && !opts?.forcePicker) {
        w = list[0];
      } else {
        // Multiple wallets (or caller asked) → show the chooser
        w = await showWalletPicker(list as readonly Wallet[]);
      }
    }

    // 3) Standard connect
    if (isStandardConnectWallet(w)) {
      await w.features["standard:connect"].connect(); // will no-op if already authorized
      this.wallet = w;
      this.accountAddress = w.accounts?.[0]?.address ?? null;
      localStorage.setItem(LS_PREFERRED, w.name); // persist last choice
      this.attachWalletEvents();
      this.emit();
      return this.snapshot();
    }

    // 4) Final legacy fallback (very rare if we reached here)
    const a = window.phantom?.solana ?? window.solana;
    if (a?.connect) {
      await a.connect();
      this.wallet = null;
      this.accountAddress = a.publicKey?.toBase58?.() ?? null;
      if (window.phantom?.solana) localStorage.setItem(LS_PREFERRED, "Phantom");
      this.attachLegacyEvents(a);
      this.emit();
      return this.snapshot();
    }

    throw new Error("No compatible connect method found.");
  }

  private attachLegacyEvents(a: any) {
    try {
      a?.on?.("connect", () => {
        this.accountAddress = a.publicKey?.toBase58?.() ?? null;
        this.emit();
      });
      a?.on?.("disconnect", () => {
        this.accountAddress = null;
        this.emit();
      });
      a?.on?.("accountChanged", () => {
        this.accountAddress = a.publicKey?.toBase58?.() ?? null;
        this.emit();
      });
    } catch {}
  }

  async disconnect(): Promise<void> {
    // standard disconnect if available
    if (this.wallet && isStandardDisconnectWallet(this.wallet)) {
      try {
        await this.wallet.features["standard:disconnect"].disconnect();
      } catch {}
    }

    this.wallet = null;
    this.accountAddress = null;

    // also try legacy
    try {
      await window.phantom?.solana?.disconnect?.();
    } catch {}

    this.emit();
  }

  // --- helpers ---

  private emit() {
    this.onChange?.(this.snapshot());
  }

  private snapshot(): SolanaState {
    const connected = !!this.accountAddress;
    return {
      connected,
      chain: connected ? "solana" : null,
      publicKeyBase58: this.accountAddress,
    };
  }

  private detachEvents?: () => void;
  private attachWalletEvents() {
    this.detachEvents?.();

    if (this.wallet && isStandardEventsWallet(this.wallet)) {
      const { on } = this.wallet.features["standard:events"];
      const off1 = on("accountsChanged", () => {
        this.accountAddress = this.wallet?.accounts?.[0]?.address ?? null;
        this.emit();
      });
      this.detachEvents = () => {
        try {
          off1();
        } catch {}
      };
    } else {
      this.detachEvents = undefined;
    }
  }

  /** Sign an arbitrary message (Uint8Array in, Uint8Array out) */
  async signMessage(message: Uint8Array): Promise<Uint8Array> {
    // 1) Wallet Standard
    if (this.wallet && isSolanaSignMessageWallet(this.wallet)) {
      const acc = this.wallet.accounts?.[0];
      if (!acc) throw new Error("No account selected");
      const { signMessage } = this.wallet.features["solana:signMessage"];
      const res = await signMessage({ account: acc, message });
      const sig: Uint8Array =
        res?.signature ??
        res?.signatures?.[0]?.signature ??
        res?.[0]?.signature ??
        res;
      if (!(sig instanceof Uint8Array))
        throw new Error("Unexpected signature format");
      return sig;
    }

    // 2) Phantom / legacy provider
    const a = window.phantom?.solana ?? window.solana;
    if (a?.signMessage) {
      const r = await a.signMessage(message, "utf8");
      return r?.signature ?? r;
    }

    throw new Error("signMessage not supported by the selected wallet");
  }

  /** Sign a base64-serialized transaction and return signed bytes (no send) */
  async signTx(
    serializedTxBase64: string
  ): Promise<{ signedBase64: string; signatureBase58?: string }> {
    const txBytes = base64ToBytes(serializedTxBase64);

    // Wallet Standard: signTransaction
    if (this.wallet && isSolanaSignTransactionWallet(this.wallet)) {
      const acc = this.wallet.accounts?.[0];
      if (!acc) throw new Error("No account selected");
      const { signTransaction } =
        this.wallet.features["solana:signTransaction"];
      const res = await signTransaction({ account: acc, transaction: txBytes });

      // Wallets return either { signedTransaction } or a Uint8Array
      const raw: Uint8Array = res?.signedTransaction ?? res?.transaction ?? res;
      if (!(raw instanceof Uint8Array))
        throw new Error("Unexpected signTransaction result");

      // If you want to extract the first signature, you’d need to parse bytes (optional).
      // Leaving signatureBase58 undefined to keep things wallet-agnostic.
      return { signedBase64: bytesToBase64(raw) };
    }

    // Legacy Phantom: signTransaction
    const a = window.phantom?.solana ?? window.solana;
    if (a?.signTransaction) {
      const signed = await a.signTransaction(txBytes);
      // Some providers return an object with serialize(); others return raw bytes
      const raw = signed?.serialize
        ? signed.serialize()
        : signed?.raw || signed;
      return { signedBase64: bytesToBase64(raw) };
    }

    // If a wallet only supports signAndSendTransaction, we cannot “sign-only”.
    if (this.wallet && isSolanaSignAndSendTransactionWallet(this.wallet)) {
      throw new Error(
        "This wallet does not support sign-only. Enable signTransaction or pick another wallet."
      );
    }

    throw new Error("No compatible signTransaction available");
  }

  /** Send a base64-serialized transaction; prefers signAndSend if available */
  async sendTx(serializedTxBase64: string): Promise<string> {
    const txBytes = base64ToBytes(serializedTxBase64);

    if (this.wallet && isSolanaSignAndSendTransactionWallet(this.wallet)) {
      const acc = this.wallet.accounts?.[0];
      if (!acc) throw new Error("No account selected");
      const { signAndSendTransaction } =
        this.wallet.features["solana:signAndSendTransaction"];
      const res = await signAndSendTransaction({
        account: acc,
        transaction: txBytes,
      });
      const sig: string = res?.signature ?? res;
      if (typeof sig !== "string")
        throw new Error("Unexpected signature format");
      return sig;
    }

    if (this.wallet && isSolanaSignTransactionWallet(this.wallet)) {
      const acc = this.wallet.accounts?.[0];
      if (!acc) throw new Error("No account selected");
      const { signTransaction } =
        this.wallet.features["solana:signTransaction"];
      const signed = await signTransaction({
        account: acc,
        transaction: txBytes,
      });
      const raw: Uint8Array =
        signed?.signedTransaction ?? signed?.transaction ?? signed;
      const provider = window.solana ?? window.phantom?.solana;
      if (!provider?.request)
        throw new Error("No provider.request to send transaction");
      const txid: string = await provider.request({
        method: "sendTransaction",
        params: [bytesToBase64(raw), { skipPreflight: false }],
      });
      return txid;
    }

    // 3) Phantom / legacy: signAndSendTransaction or signTransaction
    const a = window.phantom?.solana ?? window.solana;
    if (a?.signAndSendTransaction) {
      const res = await a.signAndSendTransaction(txBytes);
      return res?.signature || res?.txid || res;
    }
    if (a?.signTransaction) {
      const signed = await a.signTransaction(txBytes);
      const raw = signed?.serialize
        ? signed.serialize()
        : signed?.raw || signed;
      if (!a?.request)
        throw new Error("No provider.request to send transaction");
      const sig: string = await a.request({
        method: "sendTransaction",
        params: [bytesToBase64(raw), { skipPreflight: false }],
      });
      return sig;
    }

    throw new Error("sendTx not supported by the selected wallet");
  }

  private listWallets(): Wallet[] {
    const allWallets = this.walletsApi.get();
    const validWallets = dedupeByName(
      allWallets.filter(isSolanaStandardWallet)
    );
    return validWallets;
  }
}

/** Very small top-level chooser UI (runs in host; single click = user gesture) */
function showWalletPicker(list: readonly Wallet[]): Promise<Wallet> {
  return new Promise((resolve, reject) => {
    const wrap = document.createElement("div");
    wrap.style.cssText =
      "position:fixed;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.45);z-index:2147483647";
    const items = list
      .map(
        (w) => `
      <button data-name="${
        w.name
      }" style="display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid #ddd;background:#fff;cursor:pointer">
        <img src="${
          w.icon || ""
        }" style="width:20px;height:20px;border-radius:4px;object-fit:contain" onerror="this.style.display='none'"/>
        <span>${w.name}</span>
      </button>`
      )
      .join("");

    wrap.innerHTML = `
      <div style="padding:16px 18px;background:white;border-radius:14px;min-width:280px;font:14px system-ui;color:#111">
        <div style="font-weight:600;margin-bottom:10px">Choose a wallet</div>
        <div style="display:grid;gap:8px">${items}</div>
      </div>`;
    document.body.appendChild(wrap);

    wrap.querySelectorAll("button[data-name]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = (btn as HTMLButtonElement).dataset.name!;
        const w = list.find((x) => x.name === name)!;
        document.body.removeChild(wrap);
        resolve(w);
      });
    });

    // click outside to cancel
    wrap.addEventListener(
      "click",
      (e) => {
        if (e.target === wrap) {
          document.body.removeChild(wrap);
          reject(new Error("cancelled"));
        }
      },
      { once: true }
    );
  });
}
