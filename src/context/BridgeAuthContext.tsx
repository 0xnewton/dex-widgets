import { BC_NAME, HOST_SOURCE, WIDGET_SOURCE } from "@lib/config";
import type { HostAuthToWidget } from "@lib/types";
import type { BridgeAuthState } from "@lib/types/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AuthContextValue = {
  user: BridgeAuthState["user"];
  isAuthenticated: boolean;
  loading: boolean;
  working: boolean;
  error: string | null;
  loginWithX: () => Promise<void>;
  logout: () => Promise<void>;
  getFreshIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function postToHost(msg: any) {
  window.parent?.postMessage({ source: WIDGET_SOURCE, ...msg }, "*");
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [auth, setAuth] = useState<BridgeAuthState>({
    authenticated: false,
    user: null,
  });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const m = ev.data as HostAuthToWidget;
      if (!m || (m as any).source !== HOST_SOURCE) return;

      switch (m.type) {
        case "AUTH/STATE":
          setAuth(m.payload);
          setLoading(false);
          break;
        case "AUTH/SIGN_IN_RESULT":
          setWorking(false);
          if (!m.ok) setError(m.error ?? "Sign-in failed");
          break;
        case "AUTH/SIGN_OUT_RESULT":
          setWorking(false);
          if (!m.ok) setError(m.error ?? "Sign-out failed");
          break;
      }
    };

    window.addEventListener("message", onMessage);

    // Same-origin dev convenience: BroadcastChannel (optional)
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(BC_NAME);
      bc.addEventListener("message", onMessage as any);
    } catch {}

    // request initial state
    postToHost({ type: "AUTH/REQUEST_STATE" });

    return () => {
      window.removeEventListener("message", onMessage);
      try {
        bc?.removeEventListener("message", onMessage as any);
        bc?.close();
      } catch {}
    };
  }, []);

  const loginWithX = useCallback(async () => {
    setError(null);
    setWorking(true);
    postToHost({ type: "AUTH/SIGN_IN", provider: "twitter" });
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    setWorking(true);
    postToHost({ type: "AUTH/SIGN_OUT" });
  }, []);

  const getFreshIdToken = useCallback(async () => {
    return await new Promise<string | null>((resolve) => {
      const once = (ev: MessageEvent) => {
        const m = ev.data as HostAuthToWidget;
        if (!m || (m as any).source !== HOST_SOURCE) return;
        if (m.type === "AUTH/TOKEN_RESULT") {
          window.removeEventListener("message", once);
          resolve(m.ok ? m.token ?? null : null);
        }
      };
      window.addEventListener("message", once);
      postToHost({ type: "AUTH/GET_TOKEN" });
    });
  }, []);

  const value: AuthContextValue = {
    user: auth.user,
    isAuthenticated: auth.authenticated,
    loading,
    working,
    error,
    loginWithX,
    logout,
    getFreshIdToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
