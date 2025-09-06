import type { HOST_SOURCE, WIDGET_SOURCE } from "../config";
import type { BridgeAuthState } from "./auth";

// Ambient typings
declare global {
  interface Window {
    DEX_BRIDGE_CONFIG?: BridgeConfig;
    phantom?: { solana?: any };
    solana?: any; // Wallet Standard compatible injection (top page)
    __DEX_WALLET_BRIDGE__?: any; // for debugging
  }
}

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
    }
  | {
      source: typeof WIDGET_SOURCE;
      type: "WALLET/SIGN_TX";
      payload: { serializedTxBase64: string };
    }
  | WidgetAuthToHost;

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
    }
  | {
      source: typeof HOST_SOURCE;
      type: "WALLET/SIGN_TX_RESULT";
      ok: boolean;
      error?: string;
      signedTxBase64?: string;
      signatureBase58?: string;
    }
  | HostAuthToWidget;

export type HostAuthToWidget =
  | { source: typeof HOST_SOURCE; type: "AUTH/STATE"; payload: BridgeAuthState }
  | {
      source: typeof HOST_SOURCE;
      type: "AUTH/SIGN_IN_RESULT";
      ok: boolean;
      error?: string;
    }
  | {
      source: typeof HOST_SOURCE;
      type: "AUTH/SIGN_OUT_RESULT";
      ok: boolean;
      error?: string;
    }
  | {
      source: typeof HOST_SOURCE;
      type: "AUTH/TOKEN_RESULT";
      ok: boolean;
      token?: string | null;
      error?: string;
    };

export type WidgetAuthToHost =
  | { source: typeof WIDGET_SOURCE; type: "AUTH/REQUEST_STATE" }
  | { source: typeof WIDGET_SOURCE; type: "AUTH/SIGN_IN"; provider: "twitter" }
  | { source: typeof WIDGET_SOURCE; type: "AUTH/SIGN_OUT" }
  | {
      source: typeof WIDGET_SOURCE;
      type: "AUTH/GET_TOKEN";
    };
