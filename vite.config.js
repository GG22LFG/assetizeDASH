import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev-only middleware that serves /api/* using the same handlers Vercel runs
// in production. Lets `npm run dev` work without `vercel dev`.
function apiMiddleware(env) {
  return {
    name: 'crbrl-api-middleware',
    configureServer(server) {
      // Make .env.local vars (notably ANTHROPIC_API_KEY) visible to the
      // serverless handler when imported under Vite dev.
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) process.env[k] = v;
      }

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();

        // Map /api/ideate -> ./api/ideate.js
        const route = req.url.split('?')[0].replace(/^\/api\//, '');
        if (!/^[a-zA-Z0-9_-]+$/.test(route)) return next();

        try {
          const mod = await server.ssrLoadModule(`/api/${route}.js`);
          const handler = mod.default;
          if (typeof handler !== 'function') return next();

          // Collect JSON body
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString('utf8');
          req.body = raw ? JSON.parse(raw) : {};

          // Patch res with .status() / .json() to match Vercel shape
          res.status = (code) => { res.statusCode = code; return res; };
          res.json = (obj) => {
            res.setHeader('content-type', 'application/json');
            res.end(JSON.stringify(obj));
            return res;
          };

          await handler(req, res);
        } catch (err) {
          console.error('[api middleware]', err);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || 'middleware error' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), apiMiddleware(env)],
  };
});
