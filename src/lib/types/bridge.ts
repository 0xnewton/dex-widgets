import type { HOST_SOURCE, WIDGET_SOURCE } from "../config";

type Chain = "solana";

export interface SolanaState {
  connected: boolean;
  chain: Chain | null; // null when disconnected
  publicKeyBase58: string | null;
}

export interface BridgeConfig {
  widgetOrigins: string[]; // required allowlist
  debug?: boolean;
}

// Widget -> Host
export type WidgetToHost =
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "WALLET/REQUEST_STATE";
    }
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "WALLET/CONNECT";
      chain: "solana";
    }
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "WALLET/DISCONNECT";
    }
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "WALLET/SIGN_MESSAGE";
      payload: { message: string; isHex?: boolean };
    }
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "WALLET/SEND_TX";
      payload: { serializedTxBase64: string };
    }
  | {
      source: typeof WIDGET_SOURCE;
      version?: number;
      instanceId?: string;
      type: "IFRAME/RESIZE";
      height: number;
    };

// Host -> Widget
export type HostToWidget =
  | { source: typeof HOST_SOURCE; type: "WALLET/STATE"; payload: SolanaState }
  | {
      source: typeof HOST_SOURCE;
      type: "WALLET/CONNECT_RESULT";
      ok: boolean;
      error?: string;
      payload?: SolanaState;
    }
  | {
      source: typeof HOST_SOURCE;
      type: "WALLET/DISCONNECT_RESULT";
      ok: boolean;
      error?: string;
      payload?: SolanaState;
    }
  | {
      source: typeof HOST_SOURCE;
      type: "WALLET/SIGN_MESSAGE_RESULT";
      ok: boolean;
      error?: string;
      resultBase64?: string;
    }
  | {
      source: typeof HOST_SOURCE;
      type: "WALLET/SEND_TX_RESULT";
      ok: boolean;
      error?: string;
      txid?: string;
    };

// Ambient typings
declare global {
  interface Window {
    DEX_BRIDGE_CONFIG?: BridgeConfig;
    phantom?: { solana?: any };
    solana?: any; // Wallet Standard compatible injection (top page)
    __DEX_WALLET_BRIDGE__?: any; // for debugging
  }
}
