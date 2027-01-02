# Phase 2 Office Web Design Decision Record

- **Date:** 2027-01-02
- **Status:** Accepted by Human Owner (`studionopu@gmail.com`) via `/grill-me`
- **Branch:** `main`
- **Scope:** Phase 2 — Office Web UI & Single-Owner local access mode

## Decisions

1. **Mobile-first responsive web:** The primary target device is a mobile phone browser; desktop is secondary.
2. **Ultra-light 3D virtual office:** The Office Web UI presents a vivid, stylized 3D isometric virtual office (Executive Suite, Director/Planning Room, Engineering Bay, CAO Assurance Desk, Provider Gateway) rendered with a zero-dependency HTML5 Canvas engine for instant load and smooth mobile performance. All displayed state (runtime health, policy version, tasks, approvals, CAO holds, provider connection states) must reflect real backend state — no simulated activity or fake metrics.
3. **Single-Owner authentication mode:**
   - **Local mode:** Optional PIN gate whose SHA-256 hash is supplied via environment/runtime configuration (`OWNER_PIN_HASH`). No plaintext PIN or secret is ever committed to the repository. Client-side and server-side verification must include rate-limiting/lockout on repeated failed attempts.
   - **Cloudflare Free deployment:** Protect the deployed Office Web origin with **Cloudflare Access** restricted to `studionopu@gmail.com`. Custom multi-user Google OIDC UI is deferred until multi-user access is required.
4. **Zero-spend / no paid APIs:** Do not require paid AI provider API keys or store user Gmail passwords / scrape browser sessions. Prefer official supported integrations (`postlain-plugin` for ChatGPT, `postlain-mcp` for Gemini, and free-tier/OAuth flows).
5. **Cloudflare & `postlain-mcp` boundary:** Office Web targets Cloudflare Free (separate Worker/D1 from `postlain-mcp`). `https://mcp.postlain.com/mcp` remains an independent system and will only be integrated as a scoped adapter in Phase 3 without modifying `postlain-mcp`.

## Limitations & non-goals

- Mobile browsers do not allow a web app to silently launch third-party AI apps in the background or read their logged-in sessions.
- This Phase 2 slice does not provision Cloudflare resources or connect live external providers yet.
