import { auth } from "@lib/cloud-config";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  TwitterAuthProvider,
  getIdToken,
  type User,
} from "firebase/auth";
import type { BridgeAuthState } from "@lib/types/auth";
import type { AuthHost } from "./interface";

export class FirebaseAuthHost implements AuthHost {
  private state: BridgeAuthState = { authenticated: false, user: null };
  private unsub?: () => void;
  private onChange?: (s: BridgeAuthState) => void;

  init(onChange: (s: BridgeAuthState) => void) {
    this.onChange = onChange;
    this.unsub = onAuthStateChanged(auth(), (u) => {
      this.state = u ? mapUser(u) : { authenticated: false, user: null };
      this.onChange?.(this.state);
    });
  }
  destroy() {
    try {
      this.unsub?.();
    } catch {}
  }

  getState() {
    return this.state;
  }

  async signInWithTwitter(): Promise<void> {
    const provider = new TwitterAuthProvider();
    provider.setCustomParameters({ force_login: "true" });
    try {
      await signInWithPopup(auth(), provider);
    } catch (popupErr) {
      // Fallback in strict browsers
      await signInWithRedirect(auth(), provider);
    }
  }

  async signOut(): Promise<void> {
    await fbSignOut(auth());
  }

  async getFreshIdToken(): Promise<string | null> {
    const u = auth().currentUser;
    if (!u) return null;
    try {
      return await getIdToken(u, /*forceRefresh*/ true);
    } catch {
      return null;
    }
  }
}

function mapUser(u: User): BridgeAuthState {
  return {
    authenticated: true,
    user: { uid: u.uid, displayName: u.displayName, photoURL: u.photoURL },
  };
}
