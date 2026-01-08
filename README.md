# Dex Widgets

Widget-based token swap UI and bridge utilities inspired by Solana DEX flows.
The project ships embeddable React widgets plus a lightweight host bridge script
to talk to wallet providers via postMessage.

## What is included

- SwapWidget: token swap UI with quotes from Jupiter.
- TokenPicker: searchable token list with local + remote search.
- ConnectWalletButton: bridged wallet connect/disconnect UI.
- AuthButton: X (Twitter) login via a host bridge and Firebase Auth.
- Bridge host: a script that lives on the host page and relays wallet/auth
  actions to widgets in iframes.

## Architecture overview

- Widgets (React): live under `src/widgets`. They are framework-agnostic
  components meant to be embedded in a host app or iframe.
- Providers:
  - `TokensProvider` pulls token lists/search from the Jupiter API.
  - `SolanaConnectionProvider` exposes a Solana RPC connection.
  - `AuthProvider` bridges auth state/messages from the host.
- Bridge host: `src/lib/wallet-bridge/wallet-bridge-host.ts` builds into
  `dist/bridge/wallet-bridge-host.js` and should be loaded by the host page.

## Quick start (local development)

```bash
npm install
npm run dev
```

Vite will start the default app entry. The widgets are best explored via
Storybook (once configured) or by importing them into your own app.

## Using the widgets in a React app

Wrap widgets with the required providers:

```tsx
import SwapWidget from "@/widgets/SwapWidget";
import { TokensProvider } from "@/context/TokenContext";
import { SolanaConnectionProvider } from "@/context/SolanaConnectionProvider";
import { AuthProvider } from "@/context/BridgeAuthContext";

export default function Page() {
  return (
    <SolanaConnectionProvider>
      <TokensProvider>
        <AuthProvider>
          <SwapWidget />
        </AuthProvider>
      </TokensProvider>
    </SolanaConnectionProvider>
  );
}
```

Notes:
- `SwapWidget` requires token data and a Solana RPC connection.
- `AuthButton` requires `AuthProvider`.
- `ConnectWalletButton` and `SwapWidget` expect a host bridge to exist if you
  are running inside an iframe.

## Embedding in an iframe (host bridge)

1) Build the bridge script:

```bash
npm run build
```

2) Load the bridge script on the host page:

```html
<script>
  window.DEX_BRIDGE_CONFIG = {
    widgetOrigins: ["https://your-widget-origin.example"],
    debug: true
  };
</script>
<script type="module" src="/dist/bridge/wallet-bridge-host.js"></script>
```

The host bridge validates allowed widget origins and relays wallet/auth
requests to the host's wallet providers.

## Environment variables

These are read via `import.meta.env` at build time:

- `VITE_BASE_API_URL`: backend API base for swap instructions.
- `VITE_BASE_RPC_ENDPOINT_URL`: Solana RPC base URL; used as
  `${VITE_BASE_RPC_ENDPOINT_URL}/rpc/solana`.
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_STORAGE_BUCKET` (optional)
- `VITE_FIREBASE_MESSAGING_SENDER_ID` (optional)

## Scripts

- `npm run dev`: Vite dev server.
- `npm run build`: typecheck + build production assets.
- `npm run preview`: preview Vite build.
- `npm run storybook`: Storybook dev server (requires .storybook config).
- `npm run build-storybook`: Storybook static build.
- `npm run dev:bridge`: watch build of the bridge script for local dev.

## Project layout

```
src/
  api/            # Jupiter + internal API clients
  components/ui/  # UI primitives
  context/        # React providers
  hooks/          # data + bridge hooks
  lib/            # wallet bridge + web3 utilities
  widgets/        # embeddable widgets
```

## Current gaps and TODOs

- Storybook configuration directory (`.storybook`) is referenced but not
  checked in.
- The default `src/App.tsx` is still the Vite starter app and does not render
  any widgets.

## License

TBD
