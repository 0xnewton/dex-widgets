export const base64ToBytes = (b64: string): Uint8Array => {
  if (typeof atob === "function") {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // @ts-ignore Node fallback
  return Uint8Array.from(Buffer.from(b64, "base64"));
};

export const bytesToBase64 = (bytes: Uint8Array): string => {
  if (typeof btoa === "function") {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  // @ts-ignore Node fallback
  return Buffer.from(bytes).toString("base64");
};

export const hexToBytes = (hex: string): Uint8Array => {
  const s = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (s.length % 2) throw new Error("Invalid hex");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < s.length; i += 2)
    out[i / 2] = parseInt(s.slice(i, i + 2), 16);
  return out;
};

export const shorten = (b58: string) => {
  return b58 ? b58.slice(0, 4) + "…" + b58.slice(-4) : "";
};
