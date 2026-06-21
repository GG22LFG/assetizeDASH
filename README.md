# CRBRL.AI · Marketing Manager + ASSETIZE Dashboard

Always-on AI marketing manager for CRBRL.AI, plus the legacy ASSETIZE radial dashboard.
Toggle between the two from the top bar.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
```

## Build

```bash
npm run build        # outputs dist/
```

## Live ideation via Claude (optional)

The "Ideate via Claude" button in the dashboard header POSTs today's scans to
`/api/ideate`, which calls Claude Sonnet 4.6 with a brand-voice + ideation rubric
system prompt (prompt-cached) and returns structured campaign concepts.

1. Get an API key from <https://console.anthropic.com>.
2. Create a `.env.local` in the repo root:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

3. `npm run dev` — the Vite dev server mounts `/api/ideate` automatically.
4. For prod, the same file (`api/ideate.js`) deploys as a Vercel serverless
   function. Set `ANTHROPIC_API_KEY` in your Vercel project's env settings.

Without an API key the rest of the app still works — the mock agent engine
(`src/marketing/agentEngine.js`) generates everything deterministically.
