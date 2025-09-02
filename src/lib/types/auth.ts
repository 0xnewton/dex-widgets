export type BridgeAuthState = {
  authenticated: boolean;
  user: {
    uid: string;
    displayName?: string | null;
    photoURL?: string | null;
  } | null;
};
