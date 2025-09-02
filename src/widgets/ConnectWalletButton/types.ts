type MsgRequest = { type: "WALLET/REQUEST_STATE" };
type MsgConnect = { type: "WALLET/CONNECT"; chain: "solana" };
type MsgDisconnect = { type: "WALLET/DISCONNECT" };
export type WidgetMsg = MsgRequest | MsgConnect | MsgDisconnect;
