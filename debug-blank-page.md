# Debug Session: blank-page

Status: OPEN

## Symptom
- Public tunnel opens, but the app shows a white blank page.

## Initial Hypotheses
- A runtime exception is thrown during React bootstrap before the first render completes.
- An import/export mismatch causes a module load failure in the client bundle.
- A route-level component crashes immediately on mount due to missing env/config data.
- Firebase initialization or auth context throws synchronously and prevents the app tree from mounting.
- CSS is loading but the root React node is not rendering because the entry file fails before `createRoot(...).render(...)`.

## Evidence Plan
- Add non-business instrumentation around app bootstrap and top-level render path.
- Start a debug server and collect client-side logs through HTTP.
- Reproduce via the current tunnel and inspect captured logs before making any logic fix.

## Evidence Collected
- User console showed `GET ... /src/index.css ... 502 (Bad Gateway)` and `GET ... /src/App.jsx ... 502` through the Vite dev tunnel.
- User console also showed Vite websocket failures, confirming the blank page was caused by tunneling a dev server unreliably rather than a React render crash.
- Switching to `vite preview` exposed a new blocking message: `Blocked request. This host ("...tunnelmole.net") is not allowed. To allow this host, add it to preview.allowedHosts in vite.config.js.`
- After adding `.tunnelmole.net` to `preview.allowedHosts` and restarting preview, the root page and built JS asset both loaded successfully through the public URL.

## Confirmed Root Cause
- The blank page was caused by tunnel/proxy delivery issues, not app business logic:
  - `loca.lt` intermittently failed to deliver Vite dev assets.
  - `vite preview` initially blocked the Tunnelmole hostname until `preview.allowedHosts` was configured.

## Fix Applied
- Added `preview.allowedHosts: ['.loca.lt', '.tunnelmole.net']` in `vite.config.js`.
- Served the built app with `vite preview` on port `4176`.
- Replaced the unstable LocalTunnel path with a verified Tunnelmole URL.
