# POSTLAIN Office Web (Phase 2)

Mobile-first, zero-dependency, ultra-light 3D isometric virtual office UI for `postlain-office`.

## What's included

- **3D HQ Canvas (`app.js`):** 5 rooms representing the real architecture (`Executive Suite`, `Director Hub`, `Engineering Bay`, `CAO Assurance`, `Provider Gateway`), touch pan/zoom, tap-to-inspect room details.
- **Real backend status:** Calls `GET /health` (same-origin or `?api=<runtime_url>`). No fake metrics or simulated agent chat.
- **Single-Owner PIN Gate (no committed secret):** Provide a SHA-256 hash via `window.__OFFICE_CONFIG__.ownerPinHash` at runtime (e.g. generated locally from your env var, never committed to Git). Includes 5-attempt / 30s lockout.
- **Honest Provider Gateway:** Displays `ChatGPT Plugin`, `Gemini MCP (https://mcp.postlain.com/mcp)`, and `Antigravity` as `Chưa kết nối` until Phase 3 official adapters are qualified.

## Local preview

```bash
python3 -m http.server 8080 --directory web
```

Then open `http://localhost:8080` (or pass `?api=http://localhost:8787` when running the Phase 1 Worker locally).

## Cloudflare Free deployment note

Deploy as a separate static site/Worker from `postlain-mcp` and protect it with **Cloudflare Access** restricted to `studionopu@gmail.com`.
