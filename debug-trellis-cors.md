# Debug Session: trellis-cors
- **Status**: [OPEN]
- **Issue**: TRELLIS 3D generation fails on deployed Hosting with a CORS error while fetching Hugging Face Space config.
- **Debug Server**: http://127.0.0.1:7777/event
- **Log File**: .dbg/trae-debug-log-trellis-cors.ndjson

## Reproduction Steps
1. Open the deployed app on Firebase Hosting.
2. Create or edit a dish and trigger 3D model generation.
3. Observe the browser console error on `https://microsoft-trellis-2.hf.space/config`.

## Hypotheses & Verification
| ID | Hypothesis | Likelihood | Effort | Evidence |
|----|------------|------------|--------|----------|
| A | `@gradio/client` requests the Space config with credentials, but the HF Space response does not allow credentialed CORS from Hosting. | High | Low | Confirmed by browser console preflight error on `hf.space/config`. |
| B | `Client.connect('microsoft/TRELLIS.2')` fails before any generation endpoint is reached. | High | Low | Confirmed by stack trace at `Client.connect` and absence of later endpoint success. |
| C | The failure reproduces on deployed Hosting and may differ from localhost behavior. | Med | Low | Confirmed: Node terminal `Client.connect('microsoft/TRELLIS.2')` succeeds, browser Hosting path fails. |
| D | The Three.js duplicate-instance warning is unrelated to the failed 3D generation request. | High | Low | Confirmed: warning is separate from the CORS stack and does not block Node-side connect. |
| E | The production-safe solution will require a same-origin/server-side proxy instead of direct browser calls to the HF Space. | Med | Med | Confirmed by successful Node connect and browser CORS failure. |
| F | Cloudflare Workers free runtime can proxy the request but cannot stay within CPU/runtime limits for a full TRELLIS generation. | High | Low | Confirmed by Worker error 1102 and Wrangler tail CPU-limit logs. |

## Log Evidence
- Browser console: `Access to fetch at 'https://microsoft-trellis-2.hf.space/config' ... blocked by CORS policy ... 'Access-Control-Allow-Credentials' header ... must be 'true'`.
- Browser stack: `3D generation failed: Error: TypeError: Failed to fetch` during `Client.connect`.
- Local debug server health remained up with `log_count: 0`, which is consistent with the hosted HTTPS page being unable to report to local HTTP collector.
- Terminal evidence: `node -e "... Client.connect('microsoft/TRELLIS.2') ..."` returned `CONNECT_OK`.
- Deployment evidence: Firebase Functions deploy failed because project `technorphic-menu` is not on Blaze, so the server-side proxy cannot be deployed on the current plan.
- Worker runtime probe: `POST https://technorphic-3d-proxy.technorphic-menu.workers.dev/` returned Cloudflare `503` with `Error 1102: Worker exceeded resource limits`.
- Wrangler tail evidence: `POST ... - Exceeded CPU Limit` and `Error: Worker exceeded CPU time limit.`

## Verification Conclusion
- Root cause: direct browser calls from Hosting to the Hugging Face TRELLIS Space are blocked by CORS at the Space config handshake.
- Working fix in code: move TRELLIS generation to a Firebase HTTPS function proxy and call that from the frontend instead of `hf.space` directly.
- Current operational blocker: Firebase requires Blaze to enable the Functions APIs needed to deploy that proxy.
- Follow-up root cause after Cloudflare migration: the free Cloudflare Worker runtime cannot complete a full TRELLIS generation before hitting CPU/runtime limits.
