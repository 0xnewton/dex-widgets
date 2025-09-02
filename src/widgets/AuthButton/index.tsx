import { useAuth } from "@/context/BridgeAuthContext";
import { Button } from "@ui";

export default function AuthButton() {
  const { isAuthenticated, user, loading, working, error, loginWithX, logout } =
    useAuth();

  if (loading)
    return <div className="text-sm text-muted-fg">Checking session…</div>;

  return (
    <div className="grid gap-2">
      {isAuthenticated ? (
        <div className="flex items-center gap-2">
          {user?.photoURL && (
            <img src={user.photoURL} alt="" className="h-6 w-6 rounded-full" />
          )}
          <span className="text-sm">{user?.displayName || user?.uid}</span>
          <Button variant="ghost" size="sm" onClick={logout} disabled={working}>
            {working ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      ) : (
        <Button variant="primary" onClick={loginWithX} disabled={working}>
          {working ? "Signing in…" : "Sign in with X"}
        </Button>
      )}
      {error && <div className="text-xs text-destructive">{error}</div>}
    </div>
  );
}
