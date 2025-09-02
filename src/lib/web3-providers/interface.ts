export interface Web3Host<T> {
  connect(): Promise<T>;
  disconnect(): Promise<void>;
  signMessage(message: Uint8Array): Promise<Uint8Array>;
  sendTx(serializedTxBase64: string): Promise<string>;
}
