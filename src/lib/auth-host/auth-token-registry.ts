export type TokenProvider = () => Promise<string | null>;

let _provider: TokenProvider | null = null;

export function setTokenProvider(provider: TokenProvider) {
  _provider = provider;
}

export function hasTokenProvider() {
  return _provider != null;
}

export async function getFreshToken(): Promise<string | null> {
  if (!_provider) return null;
  return _provider();
}
