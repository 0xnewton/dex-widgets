import type { SolanaState } from "../types";
import { base64ToBytes, bytesToBase64 } from "../utils";
import type { Web3Host } from "./interface";

class SolanaHost implements Web3Host<SolanaState> {
  private adapter: any | null = null; // Phantom or Wallet-Standard provider

  private pickAdapter(): any | null {
    if (window.phantom?.solana) return window.phantom.solana;
    if (window.solana) return window.solana;
    return null;
  }

  async connect(): Promise<SolanaState> {
    this.adapter = this.pickAdapter();
    if (!this.adapter)
      throw new Error("No Solana wallet detected in top page.");

    await this.adapter.connect?.();

    const pubkey =
      this.adapter.publicKey?.toBase58?.() ||
      this.adapter.publicKey?.toString?.() ||
      null;
    if (!pubkey) throw new Error("Connected but no public key available");

    return { connected: true, chain: "solana", publicKeyBase58: pubkey };
  }

  async disconnect(): Promise<void> {
    if (this.adapter?.disconnect) {
      try {
        await this.adapter.disconnect();
      } catch {}
    }
    this.adapter = null;
  }

  async signMessage(message: Uint8Array): Promise<Uint8Array> {
    if (!this.adapter?.signMessage)
      throw new Error("Wallet does not support signMessage");
    const result = await this.adapter.signMessage(message, "utf8");
    return result?.signature ?? result;
  }

  async sendTx(serializedTxBase64: string): Promise<string> {
    if (!this.adapter) throw new Error("Not connected");

    if (this.adapter.signAndSendTransaction) {
      const txBytes = base64ToBytes(serializedTxBase64);
      const res = await this.adapter.signAndSendTransaction(txBytes);
      return res?.signature || res?.txid || res;
    }

    if (!this.adapter.signTransaction)
      throw new Error("signAndSendTransaction not available");
    const txBytes = base64ToBytes(serializedTxBase64);
    const signed = await this.adapter.signTransaction(txBytes);
    const raw = signed?.serialize ? signed.serialize() : signed?.raw || signed;

    const provider = window.solana || this.adapter;
    if (!provider?.request)
      throw new Error("No provider.request to send transaction");

    const sig: string = await provider.request({
      method: "sendTransaction",
      params: [bytesToBase64(raw), { skipPreflight: false }],
    });
    return sig;
  }
}

export { SolanaHost };
